import type { BrowserContext, Page } from '@playwright/test';

import { recordCaptures } from '../../support/captures';
import {
	allRemoteScreens,
	allWatchers,
	closeSettings,
	confirmDeviceSelection,
	expect,
	expectOwnPicture,
	openDevice,
	openSettings,
	reopenDevice,
	screenOf,
	test,
	watcherOf,
	type Device,
} from '../../support/devices';
import { expectMovingPicture, expectSound } from '../../support/media';
import {
	breakVideoConnections,
	expectOneOpenVideoConnection,
	expectVideoConnections,
	Line,
	restartServer,
	signalProcessTree,
} from '../../support/outages';

type Pair = {
	camera: Device;
	monitor: Device;
	cameraLine: Line;
	monitorLine: Line;
};

function preparedWith(line: Line): (context: BrowserContext) => Promise<void> {
	return async (context) => {
		await line.lay(context);
		await recordCaptures(context);
	};
}

const pairTest = test.extend<{ pair: Pair }>({
	pair: async ({ devices }, use) => {
		const cameraLine = new Line();
		const monitorLine = new Line();
		const camera = await devices.openCamera('Nursery', {
			prepare: preparedWith(cameraLine),
		});
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: preparedWith(monitorLine),
		});
		await expectMovingPicture(screenOf(monitor, camera));
		await expectVideoConnections(camera.page, 1);

		await use({ camera, monitor, cameraLine, monitorLine });
	},
});

/** Leaves a mark on the screen that shows the camera, which goes away together with it. */
async function markScreen({ camera, monitor }: Pair): Promise<void> {
	await screenOf(monitor, camera).evaluate((node) =>
		node.setAttribute('data-marked', ''),
	);
}

async function expectMarkedScreen({ camera, monitor }: Pair): Promise<void> {
	await expect(screenOf(monitor, camera)).toHaveAttribute('data-marked', '');
}

/** The two know each other, once, and the server passes their messages on. */
async function expectFoundEachOther(
	{ camera, monitor }: Pair,
	newName: string,
): Promise<void> {
	await openSettings(camera.page);
	await camera.page.getByTestId('settings-name').fill(newName);
	await closeSettings(camera.page);
	await expect(screenOf(monitor, camera)).toContainText(newName);

	await expect(allRemoteScreens(monitor)).toHaveCount(1);
	await expect(allWatchers(camera)).toHaveCount(1);
	await expect(
		watcherOf(camera, monitor).getByTestId('connection-connected'),
	).toBeVisible();
	await expectMovingPicture(screenOf(monitor, camera));
	await expectSound(screenOf(monitor, camera));
}

pairTest(
	'R-1 a restart of the server does not touch a running picture',
	async ({ devices, pair }) => {
		const { camera, monitor, cameraLine, monitorLine } = pair;
		await markScreen(pair);

		await restartServer();
		// The first try comes too early, the server is not back yet.
		await cameraLine.expectConnections(3);
		await monitorLine.expectConnections(3);

		await expectFoundEachOther(pair, 'Playroom');
		await expectMarkedScreen(pair);
		await expectVideoConnections(camera.page, 1);
		const later = await devices.openMonitor('Office');
		await expectMovingPicture(screenOf(later, camera));
		await expect(allRemoteScreens(monitor)).toHaveCount(1);
	},
);

pairTest(
	'R-2 picture and sound come back when all broke off at once',
	async ({ pair }) => {
		const { camera, monitor } = pair;

		await restartServer();
		await breakVideoConnections(monitor.page);

		await expectVideoConnections(camera.page, 2);
		await expectFoundEachOther(pair, 'Playroom');
	},
);

for (const { id, who, cut } of [
	{ id: 'R-3', who: 'the camera', cut: ({ cameraLine }: Pair) => [cameraLine] },
	{
		id: 'R-4',
		who: 'the monitor',
		cut: ({ monitorLine }: Pair) => [monitorLine],
	},
	{
		id: 'R-5',
		who: 'both at the same moment',
		cut: ({ cameraLine, monitorLine }: Pair) => [cameraLine, monitorLine],
	},
]) {
	pairTest(
		`${id} losing the server does not touch a running picture: ${who}`,
		async ({ pair }) => {
			await markScreen(pair);

			await Promise.all(cut(pair).map((line) => line.cut()));
			await Promise.all(cut(pair).map((line) => line.expectConnections(2)));

			await expectFoundEachOther(pair, 'Playroom');
			await expectMarkedScreen(pair);
			await expectVideoConnections(pair.camera.page, 1);
		},
	);
}

pairTest(
	'R-6 two that reconnect at the same moment connect once',
	async ({ pair }) => {
		const { camera, monitor, cameraLine, monitorLine } = pair;

		await breakVideoConnections(monitor.page);
		await Promise.all([cameraLine.cut(), monitorLine.cut()]);

		await expectVideoConnections(camera.page, 2);
		await expectFoundEachOther(pair, 'Playroom');
		await expectVideoConnections(camera.page, 2);
	},
);

pairTest(
	'R-7 a broken video connection comes back without the server failing',
	async ({ pair }) => {
		const { camera, monitor, cameraLine, monitorLine } = pair;

		await breakVideoConnections(monitor.page);

		await expectVideoConnections(camera.page, 2);
		await expectFoundEachOther(pair, 'Playroom');
		expect([cameraLine.connections, monitorLine.connections]).toEqual([1, 1]);
	},
);

pairTest(
	'R-8 a camera that leaves while the monitor has no server disappears',
	async ({ pair }) => {
		const { camera, monitor, monitorLine } = pair;

		await monitorLine.cut();
		await camera.page.close();

		await expect(monitor.page.getByTestId('message-no-camera')).toBeVisible();
		await monitorLine.expectConnections(2);
		await expect(allRemoteScreens(monitor)).toHaveCount(0);
	},
);

pairTest(
	'R-9 a monitor that lost its network stays connected afterwards',
	async ({ pair }) => {
		const { camera, monitor, monitorLine } = pair;

		await monitorLine.cut();
		await monitor.context.setOffline(true);
		await expect(monitor.page.getByTestId('message-offline')).toBeVisible();
		await monitor.context.setOffline(false);

		// Long enough for a connection from before the failure to push itself in between.
		const video = screenOf(monitor, camera).getByTestId('screen-video');
		await expect
			.poll(() =>
				video.evaluate((node) => (node as HTMLVideoElement).currentTime),
			)
			.toBeGreaterThan(5);
		await expectFoundEachOther(pair, 'Playroom');
		expect(monitorLine.connections).toBe(2);
	},
);

async function switchTo(page: Page, mode: 'camera' | 'monitor'): Promise<void> {
	await openSettings(page);
	await page.getByTestId('settings-mode').selectOption(mode);
	await closeSettings(page);
}

test('R-10 two that swap their roles connect, also after one was away', async ({
	devices,
}) => {
	const first = await devices.openMonitor('Nursery', {
		prepare: recordCaptures,
	});
	const second = await devices.openMonitor('Kitchen');
	await reopenDevice(second, async () => {
		await switchTo(first.page, 'camera');
		await confirmDeviceSelection(first.page);
	});
	await expectMovingPicture(screenOf(second, first));

	await switchTo(first.page, 'monitor');
	await switchTo(second.page, 'camera');
	await confirmDeviceSelection(second.page);

	await expectMovingPicture(screenOf(first, second));
	await expectSound(screenOf(first, second));
	await expectOneOpenVideoConnection(first.page);
});

pairTest(
	'R-11 two that swap their roles without the server connect later',
	async ({ pair }) => {
		const { camera, monitor, cameraLine } = pair;

		await cameraLine.takeDown();
		await switchTo(camera.page, 'monitor');
		await switchTo(camera.page, 'camera');
		await expectOwnPicture(camera.page);
		await switchTo(camera.page, 'monitor');
		cameraLine.repair();
		await cameraLine.expectConnections(2);

		await switchTo(monitor.page, 'camera');
		await confirmDeviceSelection(monitor.page);

		await expectMovingPicture(screenOf(camera, monitor));
		await expectSound(screenOf(camera, monitor));
		await expectOneOpenVideoConnection(camera.page);
	},
);

pairTest(
	'R-12 a connection that died unnoticed is replaced',
	async ({ pair }) => {
		const { camera, monitor, cameraLine } = pair;

		await cameraLine.silence();
		await breakVideoConnections(monitor.page);

		await cameraLine.expectConnections(2);
		await expectFoundEachOther(pair, 'Playroom');
		await expectOneOpenVideoConnection(camera.page);
	},
);

test('R-13 a camera that was asleep is back without anybody touching it', async ({
	devices,
	playwright,
}) => {
	test.setTimeout(120_000);
	const monitor = await devices.openMonitor('Kitchen');
	// A browser of its own, the only one that sleeps.
	const laptop = await playwright.chromium.launchServer({
		channel: 'chromium',
		args: ['--use-fake-device-for-media-stream=device-count=3'],
	});
	const browser = await playwright.chromium.connect(laptop.wsEndpoint());
	const camera = await openDevice(browser, 'camera', 'Nursery');
	await confirmDeviceSelection(camera.page);
	await expectMovingPicture(screenOf(monitor, camera));

	const { pid } = laptop.process();
	await signalProcessTree(pid!, 'SIGSTOP');
	await restartServer();
	await expect(monitor.page.getByTestId('message-no-camera')).toBeVisible({
		timeout: 40_000,
	});
	await signalProcessTree(pid!, 'SIGCONT');

	await expectMovingPicture(screenOf(monitor, camera));
	await expectSound(screenOf(monitor, camera));
	await laptop.close();
});

test('R-14 a page that another one of the same device has replaced comes back after it', async ({
	devices,
}) => {
	test.setTimeout(120_000);
	const camera = await devices.openCamera('Nursery');
	const first = await devices.openMonitor('Kitchen');
	await expectMovingPicture(screenOf(first, camera));

	const page = await first.context.newPage();
	await page.goto('/');
	const second = { ...first, page };
	await expectMovingPicture(screenOf(second, camera));
	await screenOf(second, camera).evaluate((node) =>
		node.setAttribute('data-marked', ''),
	);
	// Long enough for the first to try again, several times.
	await page.waitForTimeout(12_000);
	await expect(screenOf(second, camera)).toHaveAttribute('data-marked', '');
	await expectMovingPicture(screenOf(second, camera));

	await page.close();

	await expect(async () => {
		await expectMovingPicture(screenOf(first, camera));
	}).toPass({ timeout: 60_000 });
	await expect(allWatchers(camera)).toHaveCount(1);
});

test('R-15 a device that is refused again and again asks less and less', async ({
	devices,
}) => {
	const line = new Line();
	const { page } = await devices.openMonitor('Kitchen', { prepare: line.lay });
	await expect(page.getByTestId('message-no-camera')).toBeVisible();

	await line.takeDown();
	await page.waitForTimeout(24_000);

	// After 3, 6 and 12 seconds.
	expect(line.refusals).toBe(3);
	line.repair();
});

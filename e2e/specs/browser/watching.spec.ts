import {
	allRemoteScreens,
	allWatchers,
	expect,
	expectOwnPicture,
	reopenDevice,
	screenOf,
	test,
	watcherOf,
} from '../../support/devices';
import { expectMovingPicture, expectSound } from '../../support/media';

test(
	'W-1 a monitor receives moving picture and sound of a camera',
	{ tag: '@smoke' },
	async ({ devices }) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen');

		const screen = screenOf(monitor, camera);
		await expectMovingPicture(screen);
		await expectSound(screen);
		const tracks = await screen.getByTestId('screen-video').evaluate((node) =>
			((node as HTMLVideoElement).srcObject as MediaStream)
				.getTracks()
				.map(({ kind, readyState }) => `${kind} ${readyState}`)
				.sort(),
		);
		expect(tracks).toEqual(['audio live', 'video live']);
		await expect(screen.getByTestId('connection-connected')).toBeVisible();
		await expect(
			watcherOf(camera, monitor).getByTestId('connection-connected'),
		).toBeVisible();
	},
);

test('W-2 a monitor opened first waits for a camera', async ({ devices }) => {
	const monitor = await devices.openMonitor('Kitchen');
	await expect(monitor.page.getByTestId('message-no-camera')).toContainText(
		'Open the settings and press “Add a device”',
	);

	const camera = await devices.openCamera('Nursery');

	await expectMovingPicture(screenOf(monitor, camera));
	await expect(monitor.page.getByTestId('message-no-camera')).toHaveCount(0);
});

test('W-3 two monitors see two cameras', async ({ devices }) => {
	const cameras = [
		await devices.openCamera('Nursery'),
		await devices.openCamera('Playroom'),
	];
	const monitors = [
		await devices.openMonitor('Kitchen'),
		await devices.openMonitor('Office'),
	];

	for (const monitor of monitors) {
		for (const camera of cameras) {
			await expectMovingPicture(screenOf(monitor, camera));
			await expect(watcherOf(camera, monitor)).toBeVisible();
		}
		await expect(allRemoteScreens(monitor)).toHaveCount(2);
	}
	for (const camera of cameras) {
		await expect(allWatchers(camera)).toHaveCount(2);
	}
});

test('W-4 a monitor that leaves disappears from the camera', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const leaving = await devices.openMonitor('Kitchen');
	const staying = await devices.openMonitor('Office');
	await expect(allWatchers(camera)).toHaveCount(2);

	await leaving.page.close();

	await expect(watcherOf(camera, leaving)).toHaveCount(0);
	await expect(watcherOf(camera, staying)).toBeVisible();
	await expectMovingPicture(screenOf(staying, camera));
});

test('W-5 a camera that leaves disappears, and is back when it is opened again', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	await expectMovingPicture(screenOf(monitor, camera));

	await reopenDevice(camera, async () => {
		await expect(monitor.page.getByTestId('message-no-camera')).toBeVisible();
		await expect(allRemoteScreens(monitor)).toHaveCount(0);
	});

	await expectOwnPicture(camera.page);
	await expectMovingPicture(screenOf(monitor, camera));
	await expect(allRemoteScreens(monitor)).toHaveCount(1);
});

test('W-6 the picture is back after the camera was reloaded', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	await expectMovingPicture(screenOf(monitor, camera));
	await screenOf(monitor, camera).evaluate(
		(node) => (node.dataset.beforeReload = 'yes'),
	);

	await camera.page.reload();

	// The monitor drops the old screen and builds a new one.
	await expect(screenOf(monitor, camera)).not.toHaveAttribute(
		'data-before-reload',
	);
	await expectMovingPicture(screenOf(monitor, camera));
	await expect(watcherOf(camera, monitor)).toBeVisible();
});

test('W-7 one of two cameras leaves, the other stays visible', async ({
	devices,
}) => {
	const leaving = await devices.openCamera('Nursery');
	const staying = await devices.openCamera('Playroom');
	const monitor = await devices.openMonitor('Kitchen');
	await expectMovingPicture(screenOf(monitor, leaving));

	await leaving.page.close();

	await expect(screenOf(monitor, leaving)).toHaveCount(0);
	await expectMovingPicture(screenOf(monitor, staying));
});

test('W-8 a monitor shows the battery of a camera and follows it', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery', {
		// The test machine has no battery to drain.
		prepare: async (context) => {
			await context.addInitScript(() => {
				const battery = Object.assign(new EventTarget(), {
					charging: true,
					level: 0.5,
				});
				Object.assign(window, { battery });
				Object.assign(navigator, { getBattery: async () => battery });
			});
		},
	});
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expect(screen.getByTestId('battery-charging')).toBeVisible();

	const setBattery = (charging: boolean, level: number): Promise<void> =>
		camera.page.evaluate(
			([charging, level]) => {
				const { battery } = window as unknown as { battery: EventTarget };
				Object.assign(battery, { charging, level });
				battery.dispatchEvent(new Event('chargingchange'));
				battery.dispatchEvent(new Event('levelchange'));
			},
			[charging, level] as const,
		);
	const barWidth = (): Promise<number> =>
		screen
			.getByTestId('battery-level')
			.evaluate(
				(node) => (node as unknown as SVGGraphicsElement).getBBox().width,
			);

	await setBattery(false, 1);
	await expect(screen.getByTestId('battery-discharging')).toBeVisible();
	const full = await barWidth();

	await setBattery(false, 0.1);
	await expect.poll(async () => (await barWidth()) / full).toBeCloseTo(0.1);
});

test('W-9 a second tab takes over from the first', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	await expectMovingPicture(screenOf(monitor, camera));

	const secondMonitor = { ...monitor, page: await monitor.context.newPage() };
	await secondMonitor.page.goto('/');
	await expectMovingPicture(screenOf(secondMonitor, camera));

	const secondCameraPage = await camera.context.newPage();
	await secondCameraPage.goto('/');
	await expectOwnPicture(secondCameraPage);
	await expect(
		secondCameraPage.getByTestId(`watching-monitor-${monitor.uuid}`),
	).toBeVisible();
	await camera.page.close();
	await expectMovingPicture(screenOf(secondMonitor, camera));
	await expect(allRemoteScreens(secondMonitor)).toHaveCount(1);
});

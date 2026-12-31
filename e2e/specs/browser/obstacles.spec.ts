import {
	expect,
	expectOwnPicture,
	screenOf,
	test,
} from '../../support/devices';
import { expectMovingPicture } from '../../support/media';

/** What the server closes a connection with, see `CloseCodes`. */
const VERSION_MISMATCH = 4464;

const DENIED =
	'Please reset your camera and microphone permissions and reload this page.';
const OFFLINE =
	'There’s no internet connection. Please check your Wi-Fi or network settings.';

test.describe('Permission', () => {
	for (const { id, title, permissions, tag } of [
		{
			id: 'P-1',
			title: 'camera and microphone',
			permissions: ['geolocation'],
			tag: ['@smoke'],
		},
		{
			id: 'P-2',
			title: 'only the camera',
			permissions: ['microphone'],
			tag: [],
		},
		{
			id: 'P-3',
			title: 'only the microphone',
			permissions: ['camera'],
			tag: [],
		},
	]) {
		test(
			`${id} denying ${title} is explained`,
			{ tag },
			async ({ devices }) => {
				// Playwright denies every permission that is not in the list.
				const { page } = await devices.openUnpreparedCamera('Nursery', {
					permissions,
				});

				await expect(
					page.getByTestId('message-permission-denied'),
				).toContainText(DENIED);
				await expect(page.getByTestId('device-selection')).toHaveCount(0);
				await expect(page.getByTestId('local-screen')).toHaveCount(0);
			},
		);
	}

	test('P-4 a permission given later is noticed without a reload', async ({
		devices,
	}) => {
		const { context, page } = await devices.openUnpreparedCamera('Nursery', {
			permissions: ['geolocation'],
		});
		await expect(page.getByTestId('message-permission-denied')).toBeVisible();

		await context.grantPermissions(['camera', 'microphone']);

		await expect(page.getByTestId('device-selection')).toBeVisible();
		await expect(page.getByTestId('message-permission-denied')).toHaveCount(0);
	});

	test('P-5 a monitor works without any permission', async ({ devices }) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen', {
			permissions: ['geolocation'],
		});

		await expectMovingPicture(screenOf(monitor, camera));
	});
});

test.describe('Offline', () => {
	test('O-1 a monitor says that it is offline and recovers', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen');
		await expectMovingPicture(screenOf(monitor, camera));

		await monitor.context.setOffline(true);
		await expect(monitor.page.getByTestId('message-offline')).toContainText(
			OFFLINE,
		);
		await expect(screenOf(monitor, camera)).toHaveCount(0);

		await monitor.context.setOffline(false);
		await expectMovingPicture(screenOf(monitor, camera));
		await expect(monitor.page.getByTestId('message-offline')).toHaveCount(0);
	});

	test('O-2 a camera says that it is offline and recovers', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen');
		await expectMovingPicture(screenOf(monitor, camera));

		await camera.context.setOffline(true);
		await expect(camera.page.getByTestId('message-offline')).toContainText(
			OFFLINE,
		);
		await expect(camera.page.getByTestId('local-screen')).toHaveCount(0);

		await camera.context.setOffline(false);
		await expectOwnPicture(camera.page);
		await expectMovingPicture(screenOf(monitor, camera));
	});

	test('O-3 the app opens without a network once it was used', async ({
		devices,
	}) => {
		const { context, page } = await devices.openMonitor('Kitchen');
		await page.evaluate(async () => {
			await navigator.serviceWorker.ready;
		});
		// From the second visit on, the app goes through its offline copy.
		await page.reload();
		await expect(page.getByTestId('message-no-camera')).toBeVisible();
		await expect
			.poll(() => page.evaluate(async () => Boolean(await caches.match('/'))))
			.toBe(true);

		await context.setOffline(true);
		await page.reload();

		await expect(page.getByTestId('message-offline')).toContainText(OFFLINE);
	});
});

test('X-1 an outdated app renews itself and works', async ({ devices }) => {
	const version = process.env.APP_VERSION!;
	const connections: (string | null)[] = [];

	const monitor = await devices.openMonitor('Kitchen', {
		prepare: async (context) => {
			context.on('page', (page) => {
				page.on('websocket', (socket) => {
					connections.push(new URL(socket.url()).searchParams.get('version'));
				});
			});
			// Until its first connection the browser gets the app as an earlier version, as if from an
			// old cache.
			await context.route('**/*.js', async (route) => {
				const response = await route.fetch();
				const script = await response.text();
				await route.fulfill({
					response,
					body:
						connections.length === 0
							? script.replaceAll(version, '0.0.1')
							: script,
				});
			});
		},
	});

	await expect(monitor.page.getByTestId('message-no-camera')).toBeVisible();
	expect(connections).toEqual(['0.0.1', version]);

	const camera = await devices.openCamera('Nursery');
	await expectMovingPicture(screenOf(monitor, camera));
});

test('X-2 an app that differs from the server waits between its reloads, but never long', async ({
	devices,
}) => {
	test.setTimeout(120_000);
	let isUpdating = true;
	const loads: number[] = [];

	const { page } = await devices.openMonitor('Kitchen', {
		prepare: async (context) => {
			context.on('page', (opened) => {
				opened.on('domcontentloaded', () => {
					// Another address is opened first, to store the family.
					if (new URL(opened.url()).pathname === '/') {
						loads.push(Date.now());
					}
				});
			});
			await context.routeWebSocket(/\/api\/connect/, (socket) => {
				if (isUpdating) {
					void socket.close({ code: VERSION_MISMATCH });
				} else {
					socket.connectToServer();
				}
			});
		},
	});

	await expect.poll(() => loads.length, { timeout: 60_000 }).toBe(7);
	const pauses = loads.slice(1).map((load, index) => load - loads[index]);
	for (const [index, expected] of [0, 2, 5, 10, 10, 10].entries()) {
		expect(pauses[index]).toBeGreaterThanOrEqual(expected * 1000);
		expect(pauses[index]).toBeLessThan((expected + 3) * 1000);
	}

	isUpdating = false;
	await expect(page.getByTestId('message-no-camera')).toBeVisible({
		timeout: 15_000,
	});
});

test('X-3 the app survives a reload while only an error page is delivered', async ({
	devices,
}) => {
	const { context, page } = await devices.openMonitor('Kitchen');
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
	});
	// From the second visit on, the app goes through its offline copy.
	await page.reload();
	await expect
		.poll(() => page.evaluate(async () => Boolean(await caches.match('/'))))
		.toBe(true);

	let errorPages = 0;
	await context.route('http://localhost:3000/', async (route) => {
		errorPages += 1;
		await route.fulfill({ status: 502, body: 'Bad Gateway' });
	});
	await page.reload();

	await expect(page.getByTestId('message-no-camera')).toBeVisible();
	expect(errorPages).toBeGreaterThan(0);
});

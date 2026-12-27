import {
	allRemoteScreens,
	allWatchers,
	chosenIn,
	closeSettings,
	confirmDeviceSelection,
	expect,
	openSettings,
	reopenDevice,
	screenOf,
	test,
	watcherOf,
} from '../../support/devices';
import { expectMovingPicture } from '../../support/media';
import { Client } from '../../support/server';

test.describe('First start', () => {
	test(
		'F-1 a new device is neither camera nor monitor',
		{ tag: '@smoke' },
		async ({ devices }) => {
			const observer = new Client();
			await observer.expectMessage({ subject: 'connection-confirmed' });
			const camera = await devices.openCamera('Nursery');
			const monitor = await devices.openMonitor('Kitchen');

			const device = await devices.openNewDevice({
				prepare: async (context) => {
					await context.addInitScript(() => {
						// The empty page before the app is not secure and has no camera access at all.
						if (!navigator.mediaDevices) return;
						const asked: unknown[] = [];
						Object.assign(window, { asked });
						const getUserMedia = navigator.mediaDevices.getUserMedia.bind(
							navigator.mediaDevices,
						);
						navigator.mediaDevices.getUserMedia = (constraints) => {
							asked.push(constraints);
							return getUserMedia(constraints);
						};
					});
				},
			});
			const timesAsked = (): Promise<number> =>
				device.page.evaluate(
					() => (window as unknown as { asked: unknown[] }).asked.length,
				);
			await expect(device.page.getByTestId('mode-selection')).toBeVisible();

			// The others learn about a device that comes later, so they would know this one by now.
			const later = await devices.openMonitor('Bedroom');
			await observer.expectMessage({
				subject: 'client-connected',
				payload: { uuid: later.uuid },
			});
			await expect(watcherOf(camera, later)).toBeVisible();
			expect(JSON.stringify(observer.received)).not.toContain(device.uuid);
			await expect(allWatchers(camera)).toHaveCount(2);
			await expect(allRemoteScreens(monitor)).toHaveCount(1);
			expect(await timesAsked()).toBe(0);

			await device.page.getByTestId('mode-selection-camera').click();

			await observer.expectMessage({
				subject: 'client-connected',
				payload: { uuid: device.uuid },
			});
			await expect.poll(timesAsked).toBeGreaterThan(0);
			await observer.close();
		},
	);

	test(
		'F-2 choosing to watch makes it a monitor',
		{ tag: '@smoke' },
		async ({ devices }) => {
			const camera = await devices.openCamera('Nursery');
			const device = await devices.openNewDevice();

			await device.page.getByTestId('mode-selection-monitor').click();

			await expectMovingPicture(screenOf(device, camera));
			await expect(watcherOf(camera, device)).toBeVisible();
			await expect(device.page.getByTestId('mode-selection')).toHaveCount(0);
		},
	);

	test('F-3 choosing to send makes it a camera', async ({ devices }) => {
		const monitor = await devices.openMonitor('Kitchen');
		const device = await devices.openNewDevice();

		await device.page.getByTestId('mode-selection-camera').click();
		await confirmDeviceSelection(device.page);

		await expectMovingPicture(screenOf(monitor, device));
		await expect(device.page.getByTestId('mode-selection')).toHaveCount(0);
	});

	test('F-4 a denied camera matters only after choosing to send', async ({
		devices,
	}) => {
		const { page } = await devices.openNewDevice({
			permissions: ['geolocation'],
		});
		await expect(page.getByTestId('mode-selection')).toBeVisible();
		await expect(page.getByTestId('message-permission-denied')).toHaveCount(0);

		await page.getByTestId('mode-selection-camera').click();

		await expect(page.getByTestId('message-permission-denied')).toBeVisible();
	});

	for (const { id, mode, shows } of [
		{ id: 'F-5', mode: 'monitor', shows: 'message-no-camera' },
		{ id: 'F-6', mode: 'camera', shows: 'device-selection' },
	]) {
		test(`${id} the choice for ${mode} is asked for only once`, async ({
			devices,
		}) => {
			const device = await devices.openNewDevice();
			await device.page.getByTestId(`mode-selection-${mode}`).click();
			await expect(device.page.getByTestId(shows)).toBeVisible();

			await reopenDevice(device);

			await expect(device.page.getByTestId(shows)).toBeVisible();
			await expect(device.page.getByTestId('mode-selection')).toHaveCount(0);
		});
	}

	test('F-7 the settings show that nothing is chosen yet', async ({
		devices,
	}) => {
		const { page } = await devices.openNewDevice();

		await openSettings(page);
		expect(await chosenIn(page.getByTestId('settings-mode'))).toBe(
			'Not chosen yet',
		);
		await expect(page.getByTestId('settings-camera')).toHaveCount(0);
		await expect(page.getByTestId('settings-microphone')).toHaveCount(0);

		await closeSettings(page);
		await page.reload();
		await expect(page.getByTestId('mode-selection')).toBeVisible();

		await openSettings(page);
		await page.getByTestId('settings-mode').selectOption('monitor');
		await expect(page.getByTestId('message-no-camera')).toBeVisible();
		expect(await chosenIn(page.getByTestId('settings-mode'))).toBe('With me');
	});

	test('F-8 the choice works by keyboard', async ({ devices }) => {
		const { page } = await devices.openNewDevice();
		await expect(page.getByTestId('mode-selection')).toBeVisible();

		await page.keyboard.press('Tab');
		await expect(page.getByTestId('mode-selection-camera')).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(page.getByTestId('mode-selection-monitor')).toBeFocused();
		await page.keyboard.press('Shift+Tab');
		await page.keyboard.press('Enter');

		await expect(page.getByTestId('device-selection')).toBeVisible();
	});

	test('F-9 the page fits on a small phone', async ({ devices }) => {
		const { page } = await devices.openNewDevice();

		for (const [width, height] of [
			[320, 568],
			[568, 320],
		]) {
			await page.setViewportSize({ width, height });
			for (const part of [
				'message-text',
				'mode-selection-monitor',
				'mode-selection-camera',
				'message-hint',
			]) {
				await expect(page.getByTestId(part)).toBeInViewport({ ratio: 1 });
			}
		}
	});
});

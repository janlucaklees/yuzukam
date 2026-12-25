import {
	allRemoteScreens,
	closeSettings,
	confirmDeviceSelection,
	expect,
	expectOwnPicture,
	openSettings,
	screenOf,
	test,
	watcherOf
} from '../../support/devices';
import { expectMovingPicture } from '../../support/media';

test.describe('Device name', () => {
	test('N-1 each side shows the name of the other', async ({ devices }) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen');

		await expect(screenOf(monitor, camera).getByTestId('screen-info')).toHaveText('Nursery');
		await expect(watcherOf(camera, monitor)).toHaveText('Kitchen is watching');
	});

	test('N-2 a renamed camera changes on the monitor at once', async ({ devices }) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen');
		const screen = screenOf(monitor, camera);
		await expect(screen.getByTestId('screen-info')).toHaveText('Nursery');

		await openSettings(camera.page);
		await camera.page.getByTestId('settings-name').fill('Yuzu-chan 🍋');

		await expect(screen.getByTestId('screen-info')).toHaveText('Yuzu-chan 🍋');
		await expectMovingPicture(screen);
	});

	test('N-3 a renamed monitor changes on the camera at once', async ({ devices }) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen');
		await expect(watcherOf(camera, monitor)).toHaveText('Kitchen is watching');

		await openSettings(monitor.page);
		await monitor.page.getByTestId('settings-name').fill('Papa');

		await expect(watcherOf(camera, monitor)).toHaveText('Papa is watching');
	});
});

test.describe('Mode', () => {
	test('M-1 a camera becomes a monitor', { tag: '@smoke' }, async ({ devices }) => {
		const switching = await devices.openCamera('Nursery');
		const camera = await devices.openCamera('Playroom');
		const monitor = await devices.openMonitor('Kitchen');
		await expectMovingPicture(screenOf(monitor, switching));

		await openSettings(switching.page);
		await switching.page.getByTestId('settings-mode').selectOption({ label: 'Receive' });

		await expectMovingPicture(screenOf(switching, camera));
		await expect(switching.page.getByTestId('local-screen')).toHaveCount(0);
		await expect(screenOf(monitor, switching)).toHaveCount(0);
		await expect(allRemoteScreens(monitor)).toHaveCount(1);
		await expect(watcherOf(camera, switching)).toBeVisible();
	});

	test('M-2 a monitor becomes a camera', async ({ devices }) => {
		const switching = await devices.openMonitor('Nursery');
		const monitor = await devices.openMonitor('Kitchen');
		await expect(monitor.page.getByTestId('message-no-camera')).toBeVisible();

		await openSettings(switching.page);
		await switching.page.getByTestId('settings-mode').selectOption({ label: 'Send' });
		await closeSettings(switching.page);
		await confirmDeviceSelection(switching.page);

		await expectMovingPicture(screenOf(monitor, switching));
	});

	test('M-3 only a camera offers the choice of camera and microphone', async ({ devices }) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen');

		await openSettings(camera.page);
		await expect(camera.page.getByTestId('settings-camera')).toBeVisible();
		await expect(camera.page.getByTestId('settings-microphone')).toBeVisible();

		await openSettings(monitor.page);
		await expect(monitor.page.getByTestId('settings-name')).toBeVisible();
		await expect(monitor.page.getByTestId('settings-camera')).toHaveCount(0);
		await expect(monitor.page.getByTestId('settings-microphone')).toHaveCount(0);
	});
});

test.describe('Settings are kept', () => {
	test('S-1 name, camera and microphone survive a reload', async ({ devices }) => {
		const { page } = await devices.openCamera('Nursery');
		await openSettings(page);
		await page.getByTestId('settings-name').fill('Playroom');
		await page.getByTestId('settings-microphone').selectOption({ label: 'Fake Audio Input 2' });
		await page.getByTestId('settings-camera').selectOption({ label: 'fake_device_1' });

		await page.reload();

		// Straight to the picture: the selection of the first start does not come again.
		await expectOwnPicture(page);
		await openSettings(page);
		await expect(page.getByTestId('settings-name')).toHaveValue('Playroom');
		await expect(page.getByTestId('settings-microphone').locator('option:checked')).toHaveText(
			'Fake Audio Input 2'
		);
		await expect(page.getByTestId('settings-camera').locator('option:checked')).toHaveText(
			'fake_device_1'
		);
	});

	test('S-2 the mode survives closing and opening the app', async ({ devices }) => {
		const device = await devices.openCamera('Nursery');
		const camera = await devices.openCamera('Playroom');
		await openSettings(device.page);
		await device.page.getByTestId('settings-mode').selectOption({ label: 'Receive' });
		await expectMovingPicture(screenOf(device, camera));

		await device.page.close();
		device.page = await device.context.newPage();
		await device.page.goto('/');

		await expectMovingPicture(screenOf(device, camera));
		await expect(watcherOf(camera, device)).toHaveText('Nursery is watching');
	});
});

test.describe('Choosing camera and microphone', () => {
	test('D-1 the first start of a camera offers every camera and microphone', async ({
		devices
	}) => {
		const { page } = await devices.openUnpreparedCamera('Nursery');

		await expect(page.getByTestId('device-selection-microphone').locator('option')).toHaveText([
			'Fake Default Audio Input',
			'Fake Audio Input 1',
			'Fake Audio Input 2'
		]);
		const cameras = page.getByTestId('device-selection-camera');
		await expect(cameras).toHaveText(['fake_device_0', 'fake_device_1']);
		for (const camera of await cameras.all()) {
			await expectMovingPicture(camera);
		}
	});

	for (const { id, button } of [
		{ id: 'D-2', button: 'top' },
		{ id: 'D-3', button: 'bottom' }
	]) {
		test(`${id} the choice is taken over with the ${button} button`, async ({ devices }) => {
			const { page } = await devices.openUnpreparedCamera('Nursery');

			await page
				.getByTestId('device-selection-microphone')
				.selectOption({ label: 'Fake Audio Input 1' });
			await page.getByTestId('device-selection-camera-choice').nth(1).check();
			await page.getByTestId(`device-selection-confirm-${button}`).click();

			await expectOwnPicture(page);
			await expect(page.getByTestId('device-selection')).toHaveCount(0);
			await openSettings(page);
			await expect(page.getByTestId('settings-microphone').locator('option:checked')).toHaveText(
				'Fake Audio Input 1'
			);
			await expect(page.getByTestId('settings-camera').locator('option:checked')).toHaveText(
				'fake_device_1'
			);
		});
	}

	test('D-4 a camera that is gone makes the app ask again', async ({ devices }) => {
		const { page } = await devices.openUnpreparedCamera('Nursery', {
			stored: { selectedAudioInput: 'default', selectedVideoInput: 'unplugged' }
		});

		await expect(page.getByTestId('device-selection')).toBeVisible();
		await expect(page.getByTestId('local-screen')).toHaveCount(0);

		await confirmDeviceSelection(page);
	});
});

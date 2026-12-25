import type { Page } from '@playwright/test';

import {
	expectInUse,
	expectRequest,
	holdNextCapture,
	recordCaptures,
	recordCapturesHoldingTheFirst,
	releaseCapture
} from '../../support/captures';
import {
	confirmDeviceSelection,
	expect,
	openSettings,
	screenOf,
	test,
	type Device
} from '../../support/devices';
import { expectMovingPicture, expectSound } from '../../support/media';

function chooseMicrophone(page: Page, label: string): Promise<unknown> {
	return page.getByTestId('settings-microphone').selectOption({ label });
}

function chooseCamera(page: Page, label: string): Promise<unknown> {
	return page.getByTestId('settings-camera').selectOption({ label });
}

async function becomeMonitor(device: Device): Promise<void> {
	await openSettings(device.page);
	await device.page.getByTestId('settings-mode').selectOption('monitor');
	await expect(device.page.getByTestId('message-no-camera')).toBeVisible();
}

for (const { id, what, choose } of [
	{
		id: 'U-1',
		what: 'microphone',
		choose: (page: Page) => chooseMicrophone(page, 'Fake Audio Input 1')
	},
	{ id: 'U-2', what: 'camera', choose: (page: Page) => chooseCamera(page, 'fake_device_1') }
]) {
	test(`${id} a watching monitor takes over another ${what}`, async ({ devices }) => {
		const camera = await devices.openCamera('Nursery', { prepare: recordCaptures });
		const monitor = await devices.openMonitor('Kitchen');
		const screen = screenOf(monitor, camera);
		await expectMovingPicture(screen);
		await screen.evaluate((node) => (node.dataset.beforeChange = 'yes'));
		await openSettings(camera.page);

		await expectRequest(camera.page, () => choose(camera.page));
		await expectInUse(camera.page, ['audio', 'video']);

		await expectMovingPicture(screen);
		await expectSound(screen);
		// Still the same screen: the monitor did not have to connect again.
		await expect(screen).toHaveAttribute('data-before-change', 'yes');
	});
}

test('U-3 of two quick changes only the last one stays in use', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery', { prepare: recordCaptures });
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);
	await openSettings(camera.page);

	await holdNextCapture(camera.page);
	await expectRequest(camera.page, () => chooseMicrophone(camera.page, 'Fake Audio Input 1'));
	await expectRequest(camera.page, () => chooseMicrophone(camera.page, 'Fake Audio Input 2'));
	await expectMovingPicture(screen);
	await releaseCapture(camera.page);

	await expectInUse(camera.page, ['audio', 'video']);
	await expectMovingPicture(screen);
	await expectSound(screen);
});

test('U-4 a monitor opened during a change gets picture and sound after it', async ({
	devices
}) => {
	const camera = await devices.openCamera('Nursery', { prepare: recordCaptures });
	await openSettings(camera.page);
	await holdNextCapture(camera.page);
	await expectRequest(camera.page, () => chooseCamera(camera.page, 'fake_device_1'));

	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expect(screen.getByTestId('connection-connected')).toBeVisible();
	await releaseCapture(camera.page);

	await expectMovingPicture(screen);
	await expectSound(screen);
});

test('U-5 the selection of the first start leaves nothing in use but the chosen', async ({
	devices
}) => {
	const { page } = await devices.openUnpreparedCamera('Nursery', { prepare: recordCaptures });
	await expectInUse(page, ['video', 'video']);

	await confirmDeviceSelection(page);

	await expectInUse(page, ['audio', 'video']);
});

test('U-6 a camera that becomes a monitor turns camera and microphone off', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery', { prepare: recordCaptures });

	await becomeMonitor(camera);

	await expectInUse(camera.page, []);
});

test('U-7 a camera still opening is turned off when the device becomes a monitor', async ({
	devices
}) => {
	const camera = await devices.openCamera('Nursery', { prepare: recordCaptures });
	await openSettings(camera.page);
	await holdNextCapture(camera.page);
	await expectRequest(camera.page, () => chooseCamera(camera.page, 'fake_device_1'));

	await camera.page.getByTestId('settings-mode').selectOption('monitor');
	await expect(camera.page.getByTestId('message-no-camera')).toBeVisible();
	await releaseCapture(camera.page);

	await expectInUse(camera.page, []);
});

test('U-8 leaving the selection of the first start turns its pictures off', async ({ devices }) => {
	const device = await devices.openUnpreparedCamera('Nursery', { prepare: recordCaptures });
	await expectInUse(device.page, ['video', 'video']);

	await becomeMonitor(device);

	await expectInUse(device.page, []);
});

test('U-9 a preview still opening is turned off when the selection is confirmed', async ({
	devices
}) => {
	const { page } = await devices.openUnpreparedCamera('Nursery', {
		prepare: recordCapturesHoldingTheFirst
	});
	await expect(page.getByTestId('device-selection')).toBeVisible();

	await confirmDeviceSelection(page);
	await releaseCapture(page);

	await expectInUse(page, ['audio', 'video']);
});

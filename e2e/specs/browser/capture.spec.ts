import type { Page } from '@playwright/test';

import {
	expectArrivals,
	forgetArrivals,
	recordArrivals,
} from '../../support/arrivals';
import {
	blockDevice,
	expectInUse,
	expectRequest,
	expectSent,
	holdNextCapture,
	recordCaptures,
	recordCapturesHoldingTheFirst,
	recordCapturesOfHiddenDevices,
	releaseCapture,
	unplug,
} from '../../support/captures';
import {
	chooseCamera,
	chooseMicrophone,
	chosenIn,
	closeSettings,
	confirmDeviceSelection,
	expect,
	expectOwnPicture,
	openSettings,
	screenOf,
	test,
	type Device,
} from '../../support/devices';
import {
	expectBlackPicture,
	expectMovingPicture,
	expectSilence,
	expectSound,
} from '../../support/media';

async function becomeMonitor(device: Device): Promise<void> {
	await openSettings(device.page);
	await device.page.getByTestId('settings-mode').selectOption('monitor');
	await expect(device.page.getByTestId('message-no-camera')).toBeVisible();
}

for (const { id, what, choose, chosen } of [
	{
		id: 'U-1',
		what: 'microphone',
		choose: (page: Page) => chooseMicrophone(page, 'Fake Audio Input 1'),
		chosen: ['Fake Audio Input 1', 'fake_device_0'],
	},
	{
		id: 'U-2',
		what: 'camera',
		choose: (page: Page) => chooseCamera(page, 'fake_device_2'),
		chosen: ['Fake Default Audio Input', 'fake_device_2'],
	},
]) {
	test(`${id} a watching monitor takes over another ${what}`, async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: recordCaptures,
		});
		const monitor = await devices.openMonitor('Kitchen');
		const screen = screenOf(monitor, camera);
		await expectMovingPicture(screen);
		await screen.evaluate((node) => (node.dataset.beforeChange = 'yes'));
		await openSettings(camera.page);

		await expectRequest(camera.page, () => choose(camera.page));
		await expectInUse(camera.page, chosen);
		await expectSent(camera.page, chosen);

		await expectMovingPicture(screen);
		await expectSound(screen);
		// Still the same screen: the monitor did not have to connect again.
		await expect(screen).toHaveAttribute('data-before-change', 'yes');
	});
}

test('U-3 of two quick changes only the last one stays in use', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery', {
		prepare: recordCaptures,
	});
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);
	await openSettings(camera.page);

	await holdNextCapture(camera.page);
	await expectRequest(camera.page, () =>
		chooseMicrophone(camera.page, 'Fake Audio Input 1'),
	);
	await expectRequest(camera.page, () =>
		chooseMicrophone(camera.page, 'Fake Audio Input 2'),
	);
	await expectMovingPicture(screen);
	await releaseCapture(camera.page);

	await expectInUse(camera.page, ['Fake Audio Input 2', 'fake_device_0']);
	await expectMovingPicture(screen);
	await expectSound(screen);
});

test('U-4 a monitor opened during a change gets picture and sound after it', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery', {
		prepare: recordCaptures,
	});
	await openSettings(camera.page);
	await holdNextCapture(camera.page);
	await expectRequest(camera.page, () =>
		chooseCamera(camera.page, 'fake_device_2'),
	);

	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expect(screen.getByTestId('connection-connected')).toBeVisible();
	await releaseCapture(camera.page);

	await expectMovingPicture(screen);
	await expectSound(screen);
});

test('U-5 the selection of the first start leaves nothing in use but the chosen', async ({
	devices,
}) => {
	const { page } = await devices.openUnpreparedCamera('Nursery', {
		prepare: recordCaptures,
	});
	await expectInUse(page, ['fake_device_0', 'fake_device_1', 'fake_device_2']);

	await confirmDeviceSelection(page);

	await expectInUse(page, ['Fake Default Audio Input', 'fake_device_0']);
});

test('U-6 a camera that becomes a monitor turns camera and microphone off', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery', {
		prepare: recordCaptures,
	});

	await becomeMonitor(camera);

	await expectInUse(camera.page, []);
});

test('U-7 a camera still opening is turned off when the device becomes a monitor', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery', {
		prepare: recordCaptures,
	});
	await openSettings(camera.page);
	await holdNextCapture(camera.page);
	await expectRequest(camera.page, () =>
		chooseCamera(camera.page, 'fake_device_2'),
	);

	await camera.page.getByTestId('settings-mode').selectOption('monitor');
	await expect(camera.page.getByTestId('message-no-camera')).toBeVisible();
	await releaseCapture(camera.page);

	await expectInUse(camera.page, []);
});

test('U-8 leaving the selection of the first start turns its pictures off', async ({
	devices,
}) => {
	const device = await devices.openUnpreparedCamera('Nursery', {
		prepare: recordCaptures,
	});
	await expectInUse(device.page, [
		'fake_device_0',
		'fake_device_1',
		'fake_device_2',
	]);

	await becomeMonitor(device);

	await expectInUse(device.page, []);
});

test('U-9 a preview still opening is turned off when the selection is confirmed', async ({
	devices,
}) => {
	const { page } = await devices.openUnpreparedCamera('Nursery', {
		prepare: recordCapturesHoldingTheFirst,
	});
	await expect(page.getByTestId('device-selection')).toBeVisible();

	await confirmDeviceSelection(page);
	await releaseCapture(page);

	await expectInUse(page, ['Fake Default Audio Input', 'fake_device_0']);
});

test('U-10 the camera and microphone chosen first are the ones opened, also after a reload', async ({
	devices,
}) => {
	const { page } = await devices.openUnpreparedCamera('Nursery', {
		prepare: recordCaptures,
	});
	await page
		.getByTestId('device-selection-microphone')
		.selectOption({ label: 'Fake Audio Input 1' });
	await page
		.getByTestId('device-selection-camera-choice-fake_device_2')
		.check();

	await confirmDeviceSelection(page);
	await expectInUse(page, ['Fake Audio Input 1', 'fake_device_2']);

	await page.reload();
	await expectOwnPicture(page);
	await expectInUse(page, ['Fake Audio Input 1', 'fake_device_2']);
});

test('U-11 the camera and microphone chosen in the settings are opened after a reload', async ({
	devices,
}) => {
	const { page } = await devices.openCamera('Nursery', {
		prepare: recordCaptures,
	});
	await openSettings(page);
	await chooseMicrophone(page, 'Fake Audio Input 2');
	await chooseCamera(page, 'fake_device_2');
	await expectInUse(page, ['Fake Audio Input 2', 'fake_device_2']);

	await page.reload();

	await expectOwnPicture(page);
	await expectInUse(page, ['Fake Audio Input 2', 'fake_device_2']);
});

for (const { id, gone, instead } of [
	{
		id: 'U-12',
		gone: 'fake_device_2',
		instead: ['Fake Audio Input 1', 'fake_device_0'],
	},
	{
		id: 'U-13',
		gone: 'Fake Audio Input 1',
		instead: ['Fake Default Audio Input', 'fake_device_2'],
	},
]) {
	test(`${id} another device takes over when ${gone} is gone, and off stays off`, async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: recordCaptures,
		});
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: recordArrivals,
		});
		const screen = screenOf(monitor, camera);
		await openSettings(camera.page);
		await chooseMicrophone(camera.page, 'Fake Audio Input 1');
		await chooseCamera(camera.page, 'fake_device_2');
		await closeSettings(camera.page);
		await expectSent(camera.page, ['Fake Audio Input 1', 'fake_device_2']);
		await camera.page.getByTestId('toggle-camera').click();
		await camera.page.getByTestId('toggle-microphone').click();
		await expectBlackPicture(screen);
		await expectSilence(screen);
		await forgetArrivals(monitor.page);

		await unplug(camera.page, gone);

		await expectInUse(camera.page, instead);
		await expectSent(camera.page, instead);
		await expect(camera.page.getByTestId('message-camera-error')).toHaveCount(
			0,
		);
		await expectArrivals(monitor.page, { picture: false, sound: false });

		await camera.page.getByTestId('toggle-camera').click();
		await camera.page.getByTestId('toggle-microphone').click();
		await expectArrivals(monitor.page, { picture: true, sound: true });
	});
}

test('U-14 a chosen device that does not open is explained, until another one opens', async ({
	devices,
}) => {
	const { page } = await devices.openCamera('Nursery', {
		prepare: recordCaptures,
	});
	await blockDevice(page, 'fake_device_2');
	await openSettings(page);

	await chooseCamera(page, 'fake_device_2');
	await expect(page.getByTestId('message-camera-error')).toContainText(
		'Maybe this message will help you: OverconstrainedError',
	);
	await expectInUse(page, []);

	await chooseCamera(page, 'fake_device_0');
	await expectOwnPicture(page);
	await expect(page.getByTestId('message-camera-error')).toHaveCount(0);
});

test('U-15 the first start offers every device, also when the browser hides them', async ({
	devices,
}) => {
	const { page } = await devices.openUnpreparedCamera('Nursery', {
		prepare: recordCapturesOfHiddenDevices,
	});

	await expect(page.getByTestId('device-selection-camera')).toHaveText([
		'fake_device_0',
		'fake_device_1',
		'fake_device_2',
	]);
	await page
		.getByTestId('device-selection-microphone')
		.selectOption({ label: 'Fake Audio Input 1' });
	await page
		.getByTestId('device-selection-camera-choice-fake_device_2')
		.check();
	await confirmDeviceSelection(page);

	await expectInUse(page, ['Fake Audio Input 1', 'fake_device_2']);
	await openSettings(page);
	await expect
		.poll(() => chosenIn(page.getByTestId('settings-microphone')))
		.toBe('Fake Audio Input 1');
	await expect
		.poll(() => chosenIn(page.getByTestId('settings-camera')))
		.toBe('fake_device_2');

	await page.reload();
	await expectOwnPicture(page);
	await expectInUse(page, ['Fake Audio Input 1', 'fake_device_2']);
});

test('U-18 what is switched off stays off after a reload when the browser hides the devices', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery', {
		prepare: recordCapturesOfHiddenDevices,
	});
	const monitor = await devices.openMonitor('Kitchen', {
		prepare: recordArrivals,
	});
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);
	await camera.page.getByTestId('toggle-camera').click();
	await camera.page.getByTestId('toggle-microphone').click();
	await expectBlackPicture(screen);
	await expectSilence(screen);
	await forgetArrivals(monitor.page);

	await camera.page.reload();

	await expectOwnPicture(camera.page);
	await expectInUse(camera.page, ['Fake Default Audio Input', 'fake_device_0']);
	await expectArrivals(monitor.page, { picture: false, sound: false });
});

test('U-19 looking for hidden devices leaves nothing running when it fails', async ({
	devices,
}) => {
	const { page } = await devices.openUnpreparedCamera('Nursery', {
		prepare: async (context) => {
			await recordCapturesOfHiddenDevices(context);
			await context.addInitScript(() => {
				if (!navigator.mediaDevices) {
					return;
				}
				const enumerate = navigator.mediaDevices.enumerateDevices;
				navigator.mediaDevices.enumerateDevices = async (): Promise<
					MediaDeviceInfo[]
				> => {
					const { captures } = window as unknown as {
						captures: { tracks: MediaStreamTrack[] };
					};
					if (captures.tracks.length > 0) {
						throw new DOMException(
							'The devices cannot be listed.',
							'NotFoundError',
						);
					}
					return enumerate();
				};
			});
		},
	});

	// The first microphone and camera that were opened are the ones opened only for the look.
	await expect
		.poll(() =>
			page.evaluate(() => {
				const { captures } = window as unknown as {
					captures: { tracks: MediaStreamTrack[] };
				};
				return captures.tracks.slice(0, 2).map(({ readyState }) => readyState);
			}),
		)
		.toEqual(['ended', 'ended']);
});

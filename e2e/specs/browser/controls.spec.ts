import type { Page } from '@playwright/test';

import { endCaptures, expectInUse, expectRequest, recordCaptures } from '../../support/captures';
import {
	closeSettings,
	expect,
	expectOwnPicture,
	openSettings,
	screenOf,
	test
} from '../../support/devices';
import {
	expectBlackPicture,
	expectMovingPicture,
	expectNothingArrivesDuring,
	expectSilence,
	expectSound
} from '../../support/media';

async function pressCameraAndMicrophoneButton(page: Page): Promise<void> {
	await page.getByTestId('toggle-camera').click();
	await page.getByTestId('toggle-microphone').click();
}

async function expectButtonsShow(page: Page, state: 'on' | 'off'): Promise<void> {
	for (const button of ['toggle-camera', 'toggle-microphone']) {
		await expect(page.getByTestId(button)).toHaveAttribute('aria-pressed', String(state === 'on'));
	}
}

test('C-1 switching the camera off blacks out the monitor, sound goes on', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);

	await camera.page.getByTestId('toggle-camera').click();
	await expectBlackPicture(screen);
	await expectBlackPicture(camera.page.getByTestId('local-screen'));
	await expectSound(screen);

	await camera.page.getByTestId('toggle-camera').click();
	await expectMovingPicture(screen);
});

test('C-2 muting the microphone silences the monitor, the picture goes on', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expectSound(screen);

	await camera.page.getByTestId('toggle-microphone').click();
	await expectSilence(screen);
	await expectMovingPicture(screen);

	await camera.page.getByTestId('toggle-microphone').click();
	await expectSound(screen);
});

test('C-3 a monitor starts without sound and can switch it on and off', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	const video = screen.getByTestId('screen-video');
	await expectMovingPicture(screen);
	await expect(video).toHaveJSProperty('muted', true);

	await screen.getByTestId('toggle-sound').click();
	await expect(video).toHaveJSProperty('muted', false);
	await expect(video).toHaveJSProperty('paused', false);
	await expectSound(screen);

	await screen.getByTestId('toggle-sound').click();
	await expect(video).toHaveJSProperty('muted', true);
});

test('C-4 a monitor shows one camera in fullscreen and goes back', async ({ devices }) => {
	const first = await devices.openCamera('Nursery');
	const second = await devices.openCamera('Playroom');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, second);
	await expectMovingPicture(screen);
	await expect(screenOf(monitor, first)).toBeVisible();

	const fullscreen = (): Promise<string | undefined> =>
		monitor.page.evaluate(() => (document.fullscreenElement as HTMLElement | null)?.dataset.testid);

	await screen.getByTestId('toggle-fullscreen').click();
	await expect.poll(fullscreen).toBe(`remote-screen-${second.uuid}`);
	await expectMovingPicture(screen);

	await screen.getByTestId('toggle-fullscreen').click();
	await expect.poll(fullscreen).toBeUndefined();
	await expectMovingPicture(screen);
});

test('C-5 the camera button reaches a monitor that was open first', async ({ devices }) => {
	const monitor = await devices.openMonitor('Kitchen');
	const camera = await devices.openCamera('Nursery');
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);

	await camera.page.getByTestId('toggle-camera').click();
	await expectBlackPicture(screen);
	await expectSound(screen);

	await camera.page.getByTestId('toggle-camera').click();
	await expectMovingPicture(screen);
});

test('C-6 the microphone button reaches a monitor that was open first', async ({ devices }) => {
	const monitor = await devices.openMonitor('Kitchen');
	const camera = await devices.openCamera('Nursery');
	const screen = screenOf(monitor, camera);
	await expectSound(screen);

	await camera.page.getByTestId('toggle-microphone').click();
	await expectSilence(screen);
	await expectMovingPicture(screen);

	await camera.page.getByTestId('toggle-microphone').click();
	await expectSound(screen);
});

test('C-7 a reloaded camera starts switched on, and its buttons still work', async ({
	devices
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);
	await pressCameraAndMicrophoneButton(camera.page);
	await expectButtonsShow(camera.page, 'off');
	await expectBlackPicture(screen);

	await camera.page.reload();
	await expectOwnPicture(camera.page);
	await expectButtonsShow(camera.page, 'on');
	await expectMovingPicture(screen);
	await expectSound(screen);

	await pressCameraAndMicrophoneButton(camera.page);
	await expectBlackPicture(screen);
	await expectSilence(screen);
});

for (const { id, reason, restart } of [
	{
		id: 'C-8',
		reason: 'another microphone is chosen',
		restart: (page: Page) =>
			page.getByTestId('settings-microphone').selectOption({ label: 'Fake Audio Input 1' })
	},
	{
		id: 'C-9',
		reason: 'another camera is chosen',
		restart: (page: Page) =>
			page.getByTestId('settings-camera').selectOption({ label: 'fake_device_1' })
	},
	{ id: 'C-10', reason: 'camera and microphone broke off', restart: endCaptures }
]) {
	test(`${id} what is switched off stays off when ${reason}`, async ({ devices }) => {
		const camera = await devices.openCamera('Nursery', { prepare: recordCaptures });
		const monitor = await devices.openMonitor('Kitchen');
		const screen = screenOf(monitor, camera);
		await expectMovingPicture(screen);
		await pressCameraAndMicrophoneButton(camera.page);
		await expectBlackPicture(screen);
		await expectSilence(screen);
		await openSettings(camera.page);

		await expectNothingArrivesDuring(screen, async () => {
			await expectRequest(camera.page, () => restart(camera.page));
			await expectInUse(camera.page, ['audio', 'video']);
		});
		await expectButtonsShow(camera.page, 'off');

		await closeSettings(camera.page);
		await pressCameraAndMicrophoneButton(camera.page);
		await expectMovingPicture(screen);
		await expectSound(screen);
	});
}

test('C-11 a monitor opened later gets nothing from a camera that is switched off', async ({
	devices
}) => {
	const camera = await devices.openCamera('Nursery');
	await pressCameraAndMicrophoneButton(camera.page);

	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);

	await expectBlackPicture(screen);
	await expectSilence(screen);
});

test('C-12 what is switched off stays off when the camera was offline', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);
	await pressCameraAndMicrophoneButton(camera.page);
	await expectBlackPicture(screen);

	await camera.context.setOffline(true);
	await expect(camera.page.getByTestId('message-offline')).toBeVisible();
	await camera.context.setOffline(false);

	await expectOwnPicture(camera.page);
	await expectButtonsShow(camera.page, 'off');
	await expectBlackPicture(screen);
	await expectSilence(screen);

	await pressCameraAndMicrophoneButton(camera.page);
	await expectMovingPicture(screen);
	await expectSound(screen);
});

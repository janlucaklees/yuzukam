import { expect, screenOf, test } from '../../support/devices';
import {
	expectBlackPicture,
	expectMovingPicture,
	expectSilence,
	expectSound
} from '../../support/media';

// The camera is open before the monitor in C-1 and C-2. The other way round the buttons do not reach
// the monitor today; see "Not covered" in docs/testcases.md.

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

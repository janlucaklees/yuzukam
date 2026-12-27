import type { Page } from '@playwright/test';

import {
	chosenIn,
	expect,
	expectOwnPicture,
	openSettings,
	screenOf,
	test,
} from '../../support/devices';
import { expectBlackPicture, expectMovingPicture } from '../../support/media';

function storedDevices(page: Page): Promise<(string | null)[]> {
	return page.evaluate(() => [
		localStorage.getItem('selectedAudioInput'),
		localStorage.getItem('selectedVideoInput'),
	]);
}

// Firefox lists devices without an id until the page has used them once, so after every load.
test('U-16 a camera in Firefox starts, and starts again after a reload', async ({
	devices,
}) => {
	const { page } = await devices.openUnpreparedCamera('Nursery');
	await expectOwnPicture(page);
	const chosen = await storedDevices(page);
	expect(chosen).not.toContain('""');

	for (let reload = 0; reload < 2; reload++) {
		await page.reload();
		await expectOwnPicture(page);
		await expect(page.getByTestId('message-camera-error')).toHaveCount(0);
		expect(await storedDevices(page)).toEqual(chosen);
	}

	await openSettings(page);
	expect(await chosenIn(page.getByTestId('settings-microphone'))).toBe(
		'Default Audio Device',
	);
	expect(await chosenIn(page.getByTestId('settings-camera'))).toBe(
		'Default Video Device',
	);
});

test('U-17 what is switched off in Firefox stays off after a reload', async ({
	devices,
}) => {
	const camera = await devices.openUnpreparedCamera('Nursery');
	// Firefox opens a camera only for the window in front, and the monitor's comes in front of this one.
	await expectOwnPicture(camera.page);
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);
	await camera.page.getByTestId('toggle-camera').click();
	await camera.page.getByTestId('toggle-microphone').click();
	await expectBlackPicture(screen);

	await camera.page.reload();

	await expectOwnPicture(camera.page);
	for (const button of ['toggle-camera', 'toggle-microphone']) {
		await expect(camera.page.getByTestId(button)).toHaveAttribute(
			'aria-pressed',
			'false',
		);
	}
	await expectBlackPicture(camera.page.getByTestId('local-screen'));
	await expectBlackPicture(screen);

	await camera.page.getByTestId('toggle-camera').click();
	await expectMovingPicture(screen);
});

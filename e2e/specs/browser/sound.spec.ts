import type { BrowserContext, Locator } from '@playwright/test';

import { recordCaptures } from '../../support/captures';
import { allRemoteScreens, expect, reopenDevice, screenOf, test } from '../../support/devices';
import { expectMovingPicture, expectSound } from '../../support/media';
import {
	breakVideoConnections,
	expectVideoConnections,
	restartServer
} from '../../support/outages';

/** The monitor plays the sound, and says so. */
async function expectAudible(screen: Locator): Promise<void> {
	const video = screen.getByTestId('screen-video');
	await expectMovingPicture(screen);
	await expect(video).toHaveJSProperty('muted', false);
	await expect(video).toHaveJSProperty('paused', false);
	await expect(screen.getByTestId('toggle-sound')).toHaveAttribute('aria-pressed', 'true');
	await expectSound(screen);
}

async function expectMuted(screen: Locator): Promise<void> {
	await expectMovingPicture(screen);
	await expect(screen.getByTestId('screen-video')).toHaveJSProperty('muted', true);
	await expect(screen.getByTestId('toggle-sound')).toHaveAttribute('aria-pressed', 'false');
}

/**
 * Plays with sound only after a real press, as browsers do on a page nobody has touched yet. The
 * automated browser is not that strict: to it, every look of a test at the page counts as a touch.
 */
async function refuseSoundUntilPressed(context: BrowserContext): Promise<void> {
	await context.addInitScript(() => {
		let isPressed = false;
		addEventListener('pointerdown', () => (isPressed = true), { capture: true });

		const play = HTMLMediaElement.prototype.play;
		HTMLMediaElement.prototype.play = async function (): Promise<void> {
			if (!this.muted && !isPressed) {
				this.pause();
				throw new DOMException('The user did not interact with the page.', 'NotAllowedError');
			}
			return play.call(this);
		};
	});
}

test('A-1 the sound is on again when the camera was reloaded', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await screen.getByTestId('toggle-sound').click();
	await expectAudible(screen);
	await screen.evaluate((node) => node.setAttribute('data-marked', ''));

	await camera.page.reload();

	await expect(screen).not.toHaveAttribute('data-marked', '');
	await expectAudible(screen);
});

test('A-2 only the camera that was heard is heard when it comes back', async ({ devices }) => {
	const heard = await devices.openCamera('Nursery');
	const silent = await devices.openCamera('Playroom');
	const monitor = await devices.openMonitor('Kitchen');
	await screenOf(monitor, heard).getByTestId('toggle-sound').click();

	for (const camera of [heard, silent]) {
		await reopenDevice(camera, async () => {
			await expect(allRemoteScreens(monitor)).toHaveCount(1);
		});
		await expect(allRemoteScreens(monitor)).toHaveCount(2);
	}

	await expectAudible(screenOf(monitor, heard));
	await expectMuted(screenOf(monitor, silent));
});

test('A-3 sound that was switched off again stays off', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await screen.getByTestId('toggle-sound').click();
	await expectAudible(screen);
	await screen.getByTestId('toggle-sound').click();

	await reopenDevice(camera, async () => {
		await expect(allRemoteScreens(monitor)).toHaveCount(0);
	});

	await expectMuted(screen);
});

test('A-4 the sound is on again after everything broke off', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery', { prepare: recordCaptures });
	const monitor = await devices.openMonitor('Kitchen', { prepare: recordCaptures });
	const screen = screenOf(monitor, camera);
	await screen.getByTestId('toggle-sound').click();
	await expectAudible(screen);

	await restartServer();
	await breakVideoConnections(monitor.page);

	await expectVideoConnections(camera.page, 2);
	await expectAudible(screen);
});

test('A-5 a monitor that may not play the sound says so', async ({ devices }) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen', { prepare: refuseSoundUntilPressed });
	const screen = screenOf(monitor, camera);
	await screen.getByTestId('toggle-sound').click();
	await expectAudible(screen);
	await expect(screen.getByTestId('sound-blocked')).toHaveCount(0);

	await monitor.page.reload();
	await expect(screen.getByTestId('sound-blocked')).toContainText('The sound is off!');
	await expectMuted(screen);

	await screen.getByTestId('sound-blocked').click();
	await expect(screen.getByTestId('sound-blocked')).toHaveCount(0);
	await expectAudible(screen);
});

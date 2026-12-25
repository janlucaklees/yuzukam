import type { BrowserContext, Page } from '@playwright/test';

import { expect, reopenDevice, screenOf, test } from '../../support/devices';
import { expectMovingPicture } from '../../support/media';

type Kind = 'videoinput' | 'audioinput';

/** Pass as `prepare`: the browser finds no device of these kinds, until they are plugged in. */
function without(...kinds: Kind[]): (context: BrowserContext) => Promise<void> {
	return async (context) => {
		await context.addInitScript((kinds) => {
			Object.assign(window, { missingKinds: kinds });
			if (!navigator.mediaDevices) {
				return;
			}
			const enumerate = navigator.mediaDevices.enumerateDevices.bind(navigator.mediaDevices);
			navigator.mediaDevices.enumerateDevices = async (): Promise<MediaDeviceInfo[]> => {
				const { missingKinds } = window as unknown as { missingKinds: string[] };
				return (await enumerate()).filter(({ kind }) => !missingKinds.includes(kind));
			};
		}, kinds);
	};
}

async function plugIn(page: Page): Promise<void> {
	await page.evaluate(() => {
		Object.assign(window, { missingKinds: [] });
		navigator.mediaDevices.dispatchEvent(new Event('devicechange'));
	});
}

for (const { id, title, missing, message } of [
	{ id: 'G-1', title: 'a camera', missing: ['videoinput'], message: 'has no camera.' },
	{ id: 'G-2', title: 'a microphone', missing: ['audioinput'], message: 'has no microphone.' },
	{
		id: 'G-3',
		title: 'both',
		missing: ['videoinput', 'audioinput'],
		message: 'has neither a camera nor a microphone.'
	}
] satisfies { id: string; title: string; missing: Kind[]; message: string }[]) {
	test(`${id} a device without ${title} is told so and can watch`, async ({ devices }) => {
		const camera = await devices.openCamera('Nursery');
		const device = await devices.openNewDevice({ prepare: without(...missing) });
		await device.page.getByTestId('mode-selection-camera').click();
		await expect(device.page.getByTestId('message-no-device')).toContainText(message);
		await expect(device.page.getByTestId('device-selection')).toHaveCount(0);

		await device.page.getByTestId('watch-instead').click();

		await expect(device.page.getByTestId('message-no-device')).toHaveCount(0);
		await expectMovingPicture(screenOf(device, camera));
		await reopenDevice(device);
		await expectMovingPicture(screenOf(device, camera));
	});
}

test('G-4 a camera that is plugged in later is noticed', async ({ devices }) => {
	const { page } = await devices.openUnpreparedCamera('Nursery', {
		prepare: without('videoinput')
	});
	await expect(page.getByTestId('message-no-device')).toBeVisible();

	await plugIn(page);

	await expect(page.getByTestId('device-selection')).toBeVisible();
	await expect(page.getByTestId('message-no-device')).toHaveCount(0);
});

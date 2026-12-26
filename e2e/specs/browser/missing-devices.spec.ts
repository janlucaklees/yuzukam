import type { BrowserContext, Page } from '@playwright/test';

import { expect, reopenDevice, screenOf, test } from '../../support/devices';
import { expectMovingPicture } from '../../support/media';
import { leavePermissionUndecided } from '../../support/permission';

type Kind = 'videoinput' | 'audioinput';

/** Pass as `prepare`: the browser finds no device of these kinds, until they are plugged in. */
function without(...kinds: Kind[]): (context: BrowserContext) => Promise<void> {
	return async (context) => {
		await context.addInitScript((kinds) => {
			Object.assign(window, { missingKinds: kinds });
			if (!navigator.mediaDevices) {
				return;
			}
			const missing = (): string[] =>
				(window as unknown as { missingKinds: string[] }).missingKinds;
			const enumerate = navigator.mediaDevices.enumerateDevices.bind(
				navigator.mediaDevices,
			);
			navigator.mediaDevices.enumerateDevices = async (): Promise<
				MediaDeviceInfo[]
			> => (await enumerate()).filter(({ kind }) => !missing().includes(kind));
			const open = navigator.mediaDevices.getUserMedia.bind(
				navigator.mediaDevices,
			);
			navigator.mediaDevices.getUserMedia = async (
				constraints,
			): Promise<MediaStream> => {
				if (
					(constraints?.video && missing().includes('videoinput')) ||
					(constraints?.audio && missing().includes('audioinput'))
				) {
					throw new DOMException('Requested device not found', 'NotFoundError');
				}
				return open(constraints);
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
	{
		id: 'G-1',
		title: 'a camera',
		missing: ['videoinput'],
		message: 'has no camera.',
	},
	{
		id: 'G-2',
		title: 'a microphone',
		missing: ['audioinput'],
		message: 'has no microphone.',
	},
	{
		id: 'G-3',
		title: 'both',
		missing: ['videoinput', 'audioinput'],
		message: 'is missing a camera, a microphone or both.',
	},
] satisfies { id: string; title: string; missing: Kind[]; message: string }[]) {
	test(`${id} a device without ${title} is told so and can watch`, async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const device = await devices.openNewDevice({
			prepare: without(...missing),
		});
		await device.page.getByTestId('mode-selection-camera').click();
		await expect(device.page.getByTestId('message-no-device')).toContainText(
			message,
		);
		await expect(device.page.getByTestId('device-selection')).toHaveCount(0);

		await device.page.getByTestId('keep-with-me').click();

		await expect(device.page.getByTestId('message-no-device')).toHaveCount(0);
		await expectMovingPicture(screenOf(device, camera));
		await reopenDevice(device);
		await expectMovingPicture(screenOf(device, camera));
	});
}

for (const { id, title, prepare } of [
	{
		id: 'G-4',
		title: 'after the permission was given',
		prepare: without('videoinput'),
	},
	{
		id: 'G-6',
		title: 'before the permission was given',
		prepare: async (context: BrowserContext) => {
			await without('videoinput')(context);
			await leavePermissionUndecided(context);
		},
	},
]) {
	test(`${id} a camera plugged in later is noticed, ${title}`, async ({
		devices,
	}) => {
		const { page } = await devices.openUnpreparedCamera('Nursery', { prepare });
		await expect(page.getByTestId('message-no-device')).toBeVisible();

		await plugIn(page);

		await expect(page.getByTestId('device-selection')).toBeVisible();
		await expect(page.getByTestId('message-no-device')).toHaveCount(0);
	});
}

test('G-7 a browser that lists nothing before the permission is given can send', async ({
	devices,
}) => {
	const monitor = await devices.openMonitor('Kitchen');
	const camera = await devices.openCamera('Nursery', {
		prepare: leavePermissionUndecided,
	});

	await expectMovingPicture(screenOf(monitor, camera));
});

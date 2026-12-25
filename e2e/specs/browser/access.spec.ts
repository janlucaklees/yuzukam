import type { BrowserContext, Page } from '@playwright/test';

import { PIN } from '../../support/access';
import {
	enterPin,
	expect,
	expectOwnPicture,
	reopenDevice,
	screenOf,
	test
} from '../../support/devices';
import { openEntrance, type Entrance } from '../../support/entrance';
import { expectMovingPicture } from '../../support/media';
import { Client } from '../../support/server';

type TrackingWindow = Window & { tracks: MediaStreamTrack[] };

/** Pass as `prepare`: keeps every camera and microphone track the browser hands out. */
async function recordTracks(context: BrowserContext): Promise<void> {
	await context.addInitScript(() => {
		const tracks: MediaStreamTrack[] = [];
		Object.assign(window, { tracks });
		// The empty page before the app has no camera to offer.
		if (!navigator.mediaDevices) return;
		const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
		navigator.mediaDevices.getUserMedia = async (constraints): Promise<MediaStream> => {
			const stream = await open(constraints);
			tracks.push(...stream.getTracks());
			return stream;
		};
	});
}

/** The cameras and microphones the page is using right now. */
function tracksInUse(page: Page): Promise<string[]> {
	return page.evaluate(() =>
		(window as unknown as TrackingWindow).tracks
			.filter(({ readyState }) => readyState === 'live')
			.map(({ label }) => label)
	);
}

const PIN_NOT_SET = 'Set YUZUKAM_PIN to at least 6 characters';

test.describe('PIN', () => {
	let entrance: Entrance | undefined;

	test.afterEach(() => {
		entrance?.close();
		entrance = undefined;
	});

	test('K-11 a device enters the PIN once', { tag: '@smoke' }, async ({ devices }) => {
		const observer = new Client();
		await observer.expectMessage({ subject: 'connection-confirmed' });
		const camera = await devices.openCamera('Nursery');

		const device = await devices.openMonitor('Kitchen', { signedOut: true });
		const { page } = device;
		await expect(page.getByTestId('pin-entry')).toBeVisible();
		await expect(page.getByTestId('settings-toggle')).toHaveCount(0);

		// The server announces every device that comes in, and this one would have come before.
		const later = await devices.openMonitor('Bedroom');
		await observer.expectMessage({ subject: 'client-connected', payload: { uuid: later.uuid } });
		expect(JSON.stringify(observer.received)).not.toContain(device.uuid);

		await enterPin(page, PIN);
		await expectMovingPicture(screenOf(device, camera));
		await expect(page.getByTestId('settings-toggle')).toBeVisible();

		await reopenDevice(device);
		await expectMovingPicture(screenOf(device, camera));
		await expect(device.page.getByTestId('pin-entry')).toHaveCount(0);
		await observer.close();
	});

	test('K-12 a new device is asked for the PIN before its mode', async ({ devices }) => {
		const { page } = await devices.openNewDevice({ signedOut: true });
		await expect(page.getByTestId('pin-entry')).toBeVisible();
		await expect(page.getByTestId('mode-selection')).toHaveCount(0);

		await page.keyboard.press('Tab');
		await expect(page.getByTestId('pin-input')).toBeFocused();
		await page.keyboard.type(PIN);
		await page.keyboard.press('Enter');

		await expect(page.getByTestId('mode-selection')).toBeVisible();
	});

	test('K-13 wrong PINs are explained, and after five there is a break', async ({ devices }) => {
		// The break lasts a minute.
		test.setTimeout(150_000);
		entrance = await openEntrance('app-wrong-pin:3000');
		const { page } = await devices.openNewDevice({ signedOut: true, address: entrance.address });
		const input = page.getByTestId('pin-input');
		const submit = page.getByTestId('pin-submit');

		for (let attempt = 1; attempt <= 5; attempt++) {
			await enterPin(page, `wrong ${attempt}`);
			await expect(page.getByTestId('pin-problem')).toHaveText('That’s not the PIN.');
			await expect(input).toHaveValue('');
		}
		await expect(page.getByTestId('pin-wait')).toHaveText(/^Next try in \d+ seconds\.$/);
		await expect(submit).toBeDisabled();

		// Reloading does not help.
		await page.reload();
		await enterPin(page, PIN);
		await expect(page.getByTestId('pin-problem')).toHaveText(
			'Too many wrong PINs. I need a break.'
		);
		await expect(submit).toBeDisabled();

		await expect(submit).toBeEnabled({ timeout: 70_000 });
		await expect(page.getByTestId('pin-wait')).toHaveCount(0);
		await enterPin(page, PIN);
		await expect(page.getByTestId('mode-selection')).toBeVisible();
	});

	for (const { title, host } of [
		{ title: 'without a PIN', host: 'app-no-pin:3000' },
		{ title: 'with too short a PIN', host: 'app-short-pin:3000' }
	]) {
		test(`K-14 a server ${title} is explained until it has one`, async ({ devices }) => {
			entrance = await openEntrance(host);
			const { page } = await devices.openNewDevice({ address: entrance.address });
			await expect(page.getByTestId('message-pin-not-set')).toContainText(PIN_NOT_SET);
			await expect(page.getByTestId('settings-toggle')).toHaveCount(0);

			entrance.leadTo('localhost:3000');

			await expect(page.getByTestId('mode-selection')).toBeVisible();
		});
	}

	test('K-15 after a change of the PIN every device asks for it again', async ({ devices }) => {
		entrance = await openEntrance('localhost:3000');
		const { address } = entrance;
		const camera = await devices.openCamera('Nursery', { address, prepare: recordTracks });
		const monitor = await devices.openMonitor('Kitchen', { address });
		await expectMovingPicture(screenOf(monitor, camera));
		expect(await tracksInUse(camera.page)).not.toEqual([]);
		await camera.page.evaluate(() => Object.assign(window, { isSamePage: true }));

		entrance.leadTo('app-other-pin:3000');

		for (const { page } of [camera, monitor]) {
			await expect(page.getByTestId('pin-entry')).toBeVisible();
			await expect(page.getByTestId('screen-video')).toHaveCount(0);
			await expect(page.getByTestId('settings-toggle')).toHaveCount(0);
		}

		// Not because the page was loaded again, which would end them as well.
		expect(await camera.page.evaluate(() => 'isSamePage' in window)).toBe(true);
		await expect.poll(() => tracksInUse(camera.page)).toEqual([]);

		await enterPin(monitor.page, 'another PIN');
		await enterPin(camera.page, 'another PIN');
		await expectOwnPicture(camera.page);
		await expectMovingPicture(screenOf(monitor, camera));
	});

	test('K-19 without a secret every device asks again after a restart', async ({ devices }) => {
		entrance = await openEntrance('app-no-secret:3000');
		const { page } = await devices.openMonitor('Kitchen', {
			address: entrance.address,
			signedOut: true
		});
		await enterPin(page, PIN);
		await expect(page.getByTestId('message-no-camera')).toBeVisible();

		// Another server without a proper secret and with the same PIN: the same as a restart.
		entrance.leadTo('app-short-secret:3000');

		await expect(page.getByTestId('pin-entry')).toBeVisible();
		await enterPin(page, PIN);
		await expect(page.getByTestId('message-no-camera')).toBeVisible();
	});

	test('K-16 a server that is gone for a while ends nothing', async ({ devices }) => {
		entrance = await openEntrance('localhost:3000');
		const { address } = entrance;
		const camera = await devices.openCamera('Nursery', { address });
		const monitor = await devices.openMonitor('Kitchen', { address });
		await expectMovingPicture(screenOf(monitor, camera));
		await monitor.page.evaluate(() => Object.assign(window, { isSamePage: true }));

		const failed = monitor.page.waitForEvent('websocket', async (socket) => {
			await socket.waitForEvent('socketerror');
			return true;
		});
		entrance.leadTo(undefined);
		await failed;
		await expectMovingPicture(screenOf(monitor, camera));

		const confirmed = monitor.page.waitForEvent('websocket', async (socket) => {
			await socket.waitForEvent('framereceived');
			return true;
		});
		entrance.leadTo('localhost:3000');
		await confirmed;
		await expectMovingPicture(screenOf(monitor, camera));
		// Loading the app again would have failed while the server was gone.
		expect(await monitor.page.evaluate(() => 'isSamePage' in window)).toBe(true);
	});

	test('K-17 a server that does not answer at the start is waited for', async ({ devices }) => {
		entrance = await openEntrance('localhost:3000');
		const { page } = await devices.openNewDevice({ address: entrance.address });
		await page.evaluate(async () => {
			await navigator.serviceWorker.ready;
		});
		// From the second visit on, the app can open without the server.
		await page.reload();
		await expect(page.getByTestId('mode-selection')).toBeVisible();
		await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/')))).toBe(true);

		entrance.leadTo(undefined);
		await page.reload();
		await expect(page.getByTestId('message-server-unreachable')).toBeVisible();

		entrance.leadTo('localhost:3000');
		await expect(page.getByTestId('mode-selection')).toBeVisible();
	});
});

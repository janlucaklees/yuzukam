import { networkInterfaces } from 'node:os';

import { expect, screenOf, test } from '../../support/devices';
import { openEntrance, type Entrance } from '../../support/entrance';
import { expectMovingPicture } from '../../support/media';

test.describe('Server', () => {
	let entrance: Entrance | undefined;

	test.afterEach(() => {
		entrance?.close();
		entrance = undefined;
	});

	test('S-1 a server that is gone for a while ends nothing', async ({
		devices,
	}) => {
		entrance = await openEntrance('localhost:3000');
		const { address } = entrance;
		const camera = await devices.openCamera('Nursery', { address });
		const monitor = await devices.openMonitor('Kitchen', { address });
		await expectMovingPicture(screenOf(monitor, camera));
		await monitor.page.evaluate(() =>
			Object.assign(window, { isSamePage: true }),
		);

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
		expect(await monitor.page.evaluate(() => 'isSamePage' in window)).toBe(
			true,
		);
	});

	test('S-2 a server that does not answer at the start is waited for', async ({
		devices,
	}) => {
		entrance = await openEntrance('localhost:3000');
		const { page } = await devices.openNewDevice({ address: entrance.address });
		await page.evaluate(async () => {
			await navigator.serviceWorker.ready;
		});
		// From the second visit on, the app can open without the server.
		await page.reload();
		await expect(page.getByTestId('mode-selection')).toBeVisible();
		await expect
			.poll(() => page.evaluate(async () => Boolean(await caches.match('/'))))
			.toBe(true);

		entrance.leadTo(undefined);
		await page.reload();
		await expect(page.getByTestId('message-server-unreachable')).toBeVisible();

		entrance.leadTo('localhost:3000');
		await expect(page.getByTestId('mode-selection')).toBeVisible();
	});

	test('S-3 an address without encryption is refused with an explanation', async ({
		page,
	}) => {
		const { address } = Object.values(networkInterfaces())
			.flat()
			.find((entry) => entry && !entry.internal && entry.family === 'IPv4')!;

		await page.goto(`http://${address}:3000/`);

		await expect(page.getByTestId('message-insecure')).toBeVisible();
	});
});

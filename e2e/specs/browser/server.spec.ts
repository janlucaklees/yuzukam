import { networkInterfaces } from 'node:os';

import { expect, screenOf, test } from '../../support/devices';
import { openEntrance, type Entrance } from '../../support/entrance';
import { expectMovingPicture } from '../../support/media';
import { Client, holdConnection, LIMITED_HOST } from '../../support/server';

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

	test('S-4 a device the server has no room for says so, asks ever more rarely, and gets in later', async ({
		devices,
	}) => {
		// All the connections this server takes, see docker-compose.yml.
		const held = [];
		for (let count = 0; count < 12; count++) {
			held.push(
				await holdConnection({
					host: LIMITED_HOST,
					address: `203.0.113.${100 + (count % 6)}`,
				}),
			);
		}
		expect(held.map(({ status }) => status)).toEqual(Array(12).fill(101));

		let attempts = 0;
		const { page } = await devices.openMonitor('Kitchen', {
			address: `http://${LIMITED_HOST}`,
			prepare: async (context) => {
				context.on('page', (opened) =>
					opened.on('websocket', () => (attempts += 1)),
				);
			},
		});
		await expect(page.getByTestId('message-server-busy')).toContainText(
			'I keep trying',
		);

		// Every three seconds, as it was, makes seven attempts by now. After 3, 6 and 12 seconds and more
		// it is three, and a fourth only if the message took its time to show.
		await page.waitForTimeout(16_000);
		expect(attempts).toBeLessThanOrEqual(4);

		held.forEach((connection) => connection.end());
		await expect(page.getByTestId('message-no-camera')).toBeVisible({
			timeout: 40_000,
		});
		await expect(page.getByTestId('message-server-busy')).toHaveCount(0);
	});

	test('S-5 a device whose family is full says so, and gets in once another one has left', async ({
		devices,
	}) => {
		const others = Array.from({ length: 20 }, () => new Client());
		for (const other of others) {
			await other.expectMessage({ subject: 'connection-confirmed' });
		}

		const { page } = await devices.openMonitor('Kitchen');
		await expect(page.getByTestId('message-family-full')).toContainText(
			'Leave the family',
		);
		await expect(page.getByTestId('message-server-busy')).toHaveCount(0);

		await others[0].close();
		await expect(page.getByTestId('message-no-camera')).toBeVisible({
			timeout: 40_000,
		});
		await expect(page.getByTestId('message-family-full')).toHaveCount(0);

		await Promise.all(others.map((other) => other.close()));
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

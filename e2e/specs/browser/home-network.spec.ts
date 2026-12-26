import type { BrowserContext, Page } from '@playwright/test';

import { expect, screenOf, test, watcherOf } from '../../support/devices';
import {
	expectBlackPicture,
	expectMovingPicture,
	expectSilence,
} from '../../support/media';
import { Line } from '../../support/outages';
import {
	announceRouteChange,
	claimAddresses,
	playOut,
	receivedBytes,
	routeCheck,
	seenOn,
	setRouteCheck,
	videoConnections,
} from '../../support/routes';
import { Client } from '../../support/server';

const PUBLIC_ADDRESSES = [
	'203.0.113.7',
	'2001:db8::7',
	'100.64.0.7',
	'yuzukam.example',
];

/** Keeps every address that a page gets for its video connections. */
async function recordAccepted(context: BrowserContext): Promise<void> {
	await context.addInitScript(() => {
		const accepted: string[] = [];
		Object.assign(window, { accepted });
		const { addIceCandidate, setRemoteDescription } =
			RTCPeerConnection.prototype;
		RTCPeerConnection.prototype.addIceCandidate = function (
			this: RTCPeerConnection,
			candidate?: RTCIceCandidateInit | null,
		): Promise<void> {
			accepted.push(candidate?.candidate ?? '');
			return Reflect.apply(addIceCandidate, this, [candidate]);
		} as typeof addIceCandidate;
		RTCPeerConnection.prototype.setRemoteDescription = function (
			this: RTCPeerConnection,
			description: RTCSessionDescriptionInit,
		): Promise<void> {
			accepted.push(description.sdp ?? '');
			return Reflect.apply(setRemoteDescription, this, [description]);
		} as typeof setRemoteDescription;
	});
}

function acceptedBy(page: Page): Promise<string> {
	return page.evaluate(() =>
		(window as unknown as { accepted: string[] }).accepted.join('\n'),
	);
}

test.describe('Home network', () => {
	test('H-1 a device hands out only addresses of the home network', async ({
		devices,
	}) => {
		const observer = new Client();
		await observer.expectMessage({ subject: 'connection-confirmed' });
		observer.send('all', 'introduction', { type: 'monitor' });
		const camera = await devices.openCamera('Nursery', {
			prepare: claimAddresses(PUBLIC_ADDRESSES),
		});
		observer.send('all', 'introduction', { type: 'monitor' });

		await observer.expectMessage({
			sender: camera.uuid,
			subject: 'icecandidate',
		});
		const monitor = await devices.openMonitor('Kitchen');
		await expectMovingPicture(screenOf(monitor, camera));

		const told = JSON.stringify(observer.received);
		for (const address of PUBLIC_ADDRESSES) {
			expect(told).not.toContain(address);
		}
		await observer.close();
	});

	test('H-2 without an address in the home network there is no video', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: claimAddresses(PUBLIC_ADDRESSES, { only: true }),
		});
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: claimAddresses(PUBLIC_ADDRESSES, { only: true }),
		});
		await expect(screenOf(monitor, camera)).toBeVisible();

		// Much longer than a connection takes otherwise.
		await monitor.page.waitForTimeout(8_000);
		await expect(
			screenOf(monitor, camera).getByTestId('connection-connected'),
		).toHaveCount(0);
	});

	test('H-3 a device accepts only addresses of the home network', async ({
		devices,
	}) => {
		const observer = new Client();
		await observer.expectMessage({ subject: 'connection-confirmed' });
		const { uuid } = observer;
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: recordAccepted,
		});
		observer.send('all', 'introduction', { type: 'camera' });
		await expect(
			monitor.page.getByTestId(`remote-screen-${uuid}`),
		).toBeVisible();

		// A real offer, with addresses added to it.
		const offer = await monitor.page.evaluate(async () => {
			const connection = new RTCPeerConnection();
			connection.addTransceiver('video');
			return (await connection.createOffer()).sdp!;
		});
		const toCandidate = (address: string, type = 'host'): string =>
			`candidate:1 1 udp 2122260223 ${address} 50000 typ ${type}`;
		const lines = [...PUBLIC_ADDRESSES, '192.168.1.7'].map(
			(address) => `a=${toCandidate(address)}\r\n`,
		);
		observer.send(monitor.uuid, 'description', {
			type: 'offer',
			sdp: offer + lines.join(''),
		});
		for (const candidate of [
			...PUBLIC_ADDRESSES.map((address) => toCandidate(address)),
			toCandidate('192.168.1.8', 'srflx'),
			toCandidate('192.168.1.9'),
		]) {
			observer.send(monitor.uuid, 'icecandidate', {
				candidate,
				sdpMid: '0',
				sdpMLineIndex: 0,
			});
		}

		await expect.poll(() => acceptedBy(monitor.page)).toContain('192.168.1.9');
		const accepted = await acceptedBy(monitor.page);
		expect(accepted).toContain('192.168.1.7');
		for (const address of [...PUBLIC_ADDRESSES, '192.168.1.8']) {
			expect(accepted).not.toContain(address);
		}
		await observer.close();
	});

	test('H-4 a device accepts no address that is written in an unusual way', async ({
		devices,
	}) => {
		const observer = new Client();
		await observer.expectMessage({ subject: 'connection-confirmed' });
		const { uuid } = observer;
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: recordAccepted,
		});
		observer.send('all', 'introduction', { type: 'camera' });
		await expect(
			monitor.page.getByTestId(`remote-screen-${uuid}`),
		).toBeVisible();

		const offer = await monitor.page.evaluate(async () => {
			const connection = new RTCPeerConnection();
			connection.addTransceiver('video');
			return (await connection.createOffer()).sdp!;
		});
		// Browsers read a new line at each of these, and Firefox reads on after a tab or a second space.
		const endings = ['\n', '\r\r\n', '\r', '\n\r'];
		const lines = endings.map(
			(ending, index) =>
				`a=x-yuzukam:1${ending}a=candidate:1 1 udp 2122260223 203.0.113.${index + 1} 50000 typ host\r\n`,
		);
		observer.send(monitor.uuid, 'description', {
			type: 'offer',
			sdp:
				offer +
				lines.join('') +
				'a=CANDIDATE:1 1 udp 2122260223 203.0.113.5 50000 typ host\r\n' +
				' a=candidate:1 1 udp 2122260223 203.0.113.6 50000 typ host\r\n',
		});
		for (const candidate of [
			'candidate:1 1 udp 2122260223\t203.0.113.7\t50000\ttyp\thost 192.168.1.7 50000 typ host',
			'candidate:1 1 udp  192.168.1.7 203.0.113.8 50000 host typ host',
			'candidate:1 1 udp 2122260223 10.300.1.1 50000 typ host',
			'candidate:1 1 udp 2122260223 192.168.1.010 50000 typ host',
			'candidate:1 1 udp 2122260223 192.168.1.8 50000 typ host\na=candidate:1 1 udp 2122260223 203.0.113.9 50000 typ host',
			'candidate:1 1 udp 2122260223 192.168.1.7 50000 typ host 203.0.113.10 50000 typ host',
			'candidate:1 1 udp 2122260223 192.168.1.7 50000 typ host raddr 203.0.113.11 rport 50000',
			'candidate:1 1 udp 2122260223 2001:db8::7 50000 typ host',
			'candidate:1 1 udp 2122260223 ::ffff:192.168.1.7 50000 typ host',
			'candidate:1 1 udp 2122260223 fd00::203.0.113.12 50000 typ host',
			'candidate:1 1 udp 2122260223 fe80::1%eth0 50000 typ host',
			'candidate:1 1 udp 2122260223 fd12:3456::9 50000 typ host',
			'candidate:1 1 UDP 2122260223 192.168.1.9 50000 typ host',
		]) {
			observer.send(monitor.uuid, 'icecandidate', {
				candidate,
				sdpMid: '0',
				sdpMLineIndex: 0,
			});
		}

		await expect.poll(() => acceptedBy(monitor.page)).toContain('192.168.1.9');
		const accepted = await acceptedBy(monitor.page);
		expect(accepted).toContain('fd12:3456::9');
		for (const address of [
			'203.0.113.',
			'10.300.1.1',
			'192.168.1.010',
			'192.168.1.7',
			'2001:db8',
			'::ffff:',
			'%eth0',
		]) {
			expect(accepted).not.toContain(address);
		}
		await observer.close();
	});

	test('H-5 a monitor shows nothing over a route that it was never told', async ({
		devices,
	}) => {
		// The camera tells no address at all, so the monitor learns one only when the camera reaches it.
		const camera = await devices.openCamera('Nursery', {
			prepare: claimAddresses([], { only: true }),
		});
		const monitor = await devices.openMonitor('Kitchen');
		const screen = screenOf(monitor, camera);

		await expect(screen.getByTestId('not-at-home')).toBeVisible({
			timeout: 30_000,
		});
		await expect(screen.getByTestId('screen-video')).toHaveCount(0);
		await expect(screen.getByTestId('connection-connected')).toHaveCount(0);
		// Not even its name came over that route.
		await expect(screen).not.toContainText('Nursery');
	});

	test('H-6 a camera sends nothing over a route that it was never told', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		// Nobody is at the only address that the monitor tells, so the camera learns the real one only
		// when the monitor reaches it.
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: async (context) => {
				await claimAddresses(['192.168.99.99'], { only: true })(context);
				await routeCheck('open')(context);
			},
		});
		await expect(
			watcherOf(camera, monitor).getByTestId('not-at-home'),
		).toBeVisible({ timeout: 30_000 });
		await expect(
			watcherOf(camera, monitor).getByTestId('connection-connected'),
		).toHaveCount(0);
		expect(await receivedBytes(monitor.page)).toBe(0);
		await expect(
			screenOf(monitor, camera).getByTestId('screen-video'),
		).toHaveCount(0);
	});

	test('H-7 a camera sends nothing before it has checked the route', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: routeCheck('held'),
		});
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: routeCheck('held'),
		});
		const screen = screenOf(monitor, camera);
		await setRouteCheck(monitor.page, 'open');
		await expect(screen.getByTestId('connection-connected')).toBeVisible();

		await monitor.page.waitForTimeout(2_000);
		expect(await receivedBytes(monitor.page)).toBe(0);
		await expect(
			watcherOf(camera, monitor).getByTestId('connection-connected'),
		).toHaveCount(0);

		await setRouteCheck(camera.page, 'open');
		await expectMovingPicture(screen);
		await expect(
			watcherOf(camera, monitor).getByTestId('connection-connected'),
		).toBeVisible();
	});

	test('H-8 a monitor shows nothing before it has checked the route', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: routeCheck('held'),
		});
		const screen = screenOf(monitor, camera);
		await expect
			.poll(() => receivedBytes(monitor.page))
			.toBeGreaterThan(10_000);

		await expect(screen.getByTestId('screen-video')).toHaveCount(0);
		await expect(screen.getByTestId('connection-connected')).toHaveCount(0);

		await setRouteCheck(monitor.page, 'open');
		await expectMovingPicture(screen);
		await expect(screen.getByTestId('connection-connected')).toBeVisible();
	});

	test('H-10 a device hands out no address that is written in an unusual way', async ({
		devices,
	}) => {
		const observer = new Client();
		await observer.expectMessage({ subject: 'connection-confirmed' });
		observer.send('all', 'introduction', { type: 'monitor' });
		const camera = await devices.openCamera('Nursery', {
			prepare: claimAddresses([
				'::ffff:203.0.113.7',
				'::ffff:192.168.1.7',
				'fd00::203.0.113.7',
				'fe80::1%eth0',
				'192.168.1.7 50000 typ host 203.0.113.7',
				'192.168.1.7\t203.0.113.7',
				'192.168.1.7 50000 typ host\r\na=candidate:1 1 udp 1 203.0.113.7',
				'10.300.1.1',
				'010.1.1.1',
				'fd12:3456::7',
			]),
		});
		observer.send('all', 'introduction', { type: 'monitor' });

		await expect
			.poll(() => JSON.stringify(observer.received))
			.toContain('fd12:3456::7');
		const monitor = await devices.openMonitor('Kitchen');
		await expectMovingPicture(screenOf(monitor, camera));

		const told = JSON.stringify(observer.received);
		for (const address of [
			'203.0.113.',
			'192.168.1.7',
			'::ffff:',
			'%eth0',
			'10.300.1.1',
			'010.1.1.1',
		]) {
			expect(told).not.toContain(address);
		}
		await observer.close();
	});

	test('H-11 a monitor that no longer knows the route shows nothing, and goes on when it knows again', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: routeCheck('open'),
		});
		const screen = screenOf(monitor, camera);
		const video = screen.getByTestId('screen-video');
		await expectMovingPicture(screen);
		await video.evaluate((node) => node.setAttribute('data-marked', ''));

		await setRouteCheck(monitor.page, 'unknown');
		await expect(screen.getByTestId('connection-connected')).toHaveCount(0);
		await Promise.all([
			expectBlackPicture(screen),
			expectSilence(screen, 1_500),
		]);
		await expect(video).toHaveAttribute('data-marked', '');
		// Black because of the check, not because the connection was given up.
		await expect(screen.getByTestId('not-at-home')).toHaveCount(0);

		await setRouteCheck(monitor.page, 'open');
		await expectMovingPicture(screen);
		await expect(video).toHaveAttribute('data-marked', '');

		await setRouteCheck(monitor.page, 'unknown');
		await expect(screen.getByTestId('not-at-home')).toBeVisible();
		// All of that over the one connection.
		expect(await videoConnections(monitor.page)).toBe(1);
	});

	test('H-12 a camera that no longer knows the route sends nothing', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: routeCheck('open'),
		});
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: routeCheck('open'),
		});
		await expectMovingPicture(screenOf(monitor, camera));

		await setRouteCheck(camera.page, 'unknown');
		await expect(
			watcherOf(camera, monitor).getByTestId('connection-connected'),
		).toHaveCount(0);
		// What was on its way has arrived by then.
		await monitor.page.waitForTimeout(500);
		const before = await receivedBytes(monitor.page);
		await monitor.page.waitForTimeout(1_500);
		expect(await receivedBytes(monitor.page)).toBe(before);

		await expect(
			watcherOf(camera, monitor).getByTestId('not-at-home'),
		).toBeVisible();
	});

	for (const { id, check, what } of [
		{ id: 'H-13', check: 'failing', what: 'fails to tell' },
		{ id: 'H-14', check: 'held', what: 'never answers for' },
		{ id: 'H-16', check: 'partly', what: 'knows only a part of' },
	] as const) {
		test(`${id} a monitor whose browser ${what} the route shows nothing`, async ({
			devices,
		}) => {
			const camera = await devices.openCamera('Nursery');
			const monitor = await devices.openMonitor('Kitchen', {
				prepare: routeCheck('open'),
			});
			const screen = screenOf(monitor, camera);
			await expectMovingPicture(screen);

			await setRouteCheck(monitor.page, check);
			await expect(screen.getByTestId('connection-connected')).toHaveCount(0);
			await expectBlackPicture(screen);
			await expect(screen.getByTestId('not-at-home')).toBeVisible();

			// And one that never knew it.
			const other = await devices.openMonitor('Office', {
				prepare: routeCheck(check),
			});
			await expect(
				screenOf(other, camera).getByTestId('not-at-home'),
			).toBeVisible({ timeout: 30_000 });
			await expect(
				screenOf(other, camera).getByTestId('screen-video'),
			).toHaveCount(0);
		});
	}

	test('H-15 a picture survives a new look at the route while the server is away', async ({
		devices,
	}) => {
		const lines = [new Line(), new Line()];
		const [camera, monitor] = [
			await devices.openCamera('Nursery', {
				prepare: async (context) => {
					await lines[0].lay(context);
					await routeCheck('open')(context);
				},
			}),
			await devices.openMonitor('Kitchen', {
				prepare: async (context) => {
					await lines[1].lay(context);
					await routeCheck('open')(context);
				},
			}),
		];
		const screen = screenOf(monitor, camera);
		await expectMovingPicture(screen);
		await screen.evaluate((node) => node.setAttribute('data-marked', ''));
		await Promise.all(lines.map((line) => line.takeDown()));
		// Until both have noticed.
		await monitor.page.waitForTimeout(2_000);

		for (const [device, indicator] of [
			[monitor, screen.getByTestId('connection-connected')],
			[camera, watcherOf(camera, monitor).getByTestId('connection-connected')],
		] as const) {
			await setRouteCheck(device.page, 'unknown');
			await expect(indicator).toHaveCount(0);
			await device.page.waitForTimeout(1_500);
			await setRouteCheck(device.page, 'open');

			await expectMovingPicture(screen);
			await expect(screen).toHaveAttribute('data-marked', '');
			await expect(indicator).toBeVisible();
		}
	});

	test('H-17 what a browser said about the route before a change does not count after it', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: routeCheck('open'),
		});
		const screen = screenOf(monitor, camera);
		await expectMovingPicture(screen);

		await monitor.page.evaluate(() => {
			const seen = { gone: false, back: false };
			Object.assign(window, { seen });
			setInterval(() => {
				const isShown = Boolean(
					document.querySelector('[data-testid="connection-connected"]'),
				);
				seen.gone ||= !isShown;
				seen.back ||= seen.gone && isShown;
			}, 10);
		});
		// Long enough for the app to have asked, but not for the last answer to run out.
		await setRouteCheck(monitor.page, 'held');
		await monitor.page.waitForTimeout(1_100);
		// In the same moment the answers from before the change come through. After it the browser knows of
		// no route.
		expect(await announceRouteChange(monitor.page, 'unknown')).toEqual({
			dataChannel: true,
			receivers: true,
		});
		await monitor.page.waitForTimeout(1_500);
		expect(
			await monitor.page.evaluate(
				() => (window as unknown as { seen: object }).seen,
			),
		).toEqual({ gone: true, back: false });
		await expect(screen.getByTestId('not-at-home')).toBeVisible();
	});

	test('H-19 what a browser says right after a change counts only when it says it twice', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: routeCheck('open'),
		});
		await expectMovingPicture(screenOf(monitor, camera));

		// As when the browser answers the first look with what it began to collect before the change.
		await playOut(monitor.page, [
			{ after: 0, announce: true },
			{ after: 150, routeCheck: 'unknown' },
		]);
		await monitor.page.waitForTimeout(1_500);
		expect(await seenOn(monitor.page)).toMatchObject({
			gone: true,
			back: false,
		});
	});

	test('H-20 a connection that comes and goes without showing its route is refused', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: routeCheck('open'),
		});
		const monitor = await devices.openMonitor('Kitchen');
		await expectMovingPicture(screenOf(monitor, camera));

		// Five seconds without a known route, in three parts.
		await playOut(camera.page, [
			{ after: 0, routeCheck: 'unknown', announce: true },
			{ after: 2_000, state: 'disconnected' },
			{ after: 3_000, state: 'connected' },
			{ after: 5_000, state: 'disconnected' },
			{ after: 6_000, state: 'connected' },
		]);
		await expect(
			watcherOf(camera, monitor).getByTestId('not-at-home'),
		).toBeVisible({ timeout: 15_000 });
		const { noticeAt } = await seenOn(camera.page);
		expect(noticeAt).toBeGreaterThan(6_500);
		expect(noticeAt).toBeLessThan(8_500);
	});

	test('H-21 a connection that is interrupted while its route is unknown is not refused', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: routeCheck('open'),
		});
		const monitor = await devices.openMonitor('Kitchen');
		await expectMovingPicture(screenOf(monitor, camera));

		await playOut(camera.page, [
			{ after: 0, routeCheck: 'unknown', announce: true },
			{ after: 1_500, routeCheck: 'open', state: 'disconnected' },
		]);
		// The camera starts over after five seconds, as after every interruption.
		await expect
			.poll(() => videoConnections(camera.page), { timeout: 15_000 })
			.toBe(2);
		await expectMovingPicture(screenOf(monitor, camera));
		expect(await seenOn(camera.page)).toMatchObject({ noticeAt: null });
	});
});

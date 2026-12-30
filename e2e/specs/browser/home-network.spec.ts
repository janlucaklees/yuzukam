import type { BrowserContext, Page } from '@playwright/test';

import { expect, screenOf, test, watcherOf } from '../../support/devices';
import { expectMovingPicture } from '../../support/media';
import { Client } from '../../support/server';

const PUBLIC_ADDRESSES = [
	'203.0.113.7',
	'2001:db8::7',
	'100.64.0.7',
	'yuzukam.example',
];

/** Makes the browser name these addresses as its own, in addition to its real ones or instead of them. */
function claimAddresses(
	addresses: string[],
	{ only = false } = {},
): (context: BrowserContext) => Promise<void> {
	return async (context) => {
		await context.addInitScript(
			({ addresses, only }) => {
				const original = RTCPeerConnection.prototype.addEventListener;
				RTCPeerConnection.prototype.addEventListener = function (
					this: RTCPeerConnection,
					type: string,
					listener: EventListenerOrEventListenerObject,
				): void {
					if (type !== 'icecandidate') {
						original.call(this, type, listener);
						return;
					}
					const tell = listener as (event: unknown) => void;
					original.call(this, type, (event) => {
						const { candidate } = event as RTCPeerConnectionIceEvent;
						if (candidate && candidate.candidate !== '') {
							for (const address of addresses) {
								const parts = candidate.candidate.split(' ');
								parts[4] = address;
								tell({
									candidate: new RTCIceCandidate({
										...candidate.toJSON(),
										candidate: parts.join(' '),
									}),
								});
							}
							if (only) {
								return;
							}
						}
						tell(event);
					});
				} as typeof original;
			},
			{ addresses, only },
		);
	};
}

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
		// The app never puts addresses there. Browsers read more than one kind of line ending.
		const lines = [...PUBLIC_ADDRESSES, '192.168.1.7'].flatMap((address) =>
			['\r\n', '\n', '\r'].map((end) => `a=${toCandidate(address)}${end}`),
		);
		observer.send(monitor.uuid, 'description', {
			type: 'offer',
			sdp: `${offer}${lines.join('')}c=IN IP4 203.0.113.7\r\n`,
		});
		for (const candidate of [
			...PUBLIC_ADDRESSES.map((address) => toCandidate(address)),
			toCandidate('192.168.1.8', 'srflx'),
			`${toCandidate('192.168.1.7')} raddr 203.0.113.7 rport 50000`,
			`${toCandidate('192.168.1.7')}\na=${toCandidate('203.0.113.7')}`,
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
		expect(accepted).toContain('v=0');
		for (const address of [...PUBLIC_ADDRESSES, '192.168.1.7', '192.168.1.8']) {
			expect(accepted).not.toContain(address);
		}
		await observer.close();
	});

	test('H-4 without a proof that they are in the home network, neither picture nor name gets through', async ({
		devices,
	}) => {
		const prepare = pretendRoutes({ isForeign: true });
		const camera = await devices.openCamera('Nursery', { prepare });
		const monitor = await devices.openMonitor('Kitchen', { prepare });
		const screen = screenOf(monitor, camera);

		await expect(screen.getByTestId('route-refused')).toBeVisible();
		await expect(
			watcherOf(camera, monitor).getByTestId('route-refused'),
		).toBeVisible();

		await expect(screen.getByTestId('screen-video')).toHaveCount(0);
		await expect(screen).not.toContainText('Nursery');
		await expect(watcherOf(camera, monitor)).not.toContainText('Kitchen');
		expect(await sentBy(camera.page)).toBe(0);
	});

	test('H-5 a connection that leaves the home network ends, and comes back with it', async ({
		devices,
	}) => {
		test.setTimeout(120_000);
		const prepare = pretendRoutes({ isForeign: false });
		const camera = await devices.openCamera('Nursery', { prepare });
		const monitor = await devices.openMonitor('Kitchen', { prepare });
		const screen = screenOf(monitor, camera);
		await expectMovingPicture(screen);

		for (const { page } of [camera, monitor]) {
			await page.evaluate(() => Object.assign(window, { isForeign: true }));
		}
		await expect(screen.getByTestId('screen-video')).toHaveCount(0);
		await expect(screen.getByTestId('route-refused')).toBeVisible();
		await expect(
			watcherOf(camera, monitor).getByTestId('route-refused'),
		).toBeVisible();

		for (const { page } of [camera, monitor]) {
			await page.evaluate(() => Object.assign(window, { isForeign: false }));
		}
		// The camera tries again at once, and then after half a minute.
		await expect(screen.getByTestId('screen-video')).toBeVisible({
			timeout: 45_000,
		});
		await expectMovingPicture(screen);
		await expect(screen.getByTestId('route-refused')).toHaveCount(0);
	});

	test('H-6 the proof of one device is enough', async ({ devices }) => {
		// The monitor gets to know the camera only when it is connected to it.
		const camera = await devices.openCamera('Nursery', {
			prepare: claimAddresses([], { only: true }),
		});
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: pretendRoutes({ isForeign: false }),
		});
		await expectMovingPicture(screenOf(monitor, camera));

		expect(await remoteTypeOf(monitor.page)).toBe('prflx');
	});

	test('H-7 the proof of the other device does not count against what a device sees itself', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: pretendRoutes({ isForeign: true, ownAddress: '203.0.113.7' }),
		});
		// It says that the connection is in the home network.
		const monitor = await devices.openMonitor('Kitchen');
		const screen = screenOf(monitor, camera);

		await expect(screen.getByTestId('route-refused')).toBeVisible();
		await expect(
			watcherOf(camera, monitor).getByTestId('route-refused'),
		).toBeVisible();

		await expect(screen.getByTestId('screen-video')).toHaveCount(0);
		expect(await sentBy(camera.page)).toBe(0);
	});

	test('H-8 a name that arrives before a device has looked at the connection is not lost', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: async (context) => {
				await context.addInitScript(() => {
					const { getStats } = RTCPeerConnection.prototype;
					RTCPeerConnection.prototype.getStats = async function (
						this: RTCPeerConnection,
					): Promise<RTCStatsReport> {
						await new Promise((resolve) => setTimeout(resolve, 1500));
						return getStats.call(this);
					} as typeof getStats;
				});
			},
		});

		await expect(
			screenOf(monitor, camera).getByTestId('screen-info'),
		).toHaveText('Nursery');
		await expectMovingPicture(screenOf(monitor, camera));
	});

	test('H-9 a connection that is refused by mistake is there at the second try', async ({
		devices,
	}) => {
		const prepare = pretendRoutes({ isForeign: true });
		const camera = await devices.openCamera('Nursery', { prepare });
		const monitor = await devices.openMonitor('Kitchen', { prepare });
		const screen = screenOf(monitor, camera);
		await expect(screen.getByTestId('route-refused')).toBeVisible();

		for (const { page } of [camera, monitor]) {
			await page.evaluate(() => Object.assign(window, { isForeign: false }));
		}
		// Much shorter than the half minute that the camera waits later on.
		await expect(screen.getByTestId('screen-video')).toBeVisible({
			timeout: 10_000,
		});
		await expectMovingPicture(screen);
		await expect(screen.getByTestId('route-refused')).toHaveCount(0);
	});

	test('H-10 a connection that is refused twice is left alone for half a minute', async ({
		devices,
	}) => {
		test.setTimeout(120_000);
		const prepare = pretendRoutes({ isForeign: true });
		const camera = await devices.openCamera('Nursery', { prepare });
		const monitor = await devices.openMonitor('Kitchen', { prepare });
		const screen = screenOf(monitor, camera);
		await expect(screen.getByTestId('route-refused')).toBeVisible();
		await expect.poll(() => countConnections(camera.page)).toBe(2);

		// Each try takes five seconds, so a third one would have started by then.
		await monitor.page.waitForTimeout(15_000);
		expect(await countConnections(camera.page)).toBe(2);
		await expect(screen.getByTestId('route-refused')).toBeVisible();
		await expect(
			watcherOf(camera, monitor).getByTestId('route-refused'),
		).toBeVisible();

		await expect(screen.getByTestId('screen-video')).toHaveCount(0);
		await expect(screen).not.toContainText('Nursery');
		await expect(watcherOf(camera, monitor)).not.toContainText('Kitchen');
		expect(await sentBy(camera.page)).toBe(0);

		for (const { page } of [camera, monitor]) {
			await page.evaluate(() => Object.assign(window, { isForeign: false }));
		}
		await expect(screen.getByTestId('screen-video')).toBeVisible({
			timeout: 45_000,
		});
	});
});

type RouteWindow = Window & {
	isForeign: boolean;
	connections: RTCPeerConnection[];
};

/**
 * While `isForeign`, the browser says of each connection what it says of one that something in between translates,
 * or, with an `ownAddress`, of one that leaves directly from that address.
 */
function pretendRoutes({
	isForeign,
	ownAddress,
}: {
	isForeign: boolean;
	ownAddress?: string;
}): (context: BrowserContext) => Promise<void> {
	return async (context) => {
		await context.addInitScript(
			({ isForeign, ownAddress }) => {
				const connections: RTCPeerConnection[] = [];
				Object.assign(window, { isForeign, connections });
				const hidden = { candidateType: 'prflx', address: undefined };
				const candidates: Record<string, object> = {
					'local-candidate': ownAddress
						? { candidateType: 'host', address: ownAddress }
						: hidden,
					'remote-candidate': hidden,
				};
				window.RTCPeerConnection = class extends RTCPeerConnection {
					constructor(configuration?: RTCConfiguration) {
						super(configuration);
						connections.push(this);
					}

					async getStats(): Promise<RTCStatsReport> {
						const report = await super.getStats();
						if (!(window as unknown as RouteWindow).isForeign) {
							return report;
						}
						const changed = new Map<string, unknown>();
						report.forEach((entry: { id: string; type: string }) =>
							changed.set(entry.id, { ...entry, ...candidates[entry.type] }),
						);
						return changed as unknown as RTCStatsReport;
					}
				};
			},
			{ isForeign, ownAddress },
		);
	};
}

/** How often a page has started a connection. */
function countConnections(page: Page): Promise<number> {
	return page.evaluate(
		() => (window as unknown as RouteWindow).connections.length,
	);
}

/** How many bytes of picture and sound a page has sent. */
function sentBy(page: Page): Promise<number> {
	return page.evaluate(async () => {
		let bytes = 0;
		for (const connection of (window as unknown as RouteWindow).connections) {
			(await connection.getStats()).forEach(
				(entry: { type: string; bytesSent: number }) => {
					bytes += entry.type === 'outbound-rtp' ? entry.bytesSent : 0;
				},
			);
		}
		return bytes;
	});
}

/** How the browser got to know the address of the other device that it uses. */
function remoteTypeOf(page: Page): Promise<string | undefined> {
	return page.evaluate(async () => {
		const { connections } = window as unknown as RouteWindow;
		const entries: Record<string, unknown>[] = [];
		(await connections.at(-1)!.getStats()).forEach((entry) =>
			entries.push(entry),
		);
		const transport = entries.find(({ type }) => type === 'transport')!;
		const pair = entries.find(
			({ id }) => id === transport.selectedCandidatePairId,
		)!;
		return entries.find(({ id }) => id === pair.remoteCandidateId)
			?.candidateType as string | undefined;
	});
}

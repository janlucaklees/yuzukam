import type { BrowserContext, Page } from '@playwright/test';

import { recordCaptures } from '../../support/captures';
import {
	confirmDeviceSelection,
	expect,
	screenOf,
	test,
} from '../../support/devices';
import { expectMovingPicture } from '../../support/media';
import { breakVideoConnections, Line } from '../../support/outages';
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

/** Keeps the browser from naming any address of its own, until `setCutOff`. */
async function cutOff(context: BrowserContext): Promise<void> {
	await context.addInitScript(() => {
		const state = { isCutOff: true };
		Object.assign(window, { network: state });
		const original = RTCPeerConnection.prototype.addEventListener;
		RTCPeerConnection.prototype.addEventListener = function (
			this: RTCPeerConnection,
			type: string,
			listener: EventListenerOrEventListenerObject,
		): void {
			original.call(this, type, (event) => {
				if (type !== 'icecandidate' || !state.isCutOff) {
					(listener as (event: unknown) => void)(event);
				}
			});
		} as typeof original;
	});
	await recordCaptures(context);
	await context.clock.install();
}

function setCutOff(page: Page, isCutOff: boolean): Promise<void> {
	return page.evaluate((isCutOff) => {
		(window as unknown as { network: { isCutOff: boolean } }).network.isCutOff =
			isCutOff;
	}, isCutOff);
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

	test('H-4 both sides say that there is no connection, until there is one', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', { prepare: cutOff });
		const monitor = await devices.openMonitor('Kitchen', { prepare: cutOff });
		const screen = screenOf(monitor, camera);
		const info = screen.getByTestId('screen-info');
		const watcher = camera.page.getByTestId(`watching-monitor-${monitor.uuid}`);
		const notice = screen.getByTestId('no-connection');
		const pass = async (time: string): Promise<void> => {
			await camera.page.clock.fastForward(time);
			await monitor.page.clock.fastForward(time);
			// With the time, the next question for a sign of life comes. The server has to answer in between,
			// or the app takes it for lost.
			await monitor.page.waitForTimeout(250);
		};

		await expect(info).toHaveText('Connecting ...');
		await expect(watcher).toHaveText('Connecting ...');

		await pass('00:05');
		await expect(info).toHaveText('This is taking longer than usual ...');
		await expect(watcher).toHaveText('This is taking longer than usual ...');
		await expect(notice).toHaveCount(0);

		await pass('00:10');
		await expect(notice).toBeVisible();
		await expect(watcher).toContainText('No connection.');

		// The camera has started over by then, which looks like a first attempt.
		await pass('00:16');
		await expect(notice).toBeVisible();
		await expect(watcher).toContainText('No connection.');

		await setCutOff(camera.page, false);
		await setCutOff(monitor.page, false);
		await pass('00:16');
		await expectMovingPicture(screen);
		await expect(notice).toHaveCount(0);
		await expect(info).toHaveText('Nursery');
		await expect(watcher).toContainText('Kitchen');

		// The same when a connection is lost. The camera notices it after a few seconds.
		await setCutOff(camera.page, true);
		await setCutOff(monitor.page, true);
		await breakVideoConnections(monitor.page);
		await expect(watcher.getByTestId('connection-connected')).toHaveCount(0);
		await pass('00:05');
		await expect(watcher).toHaveText('This is taking longer than usual ...');
		await expect(screen.getByTestId('connection-connected')).toHaveCount(0);
		await pass('00:05');
		await expect(info).toHaveText('This is taking longer than usual ...');
		await pass('00:10');
		await expect(notice).toContainText('guest Wi-Fi');
		await expect(info).toHaveText('Nursery');
		await expect(watcher).toContainText('No connection.');
	});

	// The server sees the browsers of the tests at 127.0.0.1.
	for (const { title, address, advice } of [
		{
			title: 'in different networks',
			address: '198.51.100.7',
			advice: 'probably in different networks',
		},
		{
			title: 'in one network',
			address: '127.0.0.1',
			advice: 'guest Wi-Fi. Connect both to your normal Wi-Fi',
		},
		{
			title: 'somewhere, one of them with IPv6',
			address: '2001:db8:1:2::7',
			advice: 'Are both devices in the same Wi-Fi',
		},
	]) {
		test(`H-5 the advice fits devices ${title}`, async ({ devices }) => {
			const camera = new Client({ address });
			await camera.expectMessage({ subject: 'connection-confirmed' });
			const monitor = await devices.openMonitor('Kitchen', {
				prepare: (context) => context.clock.install(),
			});
			await camera.expectMessage({
				sender: monitor.uuid,
				subject: 'introduction',
			});
			camera.send(monitor.uuid, 'introduction', { type: 'camera' });
			const screen = monitor.page.getByTestId(`remote-screen-${camera.uuid}`);
			await expect(screen).toBeVisible();
			camera.send(monitor.uuid, 'description', {
				type: 'offer',
				sdp: await monitor.page.evaluate(async () => {
					const connection = new RTCPeerConnection();
					connection.addTransceiver('video');
					return (await connection.createOffer()).sdp!;
				}),
			});
			await camera.expectMessage({
				sender: monitor.uuid,
				subject: 'description',
			});

			await monitor.page.clock.fastForward('00:15');
			await expect(screen.getByTestId('no-connection-hint')).toContainText(
				advice,
			);
			await camera.close();
		});
	}

	test('H-6 a camera that has not been set up is no matter of the network', async ({
		devices,
	}) => {
		const camera = await devices.openUnpreparedCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: (context) => context.clock.install(),
		});
		const screen = screenOf(monitor, camera);
		await expect(screen).toBeVisible();

		await monitor.page.clock.fastForward('00:15');
		const notice = screen.getByTestId('no-connection');
		await expect(notice).toContainText('isn’t ready yet');
		await expect(notice).not.toContainText('Wi-Fi');

		await confirmDeviceSelection(camera.page);
		await expectMovingPicture(screen);
		await expect(notice).toHaveCount(0);
	});

	test('H-7 a camera that vanishes is no matter of the network', async ({
		devices,
	}) => {
		const line = new Line();
		const camera = await devices.openCamera('Nursery', {
			prepare: async (context) => {
				await line.lay(context);
				await recordCaptures(context);
			},
		});
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: (context) => context.clock.install(),
		});
		const screen = screenOf(monitor, camera);
		await expectMovingPicture(screen);

		line.vanish();
		await breakVideoConnections(camera.page);
		await expect(screen.getByTestId('connection-connected')).toHaveCount(0);
		await monitor.page.clock.fastForward('00:15');
		const notice = screen.getByTestId('no-connection');
		await expect(notice).toContainText('The connection is gone!');
		await expect(notice).toContainText('look at the device with the baby');
	});
});

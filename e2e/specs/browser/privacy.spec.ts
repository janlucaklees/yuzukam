import type { BrowserContext } from '@playwright/test';

import { expect, openSettings, screenOf, test } from '../../support/devices';
import { expectMovingPicture } from '../../support/media';

test(
	'T-1 the app talks to no host but its own',
	{ tag: '@smoke' },
	async ({ devices }) => {
		const pageOrigins = new Set<string>();
		const workerOrigins = new Set<string>();
		const socketOrigins = new Set<string>();

		const observe = async (context: BrowserContext): Promise<void> => {
			context.on('request', (request) => {
				const origins = request.serviceWorker() ? workerOrigins : pageOrigins;
				origins.add(new URL(request.url()).origin);
			});
			context.on('page', (page) => {
				page.on('websocket', (socket) => {
					socketOrigins.add(new URL(socket.url()).origin);
				});
			});
			// Requests of a video connection show up in none of the events above. The only hosts it asks
			// for help are the ones it is set up with, so keep every connection to read that.
			await context.addInitScript(() => {
				const connections: RTCPeerConnection[] = [];
				Object.assign(window, { connections });
				window.RTCPeerConnection = class extends RTCPeerConnection {
					constructor(configuration?: RTCConfiguration) {
						super(configuration);
						connections.push(this);
					}
				};
			});
		};

		const camera = await devices.openCamera('Nursery', { prepare: observe });
		const monitor = await devices.openMonitor('Kitchen', { prepare: observe });
		await expectMovingPicture(screenOf(monitor, camera));
		for (const { page } of [camera, monitor]) {
			await openSettings(page);
			await page.evaluate(async () => {
				await navigator.serviceWorker.ready;
				await document.fonts.ready;
			});
		}

		for (const { page } of [camera, monitor]) {
			const helpers = await page.evaluate(() =>
				(
					window as unknown as { connections: RTCPeerConnection[] }
				).connections.map(
					(connection) => connection.getConfiguration().iceServers,
				),
			);
			expect(helpers).toEqual([[]]);
		}
		expect([...pageOrigins]).toEqual(['http://localhost:3000']);
		expect([...workerOrigins]).toEqual(['http://localhost:3000']);
		expect([...socketOrigins]).toEqual(['ws://localhost:3000']);
	},
);

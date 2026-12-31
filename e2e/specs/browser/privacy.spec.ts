import type { BrowserContext, Page, Request } from '@playwright/test';

import {
	expect,
	expectOwnPicture,
	openSettings,
	screenOf,
	test,
} from '../../support/devices';
import { FAMILY } from '../../support/family';
import { expectMovingPicture } from '../../support/media';
import { inviteFromSettings, letIn } from '../../support/pairing';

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

test('T-6 the server of the pages does not learn who asks', async ({
	devices,
}) => {
	const requests: Request[] = [];
	const observe = (context: BrowserContext): Promise<void> => {
		context.on('request', (request) => {
			if (!new URL(request.url()).pathname.startsWith('/api/')) {
				requests.push(request);
			}
		});
		return Promise.resolve();
	};
	const camera = await devices.openCamera('Nursery', { prepare: observe });
	const code = await inviteFromSettings(camera.page);
	const monitor = await devices.openNewDevice({
		family: null,
		prepare: observe,
	});
	await monitor.page.goto(`/#code=${code}`);
	await monitor.page.getByTestId('family-accept').click();
	await letIn(camera.page, monitor.page);
	await monitor.page.getByTestId('mode-selection-monitor').click();
	await monitor.page.reload();
	await expectMovingPicture(screenOf(monitor, camera));

	expect(requests.length).toBeGreaterThan(0);
	const keys = await Promise.all(
		[camera, monitor].map(({ page }) =>
			page.evaluate(
				() => JSON.parse(localStorage.getItem('deviceKey')!) as string,
			),
		),
	);
	for (const request of requests) {
		expect(request.method()).toBe('GET');
		expect(new URL(request.url()).search).toBe('');
		const headers = await request.allHeaders();
		expect(headers).not.toHaveProperty('cookie');
		// The browser leaves out what follows the #.
		const sent = JSON.stringify([request.url().replace(/#.*$/, ''), headers]);
		for (const known of [
			code,
			code.replaceAll('-', ''),
			camera.name,
			FAMILY.roomId,
			Buffer.from(FAMILY.secret).toString('base64'),
			Buffer.from(FAMILY.secret).toString('hex'),
			camera.uuid,
			monitor.uuid,
			...keys,
		]) {
			expect(sent).not.toContain(known);
		}
	}
});

test.describe('Legal pages', () => {
	/** Opens the page behind a link, which gets a tab of its own. */
	async function follow(page: Page, link: string): Promise<Page> {
		const opening = page.context().waitForEvent('page');
		await page.getByTestId(link).click();
		return opening;
	}

	test(
		'T-2 a device without a family gets to both legal pages',
		{ tag: '@smoke' },
		async ({ devices }) => {
			const { page } = await devices.openNewDevice({ family: null });

			const privacy = await follow(page, 'legal-privacy');
			await expect(privacy.getByTestId('privacy')).toContainText(
				'Your right to object',
			);
			await expect(privacy.getByTestId('privacy')).toContainText(
				'email@janlucaklees.de',
			);
			await privacy.getByTestId('legal-imprint').click();
			for (const detail of [
				'Jan-Luca Klees',
				'32756 Detmold',
				'email@janlucaklees.de',
				'+49 176',
			]) {
				await expect(privacy.getByTestId('imprint')).toContainText(detail);
			}
			await privacy.getByTestId('legal-back').click();
			await expect(privacy.getByTestId('privacy')).toBeVisible();
			await privacy.reload();
			await expect(privacy.getByTestId('privacy')).toBeVisible();

			const imprint = await follow(page, 'legal-imprint');
			await expect(imprint.getByTestId('imprint')).toBeVisible();
			await expect(page.getByTestId('family-selection')).toBeVisible();
		},
	);

	test('T-3 the privacy notice opens from the settings and the camera films on', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openMonitor('Kitchen');
		await expectMovingPicture(screenOf(monitor, camera));

		await openSettings(camera.page);
		const privacy = await follow(camera.page, 'legal-privacy');
		await expect(privacy.getByTestId('privacy')).toBeVisible();

		await expectOwnPicture(camera.page);
		await expectMovingPicture(screenOf(monitor, camera));
	});

	for (const { language, words } of [
		{ language: 'de-DE', words: 'Dein Recht auf Widerspruch' },
		{ language: 'ja-JP', words: '異議を申し立てる権利' },
	]) {
		test(`T-4 the privacy notice speaks ${language}`, async ({ devices }) => {
			const { page } = await devices.openNewDevice({ family: null, language });

			const privacy = await follow(page, 'legal-privacy');

			await expect(privacy.getByTestId('privacy')).toContainText(words);
		});
	}

	test('T-5 a new device asks to tell everyone in the room', async ({
		devices,
	}) => {
		const { page } = await devices.openNewDevice();

		await expect(page.getByTestId('mode-selection')).toContainText(
			'tell everyone in the room',
		);
	});
});

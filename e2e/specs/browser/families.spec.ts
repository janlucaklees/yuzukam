import type { BrowserContext, Locator, Page } from '@playwright/test';

import { expectInUse, recordCaptures } from '../../support/captures';
import {
	allRemoteScreens,
	allWatchers,
	confirmDeviceSelection,
	enterCode,
	expect,
	expectOwnPicture,
	openSettings,
	reopenDevice,
	screenOf,
	test,
	watcherOf,
} from '../../support/devices';
import { Family, FAMILY, OTHER_FAMILY, toDeviceId } from '../../support/family';
import { expectMovingPicture } from '../../support/media';
import { Line } from '../../support/outages';
import { codeOn, inviteFromSettings, letIn, scan } from '../../support/pairing';
import { Client } from '../../support/server';

/**
 * The names of all that the app has stored in the browser, except for the copy of itself and the scroll
 * position that SvelteKit notes on every reload.
 */
function storedBy(page: Page): Promise<string[]> {
	return page.evaluate(async () => {
		const database = await new Promise<IDBDatabase>((resolve) => {
			const opening = indexedDB.open('yuzukam');
			opening.onsuccess = () => resolve(opening.result);
		});
		const secrets = await new Promise<IDBValidKey[]>((resolve) => {
			const reading = database
				.transaction('family')
				.objectStore('family')
				.getAllKeys();
			reading.onsuccess = () => resolve(reading.result);
		});
		database.close();
		return [
			...Object.keys(localStorage),
			...Object.keys(sessionStorage),
			...secrets.map(String),
		].filter((name) => !name.startsWith('sveltekit:'));
	});
}

/** A client that knows the code, and shows its key as someone has to for being asked about. */
async function askToJoin(
	code: string,
	spell = (key: string): string => key,
): Promise<Client> {
	const guest = new Client({ family: await Family.fromPairingCode(code) });
	await guest.expectMessage({ subject: 'connection-confirmed' });
	const { publicKey } = await crypto.subtle.generateKey(
		{ name: 'ECDH', namedCurve: 'P-256' },
		false,
		['deriveBits'],
	);
	const key = await crypto.subtle.exportKey('raw', publicKey);
	const hash = await crypto.subtle.digest('SHA-256', key);

	guest.send('all', 'join-request', {
		commitment: Buffer.from(hash).toString('base64'),
	});
	await guest.expectMessage({ subject: 'join-offer' });
	const { sender } = guest.received.find(
		({ subject }) => subject === 'join-offer',
	)!;
	guest.send(sender!, 'join-reveal', {
		publicKey: spell(Buffer.from(key).toString('base64')),
	});

	return guest;
}

/** Tells the page that it has got the focus. */
function focus(page: Page): Promise<boolean> {
	return page.evaluate(() => dispatchEvent(new Event('focus')));
}

/** Where a click hits, for clicks that don't wait until a button can be pressed. */
async function middleOf(target: Locator): Promise<{ x: number; y: number }> {
	const { x, y, width, height } = (await target.boundingBox())!;
	return { x: x + width / 2, y: y + height / 2 };
}

/** Opens a link while the app is open, and settles once the app has taken it. */
function openCode(page: Page, code: string): Promise<void> {
	return page.evaluate(
		(code) =>
			new Promise<void>((resolve) => {
				addEventListener('hashchange', () => setTimeout(resolve), {
					once: true,
				});
				location.assign(`#code=${code}`);
			}),
		code,
	);
}

test.describe('Family', () => {
	test(
		'K-1 the first device starts a family, the second joins by the QR code',
		{ tag: '@smoke' },
		async ({ devices }) => {
			const camera = await devices.openNewDevice({ family: null });
			await expect(camera.page.getByTestId('family-selection')).toBeVisible();
			await expect(camera.page.getByTestId('settings-toggle')).toHaveCount(0);
			await camera.page.getByTestId('family-start').click();

			const code = await codeOn(camera.page);
			const link = await scan(camera.page.getByTestId('pairing-qr-code'));
			expect(link).toBe(`http://localhost:3000/#code=${code}`);

			const monitor = await devices.openNewDevice({ family: null });
			await monitor.page.goto(link);
			await expect(
				monitor.page.getByTestId('family-confirmation'),
			).toBeVisible();
			expect(monitor.page.url()).toBe('http://localhost:3000/');
			await monitor.page.getByTestId('family-accept').click();
			await letIn(camera.page, monitor.page);
			await monitor.page.getByTestId('mode-selection-monitor').click();
			await expect(
				camera.page.getByTestId('family-invitation-accepted'),
			).toBeVisible();

			await camera.page.getByTestId('family-continue').click();
			await camera.page.getByTestId('mode-selection-camera').click();
			await confirmDeviceSelection(camera.page);
			await expectMovingPicture(screenOf(monitor, camera));
		},
	);

	test('K-2 a device joins with the typed code', async ({ devices }) => {
		const camera = await devices.openCamera('Nursery');
		const monitor = await devices.openNewDevice({ family: null });
		await monitor.page.getByTestId('family-join').click();

		await enterCode(monitor.page, 'ABC');
		await expect(
			monitor.page.getByTestId('pairing-code-problem'),
		).toContainText('not a code');

		const code = await inviteFromSettings(camera.page);
		// The way someone types it on a phone, with letters that look like digits.
		const typed = code
			.toLowerCase()
			.replaceAll('-', ' ')
			.replaceAll('0', 'o')
			.replaceAll('1', 'l');
		await enterCode(monitor.page, typed);
		await letIn(camera.page, monitor.page);

		await monitor.page.getByTestId('mode-selection-monitor').click();
		await expectMovingPicture(screenOf(monitor, camera));
	});

	test('K-3 a code brings in one device only', async ({ devices }) => {
		const camera = await devices.openCamera('Nursery');
		const code = await inviteFromSettings(camera.page);
		const first = await devices.openNewDevice({ family: null });
		await first.page.getByTestId('family-join').click();
		await enterCode(first.page, code);
		const sign = await letIn(camera.page, first.page);
		await expect(first.page.getByTestId('mode-selection')).toBeVisible();

		const second = await devices.openNewDevice({ family: null });
		await second.page.getByTestId('family-join').click();
		await enterCode(second.page, code);
		await expect(second.page.getByTestId('pairing-code-problem')).toContainText(
			'Nobody answers',
			{
				timeout: 25_000,
			},
		);

		await camera.page.getByTestId('family-invite-again').click();
		expect(await codeOn(camera.page)).not.toBe(code);
		await enterCode(second.page, await codeOn(camera.page));
		expect(await letIn(camera.page, second.page)).not.toBe(sign);
		await expect(second.page.getByTestId('mode-selection')).toBeVisible();
	});

	test('K-14 a device that nobody lets in stays outside', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const code = await inviteFromSettings(camera.page);
		const guest = await devices.openNewDevice({ family: null });
		await guest.page.getByTestId('family-join').click();
		await enterCode(guest.page, code);

		await expect(guest.page.getByTestId('pairing-sign')).toHaveText(
			/^\d{3} \d{3}$/,
		);
		await camera.page.getByTestId('family-keep-out').click();

		await expect(guest.page.getByTestId('pairing-code-problem')).toContainText(
			'did not let me in',
		);
		await expect(
			camera.page.getByTestId('family-invitation-declined'),
		).toBeVisible();
		expect(await storedBy(guest.page)).not.toContain('secret');
	});

	test('K-15 a device that shows another key than announced is not even asked about', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const code = await inviteFromSettings(camera.page);
		const guest = new Client({ family: await Family.fromPairingCode(code) });
		await guest.expectMessage({ subject: 'connection-confirmed' });

		guest.send('all', 'join-request', { commitment: 'AAAA' });
		await guest.expectMessage({ subject: 'join-offer' });
		const { sender, payload } = guest.received.find(
			({ subject }) => subject === 'join-offer',
		)!;
		// A proper key, only not the one it had committed to.
		guest.send(sender!, 'join-reveal', payload!);

		await expect(
			camera.page.getByTestId('family-invitation-declined'),
		).toBeVisible();
		await expect(camera.page.getByTestId('pairing-sign')).toHaveCount(0);
		await guest.expectMessage({ subject: 'join-refusal' });
		await guest.close();
	});

	test('K-18 a device that spells its announced key differently is not even asked about', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery');
		const code = await inviteFromSettings(camera.page);
		// The very key it had committed to, but as another text.
		const guest = await askToJoin(code, (key) => `${key} `);

		await expect(
			camera.page.getByTestId('family-invitation-declined'),
		).toBeVisible();
		await expect(camera.page.getByTestId('pairing-sign')).toHaveCount(0);
		await guest.expectMessage({ subject: 'join-refusal' });
		await guest.close();
	});

	for (const { answer, testId } of [
		{ answer: 'yes', testId: 'family-let-in' },
		{ answer: 'no', testId: 'family-keep-out' },
	]) {
		test(`K-19 a ${answer} that can't be sent lets nobody in`, async ({
			devices,
		}) => {
			const line = new Line();
			const camera = await devices.openCamera('Nursery', {
				prepare: line.lay,
			});
			const code = await inviteFromSettings(camera.page);
			const guest = await devices.openNewDevice({ family: null });
			await guest.page.getByTestId('family-join').click();
			await enterCode(guest.page, code);
			await expect(camera.page.getByTestId(testId)).toBeVisible();

			await line.takeDown();
			await camera.page.getByTestId(testId).click();

			await expect(
				camera.page.getByTestId('family-invitation-declined'),
			).toBeVisible();
			await expect(
				guest.page.getByTestId('pairing-code-problem'),
			).toContainText('Nobody answers');
			expect(await storedBy(guest.page)).not.toContain('secret');
		});
	}

	for (const { what, leaves } of [
		{ what: 'stays silent', leaves: false },
		{ what: 'is gone', leaves: true },
	]) {
		test(`K-20 nobody claims to know about a device that ${what} after the answer`, async ({
			devices,
		}) => {
			const camera = await devices.openCamera('Nursery');
			const code = await inviteFromSettings(camera.page);
			const guest = await askToJoin(code);

			await camera.page.getByTestId('family-let-in').click();
			await guest.expectMessage({ subject: 'join-answer' });
			await expect(
				camera.page.getByTestId('family-invitation-answering'),
			).toBeVisible();
			await expect(camera.page.getByTestId('family-let-in')).toHaveCount(0);
			if (leaves) {
				await guest.close();
			}

			await expect(
				camera.page.getByTestId('family-invitation-unconfirmed'),
			).toBeVisible({ timeout: leaves ? 5_000 : 15_000 });
			await camera.page.getByTestId('family-invite-again').click();
			expect(await codeOn(camera.page)).not.toBe(code);
			await guest.close();
		});
	}

	test('K-4 a link does nothing before someone agrees', async ({ devices }) => {
		const stranger = await devices.openMonitor('Stranger', {
			family: OTHER_FAMILY,
		});
		const link = `/#code=${await inviteFromSettings(stranger.page)}`;
		const monitor = await devices.openMonitor('Kitchen');
		const camera = await devices.openCamera('Nursery');
		await expectMovingPicture(screenOf(monitor, camera));

		// Also while the app is open.
		await camera.page.evaluate((link) => location.assign(link), link);
		await expect(camera.page.getByTestId('family-confirmation')).toBeVisible();
		await camera.page.getByTestId('family-decline').click();
		await expectOwnPicture(camera.page);
		await expectMovingPicture(screenOf(monitor, camera));
		await expect(allRemoteScreens(stranger)).toHaveCount(0);

		await camera.page.evaluate((link) => location.assign(link), link);
		await camera.page.getByTestId('family-accept').click();
		await letIn(stranger.page, camera.page);
		await expectMovingPicture(allRemoteScreens(stranger));
		// Under another id, so that nobody can tell that it was in the other family.
		await expect(screenOf(stranger, camera)).toHaveCount(0);
		await expect(allRemoteScreens(monitor)).toHaveCount(0);
	});

	test('K-21 a click meant for another page does not agree to a link', async ({
		devices,
	}) => {
		const stranger = await devices.openMonitor('Stranger', {
			family: OTHER_FAMILY,
		});
		const link = `http://localhost:3000/#code=${await inviteFromSettings(stranger.page)}`;
		const { page, context } = await devices.openCamera('Nursery');
		await context.route('http://foreign.example/', (route) =>
			route.fulfill({
				contentType: 'text/html',
				body: `<body onclick="window.open('/window', '', 'width=300,height=300'); location = '${link}'">`,
			}),
		);
		await context.route('http://foreign.example/window', (route) =>
			route.fulfill({
				contentType: 'text/html',
				body: '<body onmousedown="window.close()">',
			}),
		);

		await page.goto('http://foreign.example/');
		const opening = page.waitForEvent('popup');
		await page.mouse.click(100, 100);
		const popup = await opening;
		await popup.waitForLoadState();
		const accept = page.getByTestId('family-accept');
		// However long the question has been there, behind the window nobody has read it.
		await expect(accept).toBeVisible();
		await focus(page);
		await expect(accept).toBeEnabled();
		const { x, y } = await middleOf(accept);

		// Playwright can't lay one window over another, so the second click goes to the page itself. And it
		// makes every page believe that it has the focus, so the page is told that it has got it back.
		const closing = popup.waitForEvent('close');
		await popup.mouse.move(100, 100);
		await popup.mouse.down().catch(() => {});
		await closing;
		await focus(page);
		await page.mouse.click(x, y);

		await expect(page.getByTestId('family-confirmation')).toBeVisible();
		await expect(accept).toBeDisabled();
		await expect(stranger.page.getByTestId('pairing-sign')).toHaveCount(0);

		// The same click counts once there was time to read.
		await expect(accept).toBeEnabled();
		await page.mouse.click(x, y);
		await letIn(stranger.page, page);
	});

	test('K-22 agreeing to a link takes a moment, and always works after it', async ({
		devices,
	}) => {
		const { page } = await devices.openNewDevice({ family: null });
		const question = page.getByTestId('family-confirmation');
		const accept = page.getByTestId('family-accept');
		await openCode(page, 'ABCD-EFGH-JKMN');
		await expect(accept).toBeEnabled();
		const { x, y } = await middleOf(accept);

		// Another code is another question.
		await openCode(page, 'ABCD-EFGH-JKMP');
		await page.mouse.click(x, y);
		await expect(accept).toBeDisabled();
		await expect(question).toBeVisible();

		// A key that is still held down from before is no answer.
		await accept.focus();
		for (let i = 0; i < 15; i++) {
			await page.keyboard.down('Enter');
			await page.waitForTimeout(100);
		}
		await expect(accept).toBeEnabled();
		await expect(question).toBeVisible();
		await page.keyboard.up('Enter');

		// While the page does not have the focus, no time counts. A browser that never says that it has
		// got it back is no dead end: a press starts the time as well.
		await page.evaluate(() => {
			document.hasFocus = (): boolean => false;
			dispatchEvent(new Event('blur'));
		});
		await page.waitForTimeout(1_500);
		await expect(accept).toBeDisabled();
		await page.mouse.click(x, y);
		await expect(question).toBeVisible();
		await expect(accept).toBeEnabled();

		await expect(accept).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(question).toHaveCount(0);
	});

	test(
		'K-5 paired devices stay paired',
		{ tag: '@smoke' },
		async ({ devices }) => {
			const camera = await devices.openCamera('Nursery');
			const monitor = await devices.openMonitor('Kitchen');
			await expectMovingPicture(screenOf(monitor, camera));

			await reopenDevice(monitor, () => reopenDevice(camera));

			// Nothing is asked on either side.
			await expectMovingPicture(screenOf(monitor, camera));
		},
	);

	test('K-6 a device that leaves the family stops filming', async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: recordCaptures,
		});
		const monitor = await devices.openMonitor('Kitchen');
		await expectMovingPicture(screenOf(monitor, camera));

		await openSettings(camera.page);
		await camera.page.getByTestId('family-leave').click();
		await camera.page.getByTestId('family-leave-confirm').click();

		await expect(camera.page.getByTestId('family-selection')).toBeVisible();
		await expect(camera.page.getByTestId('settings-toggle')).toHaveCount(0);
		await expectInUse(camera.page, []);
		await expect(monitor.page.getByTestId('message-no-camera')).toBeVisible();
		await camera.page.reload();
		await expect(camera.page.getByTestId('family-selection')).toBeVisible();
		expect(await storedBy(camera.page)).toEqual([]);
	});

	test('K-13 a page that is only looked at stores nothing', async ({
		browser,
	}) => {
		const context = await browser.newContext();
		const page = await context.newPage();
		await page.goto('/');
		await expect(page.getByTestId('family-selection')).toBeVisible();
		expect(await storedBy(page)).toEqual([]);

		await page.getByTestId('family-start').click();
		await codeOn(page);
		expect(await storedBy(page)).toEqual(['secret']);
		await context.close();
	});

	test(
		'K-7 families do not see each other',
		{ tag: '@smoke' },
		async ({ devices }) => {
			const camera = await devices.openCamera('Nursery');
			const otherCamera = await devices.openCamera('Playroom', {
				family: OTHER_FAMILY,
			});
			const monitor = await devices.openMonitor('Kitchen');
			const otherMonitor = await devices.openMonitor('Office', {
				family: OTHER_FAMILY,
			});

			await expectMovingPicture(screenOf(monitor, camera));
			await expectMovingPicture(screenOf(otherMonitor, otherCamera));

			for (const device of [monitor, otherMonitor]) {
				await expect(allRemoteScreens(device)).toHaveCount(1);
			}
			for (const device of [camera, otherCamera]) {
				await expect(allWatchers(device)).toHaveCount(1);
			}
		},
	);

	test('K-8 the browser does not store the secret readably', async ({
		devices,
	}) => {
		const { page } = await devices.openNewDevice({ family: null });
		await page.getByTestId('family-start').click();
		const code = await codeOn(page);

		const stored = await page.evaluate(async () => {
			const database = await new Promise<IDBDatabase>((resolve) => {
				const opening = indexedDB.open('yuzukam');
				opening.onsuccess = () => resolve(opening.result);
			});
			const entry = await new Promise<{ key: CryptoKey; data: ArrayBuffer }>(
				(resolve) => {
					const reading = database
						.transaction('family')
						.objectStore('family')
						.get('secret');
					reading.onsuccess = () => resolve(reading.result);
				},
			);
			return {
				fields: Object.keys(entry).sort(),
				canKeyBeRead: entry.key.extractable,
				// The secret has 32 bytes. Encrypting adds 16 that detect changes.
				length: entry.data.byteLength,
				others: JSON.stringify({ ...localStorage, ...sessionStorage }),
			};
		});

		expect(stored).toMatchObject({
			fields: ['data', 'iv', 'key'],
			canKeyBeRead: false,
			length: 48,
		});
		expect(stored.others).not.toContain(code);
		expect(stored.others).not.toContain(code.replaceAll('-', ''));
	});

	test('K-9 a code that nobody uses becomes invalid', async ({ devices }) => {
		const { page } = await devices.openNewDevice({
			family: null,
			prepare: (context) => context.clock.install(),
		});
		await page.getByTestId('family-start').click();
		await codeOn(page);

		await page.clock.fastForward('10:01');

		await expect(page.getByTestId('family-invitation-expired')).toBeVisible();
		await expect(page.getByTestId('pairing-code')).toHaveCount(0);
	});
});

/** Everything a page sends to and gets from the server. */
function recordTraffic(
	traffic: string[],
): (context: BrowserContext) => Promise<void> {
	return async (context) => {
		context.on('request', (request) => traffic.push(request.url()));
		context.on('page', (page: Page) =>
			page.on('websocket', (socket) => {
				traffic.push(socket.url());
				socket.on('framesent', ({ payload }) => traffic.push(String(payload)));
				socket.on('framereceived', ({ payload }) =>
					traffic.push(String(payload)),
				);
			}),
		);
	};
}

test.describe('What the server gets to know', () => {
	test(
		'K-10 the server can read neither code nor content',
		{ tag: '@smoke' },
		async ({ devices }) => {
			const traffic: string[] = [];
			const prepare = recordTraffic(traffic);
			const camera = await devices.openCamera('Nursery', { prepare });
			const code = await inviteFromSettings(camera.page);
			const monitor = await devices.openNewDevice({ family: null, prepare });
			await monitor.page.goto(`/#code=${code}`);
			await monitor.page.getByTestId('family-accept').click();
			await expect(camera.page.getByTestId('family-let-in')).toBeVisible();
			// Before someone has agreed, there is nothing to get.
			expect(traffic.join('\n')).not.toContain('"subject":"join-answer"');
			await letIn(camera.page, monitor.page);
			await monitor.page.getByTestId('mode-selection-monitor').click();
			await expectMovingPicture(screenOf(monitor, camera));

			// What Playwright itself is told to open is no traffic; the browser leaves out what follows the #.
			const seen = traffic.map((entry) => entry.replace(/#.*$/, '')).join('\n');
			expect(seen).toContain('"subject":"join-answer"');
			expect(seen).toContain('"subject":"description"');
			for (const secret of [
				code,
				code.replaceAll('-', ''),
				'Nursery',
				'fingerprint',
				'candidate:',
				Buffer.from(FAMILY.secret).toString('base64'),
				Buffer.from(FAMILY.secret).toString('hex'),
			]) {
				expect(seen).not.toContain(secret);
			}
			// Addresses end up in the logs of proxies.
			const addresses = traffic
				.filter((entry) => /^(ws|http)/.test(entry))
				.join();
			const keys = await Promise.all(
				[camera, monitor].map(({ page }) =>
					page.evaluate(
						() => JSON.parse(localStorage.getItem('deviceKey')!) as string,
					),
				),
			);
			expect(keys.map(toDeviceId)).toEqual([camera.uuid, monitor.uuid]);
			for (const id of [FAMILY.roomId, camera.uuid, monitor.uuid, ...keys]) {
				expect(addresses).not.toContain(id);
			}
		},
	);

	test('K-12 names go from device to device, not over the server', async ({
		devices,
	}) => {
		const traffic: string[] = [];
		const camera = await devices.openCamera('Nursery', {
			prepare: recordTraffic(traffic),
		});
		const monitor = await devices.openMonitor('Kitchen');
		await expectMovingPicture(screenOf(monitor, camera));
		await expect(screenOf(monitor, camera)).toContainText('Nursery');
		await expect(watcherOf(camera, monitor)).toContainText(
			'Kitchen is watching',
		);

		const before = traffic.length;
		await openSettings(camera.page);
		await camera.page.getByTestId('settings-name').fill('Playroom');
		await expect(screenOf(monitor, camera)).toContainText('Playroom');

		const since = traffic
			.slice(before)
			.filter((entry) => !/"(ping|pong)"/.test(entry));
		expect(since).toEqual([]);
	});

	test('K-16 a message that the server delivers again has no effect', async ({
		devices,
	}) => {
		const warnings: string[] = [];
		let repeat: (() => void) | undefined;
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: async (context) => {
				context.on('console', (message) => warnings.push(message.text()));
				await context.routeWebSocket(/\/api\/connect/, (page) => {
					const server = page.connectToServer();
					server.onMessage((data) => {
						page.send(data);
						// Tells that the camera was opened anew, which ends its picture.
						if (String(data).includes('"subject":"introduction"')) {
							repeat ??= () => page.send(data);
						}
					});
				});
			},
		});
		const camera = await devices.openCamera('Nursery');
		const screen = screenOf(monitor, camera);
		await expectMovingPicture(screen);
		await screen.evaluate((node) => node.setAttribute('data-marked', ''));

		repeat!();

		await expect.poll(() => warnings.join()).toContain('Ignored a message');
		await expectMovingPicture(screen);
		await expect(screen).toHaveAttribute('data-marked', '');
	});

	test('K-17 a message that was held back for long has no effect', async ({
		devices,
	}) => {
		const monitor = await devices.openMonitor('Kitchen');
		await expect(monitor.page.getByTestId('message-no-camera')).toBeVisible();
		const [late, early, timely] = [new Client(), new Client(), new Client()];
		for (const client of [late, early, timely]) {
			await client.expectMessage({ subject: 'connection-confirmed' });
		}
		const minutes = (count: number): number => Date.now() + count * 60_000;

		late.send('all', 'presence', { type: 'camera' }, minutes(-6));
		early.send('all', 'presence', { type: 'camera' }, minutes(6));
		// A clock that is a little wrong does no harm.
		timely.send('all', 'presence', { type: 'camera' }, minutes(-4));

		await expect(allRemoteScreens(monitor)).toHaveCount(1);
		await expect(
			monitor.page.getByTestId(`remote-screen-${timely.uuid}`),
		).toBeVisible();
		for (const client of [late, early, timely]) {
			await client.close();
		}
	});

	type Forgery = (message: Record<string, unknown>) => Record<string, unknown>;

	// The server as an attacker: it replaces each message with a forged one.
	function forge(
		subject: string,
		forgery: Forgery,
	): (context: BrowserContext) => Promise<void> {
		return async (context) => {
			await context.routeWebSocket(/\/api\/connect/, (page) => {
				const server = page.connectToServer();
				server.onMessage((data) => {
					const message = JSON.parse(String(data)) as Record<string, unknown>;
					page.send(
						JSON.stringify(
							message.subject === subject ? forgery(message) : message,
						),
					);
				});
			});
		};
	}

	const CAMERA = '3f0f0f6e-7b1c-4c8e-9a51-0c6c1d1f7a10';
	const forgeries: { title: string; subject: string; forgery: Forgery }[] = [
		{
			title: 'a changed description',
			subject: 'description',
			forgery: (message) => {
				const { iv, data } = message.payload as { iv: string; data: string };
				const changed = (data.startsWith('A') ? 'B' : 'A') + data.slice(1);
				return { ...message, payload: { iv, data: changed } };
			},
		},
		{
			title: 'a description of its own',
			subject: 'description',
			forgery: (message) => ({
				...message,
				payload: { type: 'offer', sdp: 'v=0\r\n' },
			}),
		},
		{
			title: 'a camera of its own',
			subject: 'presence',
			forgery: (message) => ({
				...message,
				sender: CAMERA,
				payload: { type: 'camera' },
			}),
		},
		{
			title: 'one device passed off as another',
			subject: 'introduction',
			forgery: (message) => ({ ...message, sender: CAMERA }),
		},
	];
	for (const { title, subject, forgery } of forgeries) {
		test(`K-11 the monitor does not fall for ${title}`, async ({ devices }) => {
			const warnings: string[] = [];
			await devices.openCamera('Nursery');
			const monitor = await devices.openMonitor('Kitchen', {
				prepare: async (context) => {
					await recordCaptures(context);
					context.on('console', (message) => warnings.push(message.text()));
					await forge(subject, forgery)(context);
				},
			});
			await expect.poll(() => warnings.join()).toContain('Ignored a message');
			await expect(allRemoteScreens(monitor)).toHaveCount(1);
			await expect(
				monitor.page.getByTestId(`remote-screen-${CAMERA}`),
			).toHaveCount(0);
			if (subject === 'description') {
				const descriptions = await monitor.page.evaluate(() =>
					(
						window as unknown as {
							captures: { connections: RTCPeerConnection[] };
						}
					).captures.connections.map(
						({ remoteDescription }) => remoteDescription,
					),
				);
				expect(descriptions).toEqual([null]);
			}
		});
	}
});

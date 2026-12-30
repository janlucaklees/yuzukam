import type { BrowserContext, Page } from '@playwright/test';

import { recordCaptures } from '../../support/captures';
import {
	closeSettings,
	enterCode,
	expect,
	offeredIn,
	openSettings,
	reopenDevice,
	screenOf,
	test,
	waitForStart,
	watcherOf,
	type Devices,
} from '../../support/devices';
import {
	expectMovingPicture,
	expectSound,
	refuseSoundUntilPressed,
} from '../../support/media';
import { expectVideoConnections } from '../../support/outages';
import { codeOn } from '../../support/pairing';

const JAPANESE_FONT = 'Mochiy Pop One';

const MODE_LABELS = {
	en: ['With the baby', 'With me'],
	de: ['Beim Baby', 'Bei mir'],
	ja: ['赤ちゃんのそば', 'わたしのそば'],
};

/** The page is in this language, and says so to screen readers. */
async function expectModeSelectionIn(
	page: Page,
	language: 'en' | 'de' | 'ja',
): Promise<void> {
	const [camera, monitor] = MODE_LABELS[language];
	await expect(page.getByTestId('mode-selection-camera')).toContainText(camera);
	await expect(page.getByTestId('mode-selection-monitor')).toContainText(
		monitor,
	);
	await expect(page.locator('html')).toHaveAttribute('lang', language);
}

async function chooseLanguage(page: Page, language: string): Promise<void> {
	await page.getByTestId('settings-language').selectOption(language);
}

for (const { browser, shown, tag } of [
	{ browser: 'de-AT', shown: 'de', tag: ['@smoke'] },
	{ browser: 'ja-JP', shown: 'ja', tag: ['@smoke'] },
	{ browser: 'fr-FR', shown: 'en', tag: [] },
] as const) {
	test(
		`L-1 a browser in ${browser} gets the app in ${shown}`,
		{ tag: [...tag] },
		async ({ devices }) => {
			const { page } = await devices.openNewDevice({ language: browser });

			await expectModeSelectionIn(page, shown);
		},
	);
}

test('L-2 another language interrupts neither picture nor sound', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery', {
		prepare: recordCaptures,
	});
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await screen.getByTestId('toggle-sound').click();
	await expectMovingPicture(screen);
	await expect(watcherOf(camera, monitor)).toHaveText('Kitchen is watching');
	for (const { page } of [camera, monitor]) {
		await page.evaluate(() => Object.assign(window, { isSamePage: true }));
		await page
			.getByTestId('screen-video')
			.evaluate((video) =>
				video.addEventListener('pause', () => (video.dataset.paused = '')),
			);
	}

	await openSettings(camera.page);
	await chooseLanguage(camera.page, 'ja');
	await openSettings(monitor.page);
	await chooseLanguage(monitor.page, 'de');

	await expect(watcherOf(camera, monitor)).toHaveText('Kitchenが見守り中');
	await expect(
		camera.page.getByTestId('local-screen').getByTestId('screen-info'),
	).toHaveText('この端末');
	await expect(monitor.page.getByTestId('settings-panel')).toContainText(
		'Dieses Gerät bleibt:',
	);
	await expect(monitor.page.locator('html')).toHaveAttribute('lang', 'de');
	await expectMovingPicture(screen);
	await expectSound(screen);
	await expect(screen.getByTestId('screen-video')).toHaveJSProperty(
		'muted',
		false,
	);
	await expectVideoConnections(camera.page, 1);
	for (const { page } of [camera, monitor]) {
		expect(await page.evaluate(() => 'isSamePage' in window)).toBe(true);
		await expect(page.getByTestId('screen-video')).not.toHaveAttribute(
			'data-paused',
		);
	}
});

test('L-3 the chosen language stays, whatever the browser speaks', async ({
	devices,
}) => {
	const device = await devices.openNewDevice({ language: 'de-DE' });
	await expectModeSelectionIn(device.page, 'de');
	await openSettings(device.page);
	await expect(device.page.getByTestId('settings-language')).toHaveValue('de');
	expect(await offeredIn(device.page.getByTestId('settings-language'))).toEqual(
		['English', 'Deutsch', '日本語'],
	);

	await chooseLanguage(device.page, 'ja');
	await closeSettings(device.page);
	await expectModeSelectionIn(device.page, 'ja');

	await reopenDevice(device);
	await expectModeSelectionIn(device.page, 'ja');
});

test('L-4 a stored language the app does not know does not matter', async ({
	devices,
}) => {
	const { page } = await devices.openNewDevice({
		language: 'de-DE',
		stored: { locale: 'xx' },
	});

	await expectModeSelectionIn(page, 'de');
});

test('L-5 Japanese works without a network, with its font', async ({
	devices,
}) => {
	const { context, page } = await devices.openMonitor('Kitchen', {
		language: 'ja-JP',
	});
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
	});
	// From the second visit on, the app goes through its offline copy.
	await page.reload();
	await expect(page.getByTestId('message-no-camera')).toBeVisible();
	await expect
		.poll(() => page.evaluate(async () => Boolean(await caches.match('/'))))
		.toBe(true);

	await context.setOffline(true);
	await page.reload();

	await expect(page.getByTestId('message-offline')).toContainText(
		'インターネットにつながっていません。',
	);
	await expect.poll(() => statusOfFont(page)).toBe('loaded');
});

test('L-6 the Japanese font is loaded only for Japanese', async ({
	devices,
}) => {
	const { page } = await devices.openNewDevice();
	await openSettings(page);
	await page.evaluate(() => document.fonts.ready);
	expect(await statusOfFont(page)).toBe('unloaded');

	await chooseLanguage(page, 'ja');

	await expect.poll(() => statusOfFont(page)).toBe('loaded');
});

function statusOfFont(page: Page): Promise<string | undefined> {
	return page.evaluate(
		(family) =>
			[...document.fonts].find(
				(font) => font.family.replaceAll('"', '') === family,
			)?.status,
		JAPANESE_FONT,
	);
}

test.describe('On a small phone', () => {
	/** Pass as `prepare`: the variant of a text the app shows is no matter of chance. */
	async function pickByAddress(context: BrowserContext): Promise<void> {
		await context.addInitScript(() => {
			Math.random = (): number =>
				Number(new URLSearchParams(location.search).get('variant') ?? 0);
		});
	}

	/** The browser opens camera and microphone, but never lists them. */
	async function hideDevices(context: BrowserContext): Promise<void> {
		await pickByAddress(context);
		await context.addInitScript(() => {
			if (navigator.mediaDevices) {
				navigator.mediaDevices.enumerateDevices = (): Promise<[]> =>
					Promise.resolve([]);
			}
		});
	}

	/** The server cannot be reached. */
	async function hideServer(context: BrowserContext): Promise<void> {
		await pickByAddress(context);
		await context.route('**/api/status', (route) => route.abort());
	}

	async function openLink(page: Page): Promise<void> {
		await waitForStart(page);
		await page.evaluate(() => location.assign('#code=ABCD-EFGH-JKMN'));
	}

	const SCREENS: {
		testId: string;
		/** What it takes to get to the screen once the page is loaded. */
		reach?: (page: Page) => Promise<void>;
		open: (devices: Devices, language: string) => Promise<{ page: Page }>;
	}[] = [
		{
			testId: 'mode-selection',
			open: (devices, language) =>
				devices.openNewDevice({ language, prepare: pickByAddress }),
		},
		{
			testId: 'family-selection',
			open: (devices, language) =>
				devices.openNewDevice({
					language,
					family: null,
					prepare: pickByAddress,
				}),
		},
		{
			testId: 'family-confirmation',
			open: (devices, language) =>
				devices.openNewDevice({
					language,
					family: null,
					prepare: pickByAddress,
				}),
			reach: openLink,
		},
		{
			// Of a device that would leave its family for another one.
			testId: 'family-confirmation',
			open: (devices, language) =>
				devices.openNewDevice({ language, prepare: pickByAddress }),
			reach: openLink,
		},
		{
			testId: 'pairing-entry',
			open: (devices, language) =>
				devices.openNewDevice({
					language,
					family: null,
					prepare: pickByAddress,
				}),
			reach: async (page) => {
				await page.getByTestId('family-join').click();
				await enterCode(page, 'ABC');
				await expect(page.getByTestId('pairing-code-problem')).not.toBeEmpty();
			},
		},
		{
			testId: 'message-server-unreachable',
			open: (devices, language) =>
				devices.openNewDevice({ language, prepare: hideServer }),
		},
		{
			testId: 'message-offline',
			open: (devices, language) =>
				devices.openNewDevice({ language, prepare: pickByAddress }),
			reach: async (page) => {
				// SvelteKit fetches its error page in the background, which would fail without a network.
				await page.waitForLoadState('networkidle');
				await page.context().setOffline(true);
			},
		},
		{
			testId: 'message-no-camera',
			open: (devices, language) =>
				devices.openMonitor('Kitchen', { language, prepare: pickByAddress }),
		},
		{
			testId: 'message-permission-denied',
			open: (devices, language) =>
				devices.openUnpreparedCamera('Nursery', {
					language,
					permissions: ['geolocation'],
					prepare: pickByAddress,
				}),
		},
		{
			testId: 'message-no-device',
			open: (devices, language) =>
				devices.openUnpreparedCamera('Nursery', {
					language,
					prepare: hideDevices,
				}),
		},
	];

	for (const { name, language } of [
		{ name: 'German', language: 'de-DE' },
		{ name: 'Japanese', language: 'ja-JP' },
	]) {
		for (const [index, { testId, open, reach }] of SCREENS.entries()) {
			test(`L-7 every ${name} text of screen ${index + 1}, ${testId}, fits`, async ({
				devices,
			}) => {
				const { page } = await open(devices, language);

				// There are three or four variants, so these reach each of them.
				for (const variant of [0, 0.25, 0.5, 0.75]) {
					await page.context().setOffline(false);
					await page.goto(`/?variant=${variant}`);
					await reach?.(page);
					await page.setViewportSize({ width: 320, height: 568 });
					await expect(page.getByTestId(testId)).toBeVisible();
					await page.evaluate(() => document.fonts.ready);

					await expect(page.getByTestId('message-text')).toBeInViewport({
						ratio: 1,
					});
					await expect(page.getByTestId('message-hint')).toBeInViewport({
						ratio: 1,
					});
					await expectNothingCutOff(page);
				}
			});
		}

		test(`L-10 the ${name} invitation fits`, async ({ devices }) => {
			const { page } = await devices.openNewDevice({ language, family: null });
			await page.setViewportSize({ width: 320, height: 568 });
			await page.getByTestId('family-start').click();
			for (const testId of [
				'pairing-qr-code',
				'pairing-code',
				'family-continue',
			]) {
				await expect(page.getByTestId(testId)).toBeInViewport({ ratio: 1 });
			}
			await page.evaluate(() => document.fonts.ready);
			await expectNothingCutOff(page);

			await page.getByTestId('family-continue').click();
			await openSettings(page);
			await expectNothingCutOff(page);
			await page.getByTestId('family-add').click();
			await expect(page.getByTestId('pairing-code')).toBeVisible();
			await expectNothingCutOff(page);

			const { page: guest } = await devices.openNewDevice({
				language,
				family: null,
			});
			await guest.setViewportSize({ width: 320, height: 568 });
			await guest.getByTestId('family-join').click();
			await enterCode(guest, await codeOn(page));
			for (const [device, testId] of [
				[guest, 'pairing-sign'],
				[guest, 'message-hint'],
				[page, 'pairing-sign'],
				[page, 'family-let-in'],
				[page, 'family-keep-out'],
			] as const) {
				await expect(device.getByTestId(testId)).toBeInViewport({ ratio: 1 });
				await expectNothingCutOff(device);
			}
			await page.getByTestId('family-keep-out').click();
			await expect(guest.getByTestId('pairing-code-problem')).toBeInViewport({
				ratio: 1,
			});
			await expectNothingCutOff(guest);

			await page.getByTestId('family-add-close').click();
			await page.getByTestId('family-leave').click();
			await expect(page.getByTestId('family-leave-confirm')).toBeVisible();
			await expectNothingCutOff(page);
		});

		test(`L-9 the ${name} notice about the sound fits`, async ({ devices }) => {
			const camera = await devices.openCamera('Nursery');
			const monitor = await devices.openMonitor('Kitchen', {
				language,
				prepare: refuseSoundUntilPressed,
			});
			const screen = screenOf(monitor, camera);
			await monitor.page.setViewportSize({ width: 320, height: 568 });
			await screen.getByTestId('toggle-sound').click();
			await monitor.page.reload();

			const notice = screen.getByTestId('sound-blocked');
			await expect(notice).toBeVisible();
			await monitor.page.evaluate(() => document.fonts.ready);

			await expect(notice).toBeInViewport({ ratio: 1 });
			await expectNothingCutOff(monitor.page);
			const [inner, outer] = [
				await notice.boundingBox(),
				await screen.boundingBox(),
			];
			expect(inner!.y).toBeGreaterThanOrEqual(outer!.y);
			expect(inner!.y + inner!.height).toBeLessThanOrEqual(
				outer!.y + outer!.height,
			);
		});

		test(`L-8 the ${name} settings and device selection fit`, async ({
			devices,
		}) => {
			const { page } = await devices.openUnpreparedCamera('Nursery', {
				language,
			});
			await page.setViewportSize({ width: 320, height: 568 });
			await expect(page.getByTestId('device-selection')).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			await expectNothingCutOff(page);

			await openSettings(page);
			await expect(page.getByTestId('settings-camera')).toBeInViewport({
				ratio: 1,
			});
			await expectNothingCutOff(page);
			for (const testId of ['settings-mode', 'settings-language']) {
				expect(await spareWidthOf(page, testId), testId).toBeGreaterThan(0);
			}

			for (const [width, height] of [
				[568, 320],
				[640, 280],
			]) {
				await page.setViewportSize({ width, height });
				await page.getByTestId('settings-name').hover();
				await page.mouse.wheel(0, 1000);
				await expect(page.getByTestId('settings-camera')).toBeInViewport({
					ratio: 1,
				});
				await page.mouse.wheel(0, -1000);
				await expect(page.getByTestId('settings-mode')).toBeInViewport({
					ratio: 1,
				});
				await expectNothingCutOff(page);
			}

			// On a device that has not chosen yet, the field says so.
			const { page: newPage } = await devices.openNewDevice({ language });
			await newPage.setViewportSize({ width: 320, height: 568 });
			await openSettings(newPage);
			await newPage.evaluate(() => document.fonts.ready);
			expect(await spareWidthOf(newPage, 'settings-mode')).toBeGreaterThan(0);
		});
	}

	/** How much wider a selection field is than its chosen text. A browser cuts that off unnoticed. */
	function spareWidthOf(page: Page, testId: string): Promise<number> {
		return page.getByTestId(testId).evaluate((node) => {
			const select = node as HTMLSelectElement;
			const style = getComputedStyle(select);
			const context = document.createElement('canvas').getContext('2d')!;
			context.font = `${style.fontSize} ${style.fontFamily}`;
			const arrow = 20;
			const room =
				select.clientWidth -
				parseFloat(style.paddingLeft) -
				parseFloat(style.paddingRight) -
				arrow;
			return room - context.measureText(select.selectedOptions[0].label).width;
		});
	}

	/**
	 * No text sticks out of its box or of the page to the side. Long device names in a field may, and what
	 * SvelteKit has only screen readers say.
	 */
	async function expectNothingCutOff(page: Page): Promise<void> {
		await expect
			.poll(() =>
				page.evaluate(() =>
					[...document.querySelectorAll('body *')]
						.filter(
							(node) => node.checkVisibility() && node.childNodes.length > 0,
						)
						.filter(
							(node) =>
								!node.matches(
									'svg, svg *, select, select *, #svelte-announcer',
								),
						)
						.filter((node) => {
							const { left, right, width } = node.getBoundingClientRect();
							const hasText = [...node.childNodes].some(
								(child) =>
									child.nodeType === Node.TEXT_NODE &&
									child.textContent?.trim(),
							);
							return (
								hasText &&
								width > 0 &&
								(left < 0 ||
									right > innerWidth + 0.5 ||
									node.scrollWidth > node.clientWidth + 1) &&
								getComputedStyle(node).display !== 'inline'
							);
						})
						.map((node) => node.textContent?.trim()),
				),
			)
			.toEqual([]);
	}
});

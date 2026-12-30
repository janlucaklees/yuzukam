import {
	expect,
	test as base,
	type Browser,
	type BrowserContext,
	type Locator,
	type Page,
} from '@playwright/test';

import {
	createDeviceKey,
	FAMILY,
	rememberFamily,
	toDeviceId,
	type Family,
} from './family';

type Mode = 'camera' | 'monitor';

type Options = {
	/** Replaces the permission to use camera and microphone. */
	permissions?: string[];
	/** Further settings the device already has stored. */
	stored?: Record<string, unknown>;
	/** Where the device opens the app, if not on the usual server. */
	address?: string;
	/** The family of the device, `null` for none. */
	family?: Family | null;
	/** The language of the browser, if not English. */
	language?: string;
	/** Runs before the device opens the app. */
	prepare?: (context: BrowserContext) => Promise<void>;
};

/** One device: a browser with its own storage and one open tab. */
export type Device = {
	name: string;
	uuid: string;
	page: Page;
	context: BrowserContext;
};

export type Devices = {
	/** Opens a camera and waits until it shows its own picture. */
	openCamera: (name: string, options?: Options) => Promise<Device>;
	/** Opens a monitor. Does not wait for any camera. */
	openMonitor: (name: string, options?: Options) => Promise<Device>;
	/** Opens a device set to camera, and stops at whatever the app shows first. */
	openUnpreparedCamera: (name: string, options?: Options) => Promise<Device>;
	/** Opens a device that has never chosen a mode, and stops at whatever the app shows first. */
	openNewDevice: (options?: Options) => Promise<Device>;
};

// The one place that knows how a device gets into its mode. It has been
// paired before, unless told otherwise. Without a mode the device is a new one, with nothing stored but the key
// its id follows from: the app would make one up only later, and the tests look for the id.
export async function openDevice(
	browser: Browser,
	mode: Mode | undefined,
	name: string,
	options: Options = {},
): Promise<Device> {
	const deviceKey = createDeviceKey();
	const uuid = toDeviceId(deviceKey);
	const stored = {
		deviceKey,
		...(mode && { type: mode, name }),
		...options.stored,
	};
	const { address = 'http://localhost:3000' } = options;
	const context = await browser.newContext({
		baseURL: address,
		locale: options.language ?? 'en-US',
		// Firefox knows no such permissions; there the settings of the browser allow it.
		...(browser.browserType().name() === 'chromium' && {
			permissions: options.permissions ?? ['camera', 'microphone'],
		}),
		// Not an init script: that would run again on a reload and undo changed settings.
		storageState: {
			cookies: [],
			origins: [
				{
					origin: address,
					localStorage: Object.entries(stored).map(([key, value]) => ({
						name: key,
						value: JSON.stringify(value),
					})),
				},
			],
		},
	});
	await options.prepare?.(context);
	const page = await context.newPage();
	const { family = FAMILY } = options;
	if (family !== null) {
		await page.goto('/manifest.json');
		await rememberFamily(page, family);
	}
	await page.goto('/');
	await waitForStart(page);

	return { name, uuid, page, context };
}

/**
 * The app has started. Before that, it misses a link that is opened in the same tab: SvelteKit puts back the
 * address the page was loaded with. A link the page is loaded with is never missed.
 */
export async function waitForStart(page: Page): Promise<void> {
	await page.getByTestId(/./).first().waitFor({ state: 'attached' });
}

/** Closes the app and opens it again on the same device, which keeps what it has stored. */
export async function reopenDevice(
	device: Device,
	whileClosed?: () => Promise<void>,
): Promise<void> {
	await device.page.close();
	await whileClosed?.();
	device.page = await device.context.newPage();
	await device.page.goto('/');
}

/** Types a pairing code and sends it off. */
export async function enterCode(page: Page, code: string): Promise<void> {
	await page.getByTestId('pairing-code-input').fill(code);
	await page.getByTestId('pairing-code-submit').click();
}

/** Accepts the camera and microphone that a camera proposes on its first start. */
export async function confirmDeviceSelection(page: Page): Promise<void> {
	await page.getByTestId('device-selection-confirm-top').click();
	await expectOwnPicture(page);
}

/** The camera shows its own picture. */
export async function expectOwnPicture(page: Page): Promise<void> {
	const video = page.getByTestId('local-screen').getByTestId('screen-video');
	await expect
		.poll(() =>
			video.evaluate((node) => (node as HTMLVideoElement).currentTime),
		)
		.toBeGreaterThan(0);
}

export const test = base.extend<{ devices: Devices }>({
	devices: async ({ browser }, use) => {
		const opened: Device[] = [];
		const errors: string[] = [];

		async function open(
			mode: Mode | undefined,
			name: string,
			options?: Options,
		): Promise<Device> {
			const device = await openDevice(browser, mode, name, {
				...options,
				prepare: async (context) => {
					context.on('weberror', (error) =>
						errors.push(`${name}: ${error.error().message}`),
					);
					context.on('console', (message) => {
						if (message.text().includes('Content Security Policy')) {
							errors.push(`${name}: ${message.text()}`);
						}
					});
					await options?.prepare?.(context);
				},
			});
			opened.push(device);
			return device;
		}

		await use({
			openCamera: async (name, options) => {
				const device = await open('camera', name, options);
				await confirmDeviceSelection(device.page);
				return device;
			},
			openMonitor: (name, options) => open('monitor', name, options),
			openUnpreparedCamera: (name, options) => open('camera', name, options),
			openNewDevice: (options) => open(undefined, 'New device', options),
		});

		for (const device of opened) {
			await device.context.close();
		}
		expect(errors, 'uncaught errors and blocked content in the app').toEqual(
			[],
		);
	},
});

export { expect };

/** The screen on which a monitor shows this camera. */
export function screenOf(monitor: Device, camera: Device): Locator {
	return monitor.page.getByTestId(`remote-screen-${camera.uuid}`);
}

export function allRemoteScreens(monitor: Device): Locator {
	return monitor.page.getByTestId(/^remote-screen-/);
}

/** The line in which a camera says that this monitor is watching. */
export function watcherOf(camera: Device, monitor: Device): Locator {
	return camera.page.getByTestId(`watching-monitor-${monitor.uuid}`);
}

export function allWatchers(camera: Device): Locator {
	return camera.page.getByTestId(/^watching-monitor-/);
}

export async function openSettings(page: Page): Promise<void> {
	await page.getByTestId('settings-toggle').click();
	await expect(page.getByTestId('settings-panel')).toBeVisible();
}

export async function closeSettings(page: Page): Promise<void> {
	await page.getByTestId('settings-toggle').click();
	await expect(page.getByTestId('settings-panel')).toHaveCount(0);
}

export async function chooseMicrophone(
	page: Page,
	label: string,
): Promise<void> {
	await page.getByTestId('settings-microphone').selectOption({ label });
}

export async function chooseCamera(page: Page, label: string): Promise<void> {
	await page.getByTestId('settings-camera').selectOption({ label });
}

/** The text of the option that a selection field shows. */
export function chosenIn(select: Locator): Promise<string> {
	return select.evaluate(
		(node) => (node as HTMLSelectElement).selectedOptions[0]?.label,
	);
}

/** The texts of all options that a selection field offers. */
export function offeredIn(select: Locator): Promise<string[]> {
	return select.evaluate((node) =>
		Array.from((node as HTMLSelectElement).options, ({ label }) => label),
	);
}

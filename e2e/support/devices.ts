import {
	expect,
	test as base,
	type Browser,
	type BrowserContext,
	type Locator,
	type Page
} from '@playwright/test';

type Mode = 'camera' | 'monitor';

type Options = {
	/** Replaces the permission to use camera and microphone. */
	permissions?: string[];
	/** Further settings the device already has stored. */
	stored?: Record<string, unknown>;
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

type Devices = {
	/** Opens a camera and waits until it shows its own picture. */
	openCamera: (name: string, options?: Options) => Promise<Device>;
	/** Opens a monitor. Does not wait for any camera. */
	openMonitor: (name: string, options?: Options) => Promise<Device>;
	/** Opens a device set to camera, and stops at whatever the app shows first. */
	openUnpreparedCamera: (name: string, options?: Options) => Promise<Device>;
	/** Opens a device that has never used the app, and stops at the choice between the modes. */
	openNewDevice: (options?: Options) => Promise<Device>;
};

// The one place that knows how a device gets into its mode. What will come in front of the app (a
// PIN) is handled here and nowhere else. Without a mode the device is a new one, with nothing stored.
async function openDevice(
	browser: Browser,
	mode: Mode | undefined,
	name: string,
	options: Options = {}
): Promise<Device> {
	const stored = { ...(mode && { type: mode, name }), ...options.stored };
	const context = await browser.newContext({
		// Firefox knows no such permissions; there the settings of the browser allow it.
		...(browser.browserType().name() === 'chromium' && {
			permissions: options.permissions ?? ['camera', 'microphone']
		}),
		// Not an init script: that would run again on a reload and undo changed settings.
		storageState: {
			cookies: [],
			origins: [
				{
					origin: 'http://localhost:3000',
					localStorage: Object.entries(stored).map(([key, value]) => ({
						name: key,
						value: JSON.stringify(value)
					}))
				}
			]
		}
	});
	await options.prepare?.(context);
	const page = await context.newPage();
	await page.goto('/');

	return { name, uuid: await uuidOf(page), page, context };
}

/** Closes the app and opens it again on the same device, which keeps what it has stored. */
export async function reopenDevice(
	device: Device,
	whileClosed?: () => Promise<void>
): Promise<void> {
	await device.page.close();
	await whileClosed?.();
	device.page = await device.context.newPage();
	await device.page.goto('/');
}

/** The id under which the other devices know this one. The app gives it to itself on first start. */
async function uuidOf(page: Page): Promise<string> {
	const stored = await page.waitForFunction(() => localStorage.getItem('uuid'));
	return JSON.parse((await stored.jsonValue())!);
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
		.poll(() => video.evaluate((node) => (node as HTMLVideoElement).currentTime))
		.toBeGreaterThan(0);
}

export const test = base.extend<{ devices: Devices }>({
	devices: async ({ browser }, use) => {
		const opened: Device[] = [];
		const errors: string[] = [];

		async function open(mode: Mode | undefined, name: string, options?: Options): Promise<Device> {
			const device = await openDevice(browser, mode, name, {
				...options,
				prepare: async (context) => {
					context.on('weberror', (error) => errors.push(`${name}: ${error.error().message}`));
					context.on('console', (message) => {
						if (message.text().includes('Content Security Policy')) {
							errors.push(`${name}: ${message.text()}`);
						}
					});
					await options?.prepare?.(context);
				}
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
			openNewDevice: (options) => open(undefined, 'New device', options)
		});

		for (const device of opened) {
			await device.context.close();
		}
		expect(errors, 'uncaught errors and blocked content in the app').toEqual([]);
	}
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

export async function chooseMicrophone(page: Page, label: string): Promise<void> {
	await page.getByTestId('settings-microphone').selectOption({ label });
}

export async function chooseCamera(page: Page, label: string): Promise<void> {
	await page.getByTestId('settings-camera').selectOption({ label });
}

/** The text of the option that a selection field shows. */
export function chosenIn(select: Locator): Promise<string> {
	return select.evaluate((node) => (node as HTMLSelectElement).selectedOptions[0]?.label);
}

/** The texts of all options that a selection field offers. */
export function offeredIn(select: Locator): Promise<string[]> {
	return select.evaluate((node) =>
		Array.from((node as HTMLSelectElement).options, ({ label }) => label)
	);
}

import type { Page, WebSocketRoute } from '@playwright/test';

import {
	expectArrivals,
	forgetArrivals,
	recordArrivals,
} from '../../support/arrivals';
import {
	endCaptures,
	expectInUse,
	expectRequest,
	recordCaptures,
} from '../../support/captures';
import {
	chooseCamera,
	chooseMicrophone,
	closeSettings,
	expect,
	expectOwnPicture,
	openSettings,
	reopenDevice,
	screenOf,
	test,
	type Device,
} from '../../support/devices';
import {
	expectBlackPicture,
	expectMovingPicture,
	expectSilence,
	expectSound,
} from '../../support/media';

/** The code with which the server turns away an outdated app. */
const VERSION_MISMATCH = 4464;

const NOTHING = { picture: false, sound: false };
const EVERYTHING = { picture: true, sound: true };

async function pressBothButtons(page: Page): Promise<void> {
	await page.getByTestId('toggle-camera').click();
	await page.getByTestId('toggle-microphone').click();
}

async function expectButtonsShow(
	page: Page,
	state: 'on' | 'off',
): Promise<void> {
	for (const button of ['toggle-camera', 'toggle-microphone']) {
		await expect(page.getByTestId(button)).toHaveAttribute(
			'aria-pressed',
			String(state === 'on'),
		);
	}
}

/** From its end on, nothing at all may arrive at the monitor. */
async function switchOffBoth(camera: Device, monitor: Device): Promise<void> {
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);
	await pressBothButtons(camera.page);
	await expectButtonsShow(camera.page, 'off');
	await expectBlackPicture(screen);
	await expectSilence(screen);
	await forgetArrivals(monitor.page);
}

test('C-1 switching the camera off blacks out the monitor, sound goes on', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);

	await camera.page.getByTestId('toggle-camera').click();
	await expectBlackPicture(screen);
	await expectBlackPicture(camera.page.getByTestId('local-screen'));
	await expectSound(screen);

	await camera.page.getByTestId('toggle-camera').click();
	await expectMovingPicture(screen);
});

test('C-2 muting the microphone silences the monitor, the picture goes on', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	await expectSound(screen);

	await camera.page.getByTestId('toggle-microphone').click();
	await expectSilence(screen);
	await expectMovingPicture(screen);

	await camera.page.getByTestId('toggle-microphone').click();
	await expectSound(screen);
});

test('C-3 a monitor starts without sound and can switch it on and off', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	const video = screen.getByTestId('screen-video');
	await expectMovingPicture(screen);
	await expect(video).toHaveJSProperty('muted', true);

	await screen.getByTestId('toggle-sound').click();
	await expect(video).toHaveJSProperty('muted', false);
	await expect(video).toHaveJSProperty('paused', false);
	await expectSound(screen);

	await screen.getByTestId('toggle-sound').click();
	await expect(video).toHaveJSProperty('muted', true);
});

test('C-4 a monitor shows one camera in fullscreen and goes back', async ({
	devices,
}) => {
	const first = await devices.openCamera('Nursery');
	const second = await devices.openCamera('Playroom');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, second);
	await expectMovingPicture(screen);
	await expect(screenOf(monitor, first)).toBeVisible();

	const fullscreen = (): Promise<string | undefined> =>
		monitor.page.evaluate(
			() => (document.fullscreenElement as HTMLElement | null)?.dataset.testid,
		);

	await screen.getByTestId('toggle-fullscreen').click();
	await expect.poll(fullscreen).toBe(`remote-screen-${second.uuid}`);
	await expectMovingPicture(screen);

	await screen.getByTestId('toggle-fullscreen').click();
	await expect.poll(fullscreen).toBeUndefined();
	await expectMovingPicture(screen);
});

test('C-5 the camera button reaches a monitor that was open first', async ({
	devices,
}) => {
	const monitor = await devices.openMonitor('Kitchen');
	const camera = await devices.openCamera('Nursery');
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);

	await camera.page.getByTestId('toggle-camera').click();
	await expectBlackPicture(screen);
	await expectSound(screen);

	await camera.page.getByTestId('toggle-camera').click();
	await expectMovingPicture(screen);
});

test('C-6 the microphone button reaches a monitor that was open first', async ({
	devices,
}) => {
	const monitor = await devices.openMonitor('Kitchen');
	const camera = await devices.openCamera('Nursery');
	const screen = screenOf(monitor, camera);
	await expectSound(screen);

	await camera.page.getByTestId('toggle-microphone').click();
	await expectSilence(screen);
	await expectMovingPicture(screen);

	await camera.page.getByTestId('toggle-microphone').click();
	await expectSound(screen);
});

test('C-7 what is switched off stays off when the camera is reloaded', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen', {
		prepare: recordArrivals,
	});
	await switchOffBoth(camera, monitor);

	await camera.page.reload();
	await expectOwnPicture(camera.page);
	await expectButtonsShow(camera.page, 'off');
	await expectArrivals(monitor.page, NOTHING);

	await pressBothButtons(camera.page);
	await expectButtonsShow(camera.page, 'on');
	await expectArrivals(monitor.page, EVERYTHING);
});

for (const { id, reason, restart, inUse } of [
	{
		id: 'C-8',
		reason: 'another microphone is chosen',
		restart: (page: Page) => chooseMicrophone(page, 'Fake Audio Input 1'),
		inUse: ['Fake Audio Input 1', 'fake_device_0'],
	},
	{
		id: 'C-9',
		reason: 'another camera is chosen',
		restart: (page: Page) => chooseCamera(page, 'fake_device_2'),
		inUse: ['Fake Default Audio Input', 'fake_device_2'],
	},
	{
		id: 'C-10',
		reason: 'camera and microphone broke off',
		restart: endCaptures,
		inUse: ['Fake Default Audio Input', 'fake_device_0'],
	},
]) {
	test(`${id} what is switched off stays off when ${reason}`, async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: recordCaptures,
		});
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: recordArrivals,
		});
		await switchOffBoth(camera, monitor);
		await openSettings(camera.page);

		await expectRequest(camera.page, () => restart(camera.page));
		await expectInUse(camera.page, inUse);
		await expectArrivals(monitor.page, NOTHING);
		await expectButtonsShow(camera.page, 'off');

		await closeSettings(camera.page);
		await pressBothButtons(camera.page);
		await expectArrivals(monitor.page, EVERYTHING);
	});
}

test('C-11 a monitor opened later gets nothing from a camera that is switched off', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	await pressBothButtons(camera.page);

	const monitor = await devices.openMonitor('Kitchen', {
		prepare: recordArrivals,
	});

	await expectArrivals(monitor.page, NOTHING);
});

test('C-12 what is switched off stays off when the camera was offline', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen', {
		prepare: recordArrivals,
	});
	await switchOffBoth(camera, monitor);

	await camera.context.setOffline(true);
	await expect(camera.page.getByTestId('message-offline')).toBeVisible();
	await camera.context.setOffline(false);

	await expectOwnPicture(camera.page);
	await expectButtonsShow(camera.page, 'off');
	await expectArrivals(monitor.page, NOTHING);

	await pressBothButtons(camera.page);
	await expectArrivals(monitor.page, EVERYTHING);
});

test('C-13 what is switched off stays off when the app renews itself', async ({
	devices,
}) => {
	const sockets: WebSocketRoute[] = [];
	const camera = await devices.openCamera('Nursery', {
		prepare: async (context) => {
			await context.routeWebSocket(/\/api\/connect/, (socket) => {
				socket.connectToServer();
				sockets.push(socket);
			});
		},
	});
	const monitor = await devices.openMonitor('Kitchen', {
		prepare: recordArrivals,
	});
	await switchOffBoth(camera, monitor);
	await camera.page.evaluate(() =>
		Object.assign(window, { isBeforeReload: true }),
	);

	await sockets[0].close({ code: VERSION_MISMATCH });

	await camera.page.waitForFunction(() => !('isBeforeReload' in window));
	await expectOwnPicture(camera.page);
	await expectButtonsShow(camera.page, 'off');
	await expectArrivals(monitor.page, NOTHING);

	await pressBothButtons(camera.page);
	await expectArrivals(monitor.page, EVERYTHING);
});

test('C-14 a camera closed and opened anew starts switched on, and its buttons work', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen', {
		prepare: recordArrivals,
	});
	await switchOffBoth(camera, monitor);

	await reopenDevice(camera);
	await expectOwnPicture(camera.page);
	await expectButtonsShow(camera.page, 'on');
	await expectArrivals(monitor.page, EVERYTHING);

	await switchOffBoth(camera, monitor);
	await expectArrivals(monitor.page, NOTHING);
});

test('C-15 after a change of devices, monitors that join or reload get nothing either', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery', {
		prepare: recordCaptures,
	});
	const reloading = await devices.openMonitor('Kitchen', {
		prepare: recordArrivals,
	});
	await switchOffBoth(camera, reloading);
	await openSettings(camera.page);
	await chooseMicrophone(camera.page, 'Fake Audio Input 1');
	await chooseCamera(camera.page, 'fake_device_2');
	await expectInUse(camera.page, ['Fake Audio Input 1', 'fake_device_2']);

	const joining = await devices.openMonitor('Office', {
		prepare: recordArrivals,
	});
	await expectArrivals(joining.page, NOTHING);
	await expectArrivals(reloading.page, NOTHING);
	await reloading.page.reload();
	await expectArrivals(reloading.page, NOTHING);
	await expectArrivals(joining.page, NOTHING);

	await closeSettings(camera.page);
	await pressBothButtons(camera.page);
	await expectArrivals(joining.page, EVERYTHING);
	await expectArrivals(reloading.page, EVERYTHING);
});

for (const { id, off, button, waitUntilOff, arriving } of [
	{
		id: 'C-16',
		off: 'microphone',
		button: 'toggle-microphone',
		waitUntilOff: expectSilence,
		arriving: { picture: true, sound: false },
	},
	{
		id: 'C-17',
		off: 'camera',
		button: 'toggle-camera',
		waitUntilOff: expectBlackPicture,
		arriving: { picture: false, sound: true },
	},
]) {
	test(`${id} only the ${off} stays off when both devices change`, async ({
		devices,
	}) => {
		const camera = await devices.openCamera('Nursery', {
			prepare: recordCaptures,
		});
		const monitor = await devices.openMonitor('Kitchen', {
			prepare: recordArrivals,
		});
		await expectMovingPicture(screenOf(monitor, camera));
		await camera.page.getByTestId(button).click();
		await waitUntilOff(screenOf(monitor, camera));
		await forgetArrivals(monitor.page);
		await openSettings(camera.page);

		await chooseMicrophone(camera.page, 'Fake Audio Input 1');
		await expectInUse(camera.page, ['Fake Audio Input 1', 'fake_device_0']);
		await expectArrivals(monitor.page, arriving);
		await chooseCamera(camera.page, 'fake_device_2');
		await expectInUse(camera.page, ['Fake Audio Input 1', 'fake_device_2']);
		await expectArrivals(monitor.page, arriving);
	});
}

test('C-18 what is switched off stays off when a camera was a monitor in between', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen', {
		prepare: recordArrivals,
	});
	await switchOffBoth(camera, monitor);

	await openSettings(camera.page);
	await camera.page.getByTestId('settings-mode').selectOption('monitor');
	await expect(camera.page.getByTestId('message-no-camera')).toBeVisible();
	await camera.page.getByTestId('settings-mode').selectOption('camera');
	await closeSettings(camera.page);

	await expectOwnPicture(camera.page);
	await expectButtonsShow(camera.page, 'off');
	await expectArrivals(monitor.page, NOTHING);

	await pressBothButtons(camera.page);
	await expectArrivals(monitor.page, EVERYTHING);
});

test('C-19 the buttons work when the browser cannot store what they say', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery', {
		prepare: async (context) => {
			await context.addInitScript(() => {
				const setItem = Storage.prototype.setItem;
				Storage.prototype.setItem = function (key, value): void {
					if (this === sessionStorage) {
						throw new DOMException(
							'The quota has been exceeded.',
							'QuotaExceededError',
						);
					}
					setItem.call(this, key, value);
				};
			});
		},
	});
	const monitor = await devices.openMonitor('Kitchen', {
		prepare: recordArrivals,
	});

	await switchOffBoth(camera, monitor);

	await expectArrivals(monitor.page, NOTHING);
	await expectButtonsShow(camera.page, 'off');
});

test('C-20 a camera starts switched on when what is stored makes no sense', async ({
	devices,
}) => {
	const { page } = await devices.openCamera('Nursery');

	for (const stored of [
		'',
		'{',
		'null',
		'7',
		'{}',
		'{"audio":false}',
		'{"audio":0,"video":1}',
	]) {
		await page.evaluate(
			(stored) => sessionStorage.setItem('enabledState', stored),
			stored,
		);
		await page.reload();
		await expectOwnPicture(page);
		await expectButtonsShow(page, 'on');
	}
});

test('C-21 a camera starts switched on when the browser cannot read what is stored', async ({
	devices,
}) => {
	const { page } = await devices.openCamera('Nursery', {
		prepare: async (context) => {
			await context.addInitScript(() => {
				Object.defineProperty(window, 'sessionStorage', {
					get: () => {
						throw new DOMException(
							'The operation is insecure.',
							'SecurityError',
						);
					},
				});
			});
		},
	});

	await expectButtonsShow(page, 'on');
	await page.getByTestId('toggle-camera').click();
	await expectBlackPicture(page.getByTestId('local-screen'));
});

test('C-22 after leaving fullscreen with Escape, one press opens it again', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);
	const button = screen.getByTestId('toggle-fullscreen');
	const isFullscreen = (): Promise<boolean> =>
		monitor.page.evaluate(() => document.fullscreenElement !== null);
	await button.click();
	await expect.poll(isFullscreen).toBe(true);
	await expect(button).toHaveAttribute('aria-pressed', 'true');

	// The automated browser ignores the Escape key here. To the page it is the same.
	await monitor.page.evaluate(() => document.exitFullscreen());
	await expect.poll(isFullscreen).toBe(false);
	await expect(button).toHaveAttribute('aria-pressed', 'false');

	await button.click();
	await expect.poll(isFullscreen).toBe(true);
	await expect(button).toHaveAttribute('aria-pressed', 'true');
});

test('C-23 without fullscreen in the browser there is no button for it', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen', {
		prepare: async (context) => {
			await context.addInitScript(() => {
				Object.defineProperty(document, 'fullscreenEnabled', {
					get: () => false,
				});
			});
		},
	});
	const screen = screenOf(monitor, camera);

	await expect(screen.getByTestId('toggle-sound')).toBeVisible();
	await expect(screen.getByTestId('toggle-fullscreen')).toHaveCount(0);
});

test('C-24 a browser that refuses fullscreen does no harm', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen', {
		prepare: async (context) => {
			await context.addInitScript(() => {
				Element.prototype.requestFullscreen = (): Promise<void> =>
					Promise.reject(new TypeError('Permissions check failed'));
			});
		},
	});
	const screen = screenOf(monitor, camera);

	await screen.getByTestId('toggle-fullscreen').click();

	await expect(screen.getByTestId('toggle-fullscreen')).toHaveAttribute(
		'aria-pressed',
		'false',
	);
	await expectMovingPicture(screen);
});

test('C-25 the app can be used while the settings still disappear', async ({
	devices,
}) => {
	const camera = await devices.openCamera('Nursery');
	const monitor = await devices.openMonitor('Kitchen');
	await expectMovingPicture(screenOf(monitor, camera));
	const { page } = monitor;
	const button = page.getByTestId('toggle-sound');
	await expect(button).toHaveAttribute('aria-pressed', 'false');
	const { x, y, width, height } = (await button.boundingBox())!;
	await openSettings(page);

	await page.getByTestId('settings-toggle').click();
	// The settings have left the button, but not the page.
	await page.waitForFunction(
		(right) =>
			document
				.querySelector('[data-testid=settings-panel]')!
				.getBoundingClientRect().left > right,
		x + width,
	);
	// Not `button.click()`, which would wait until nothing is in the way.
	await page.mouse.click(x + width / 2, y + height / 2);

	await expect(page.getByTestId('settings-panel')).toBeAttached();
	await expect(button).toHaveAttribute('aria-pressed', 'true');
});

import { expect, type BrowserContext, type Page } from '@playwright/test';

type Captures = {
	/** Every camera and microphone track the browser has handed out. */
	tracks: MediaStreamTrack[];
	/** Every connection to a monitor. */
	connections: RTCPeerConnection[];
	/** Devices that are no longer there, see `unplug`. */
	unplugged: string[];
	/** Devices that are there but do not open, see `blockDevice`. */
	blocked: string[];
	/** How often a camera or microphone was asked for, and how often the answer is still open. */
	requested: number;
	pending: number;
	/** The next request gets its answer only after this. */
	gate?: Promise<void>;
	openGate?: () => void;
};

type CapturingWindow = Window & { captures: Captures };

/** Pass as `prepare`: keeps track of every camera and microphone the app has the browser open. */
export async function recordCaptures(context: BrowserContext): Promise<void> {
	await context.addInitScript(() => {
		const captures: Captures = {
			tracks: [],
			connections: [],
			unplugged: [],
			blocked: [],
			requested: 0,
			pending: 0,
		};
		Object.assign(window, { captures });

		// The empty page before the app has no camera to offer.
		if (!navigator.mediaDevices) {
			return;
		}

		window.RTCPeerConnection = class extends RTCPeerConnection {
			constructor(configuration?: RTCConfiguration) {
				super(configuration);
				captures.connections.push(this);
			}
		};

		// The browser itself refuses such a device: it is asked for one that does not exist.
		const replaceUnusable = (
			constraints?: MediaStreamConstraints,
		): MediaStreamConstraints =>
			JSON.parse(JSON.stringify(constraints), (_, value) =>
				[...captures.unplugged, ...captures.blocked].includes(value)
					? 'unusable'
					: value,
			);
		const enumerate = navigator.mediaDevices.enumerateDevices.bind(
			navigator.mediaDevices,
		);
		navigator.mediaDevices.enumerateDevices = async (): Promise<
			MediaDeviceInfo[]
		> =>
			(await enumerate()).filter(
				({ deviceId }) => !captures.unplugged.includes(deviceId),
			);

		const open = navigator.mediaDevices.getUserMedia.bind(
			navigator.mediaDevices,
		);
		navigator.mediaDevices.getUserMedia = async (
			constraints,
		): Promise<MediaStream> => {
			const { gate } = captures;
			captures.gate = undefined;
			captures.requested++;
			captures.pending++;
			try {
				const stream = await open(replaceUnusable(constraints));
				captures.tracks.push(...stream.getTracks());
				await gate;
				return stream;
			} finally {
				captures.pending--;
			}
		};
	});
}

/** Once nothing is being opened any more, exactly the devices with these names are in use. */
export async function expectInUse(page: Page, names: string[]): Promise<void> {
	await expect
		.poll(() =>
			page.evaluate(() => {
				const { pending, tracks } = (window as unknown as CapturingWindow)
					.captures;
				const live = tracks.filter(({ readyState }) => readyState === 'live');
				return { pending, inUse: live.map(({ label }) => label).sort() };
			}),
		)
		.toEqual({ pending: 0, inUse: [...names].sort() });
}

/** Exactly the devices with these names are what the camera sends to its one monitor. */
export async function expectSent(page: Page, names: string[]): Promise<void> {
	await expect
		.poll(() =>
			page.evaluate(() =>
				(window as unknown as CapturingWindow).captures.connections
					.filter(({ connectionState }) => connectionState === 'connected')
					.flatMap((connection) => connection.getSenders())
					.map(({ track }) => track?.label)
					.sort(),
			),
		)
		.toEqual([...names].sort());
}

/** Runs the action and waits until the app has asked for a camera or microphone because of it. */
export async function expectRequest(
	page: Page,
	action: () => Promise<unknown>,
): Promise<void> {
	const requested = (): Promise<number> =>
		page.evaluate(
			() => (window as unknown as CapturingWindow).captures.requested,
		);
	const before = await requested();
	await action();
	await expect.poll(requested).toBeGreaterThan(before);
}

/** Makes the next camera or microphone slow: it opens, but the app gets it only on release. */
export async function holdNextCapture(page: Page): Promise<void> {
	await page.evaluate(closeGate);
}

/** Pass as `prepare`: like recordCaptures, with the first camera or microphone already held. */
export async function recordCapturesHoldingTheFirst(
	context: BrowserContext,
): Promise<void> {
	await recordCaptures(context);
	await context.addInitScript(closeGate);
}

function closeGate(): void {
	const { captures } = window as unknown as CapturingWindow;
	captures.gate = new Promise((resolve) => (captures.openGate = resolve));
}

export async function releaseCapture(page: Page): Promise<void> {
	await page.evaluate(() =>
		(window as unknown as CapturingWindow).captures.openGate!(),
	);
}

/** Ends camera and microphone the way an unplugged device does. The fake ones can't be unplugged. */
export async function endCaptures(page: Page): Promise<void> {
	await page.evaluate(() => {
		for (const track of (window as unknown as CapturingWindow).captures
			.tracks) {
			if (track.readyState === 'live') {
				track.stop();
				track.dispatchEvent(new Event('ended'));
			}
		}
	});
}

/** Takes the device with this name away while it is in use, as far as the app can tell. */
export async function unplug(page: Page, name: string): Promise<void> {
	await page.evaluate((name) => {
		const { tracks, unplugged } = (window as unknown as CapturingWindow)
			.captures;
		const track = tracks.find(
			({ label, readyState }) => label === name && readyState === 'live',
		)!;
		unplugged.push(track.getSettings().deviceId!);
		track.stop();
		track.dispatchEvent(new Event('ended'));
	}, name);
}

/** From now on the browser refuses the device with this name, although it still lists it. */
export async function blockDevice(page: Page, name: string): Promise<void> {
	await page.evaluate(async (name) => {
		const { blocked } = (window as unknown as CapturingWindow).captures;
		const devices = await navigator.mediaDevices.enumerateDevices();
		blocked.push(devices.find(({ label }) => label === name)!.deviceId);
	}, name);
}

/**
 * Pass as `prepare`: like recordCaptures, in a browser that only tells that there are a camera and a
 * microphone, until the page has used them once.
 */
export async function recordCapturesOfHiddenDevices(
	context: BrowserContext,
): Promise<void> {
	await recordCaptures(context);
	await context.addInitScript(() => {
		if (!navigator.mediaDevices) {
			return;
		}

		const { captures } = window as unknown as CapturingWindow;
		const enumerate = navigator.mediaDevices.enumerateDevices.bind(
			navigator.mediaDevices,
		);
		navigator.mediaDevices.enumerateDevices = async (): Promise<
			MediaDeviceInfo[]
		> => {
			if (captures.tracks.length > 0) {
				return enumerate();
			}

			return ['audioinput', 'videoinput'].map(
				(kind) =>
					({ kind, deviceId: '', groupId: '', label: '' }) as MediaDeviceInfo,
			);
		};
	});
}

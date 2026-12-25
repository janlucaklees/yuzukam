import { expect, type BrowserContext, type Page } from '@playwright/test';

type Captures = {
	/** Every camera and microphone track the browser has handed out. */
	tracks: MediaStreamTrack[];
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
		const captures: Captures = { tracks: [], requested: 0, pending: 0 };
		Object.assign(window, { captures });

		// The empty page before the app has no camera to offer.
		if (!navigator.mediaDevices) {
			return;
		}

		const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
		navigator.mediaDevices.getUserMedia = async (constraints): Promise<MediaStream> => {
			const { gate } = captures;
			captures.gate = undefined;
			captures.requested++;
			captures.pending++;
			try {
				const stream = await open(constraints);
				captures.tracks.push(...stream.getTracks());
				await gate;
				return stream;
			} finally {
				captures.pending--;
			}
		};
	});
}

/** Once nothing is being opened any more, exactly these are in use, such as `['audio', 'video']`. */
export async function expectInUse(page: Page, kinds: string[]): Promise<void> {
	await expect
		.poll(() =>
			page.evaluate(() => {
				const { pending, tracks } = (window as unknown as CapturingWindow).captures;
				const live = tracks.filter(({ readyState }) => readyState === 'live');
				return { pending, inUse: live.map(({ kind }) => kind).sort() };
			})
		)
		.toEqual({ pending: 0, inUse: kinds });
}

/** Runs the action and waits until the app has asked for a camera or microphone because of it. */
export async function expectRequest(page: Page, action: () => Promise<unknown>): Promise<void> {
	const requested = (): Promise<number> =>
		page.evaluate(() => (window as unknown as CapturingWindow).captures.requested);
	const before = await requested();
	await action();
	await expect.poll(requested).toBeGreaterThan(before);
}

/** Makes the next camera or microphone slow: it opens, but the app gets it only on release. */
export async function holdNextCapture(page: Page): Promise<void> {
	await page.evaluate(closeGate);
}

/** Pass as `prepare`: like recordCaptures, with the first camera or microphone already held. */
export async function recordCapturesHoldingTheFirst(context: BrowserContext): Promise<void> {
	await recordCaptures(context);
	await context.addInitScript(closeGate);
}

function closeGate(): void {
	const { captures } = window as unknown as CapturingWindow;
	captures.gate = new Promise((resolve) => (captures.openGate = resolve));
}

export async function releaseCapture(page: Page): Promise<void> {
	await page.evaluate(() => (window as unknown as CapturingWindow).captures.openGate!());
}

/** Ends camera and microphone the way an unplugged device does. The fake ones can't be unplugged. */
export async function endCaptures(page: Page): Promise<void> {
	await page.evaluate(() => {
		for (const track of (window as unknown as CapturingWindow).captures.tracks) {
			if (track.readyState === 'live') {
				track.stop();
				track.dispatchEvent(new Event('ended'));
			}
		}
	});
}

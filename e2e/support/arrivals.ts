import { expect, type BrowserContext, type Page } from '@playwright/test';

type Arrivals = {
	/** Frames so far, and the brightest spot (0 to 255) in any of them. */
	frames: number;
	brightest: number;
	/** Seconds of sound so far, silence included, and the loudest moment (0 to 1). */
	seconds: number;
	loudest: number;
};

type ReceivingWindow = Window & { arrivals: Arrivals };

type Chunk = VideoFrame | AudioData;

// Chromium has it, TypeScript does not know it yet.
type TrackReader = new (init: { track: MediaStreamTrack }) => {
	readable: ReadableStream<Chunk>;
};

/**
 * Pass as `prepare` of a monitor: looks at every frame and every sample of sound it is sent, from
 * the first one on and without a gap. A reload of the page starts over.
 */
export async function recordArrivals(context: BrowserContext): Promise<void> {
	await context.addInitScript(() => {
		const arrivals: Arrivals = {
			frames: 0,
			brightest: 0,
			seconds: 0,
			loudest: 0,
		};
		Object.assign(window, { arrivals });
		const { MediaStreamTrackProcessor } = window as unknown as {
			MediaStreamTrackProcessor: TrackReader;
		};
		const canvas = document.createElement('canvas');
		canvas.width = 64;
		canvas.height = 48;
		const context = canvas.getContext('2d', { willReadFrequently: true })!;

		const lookAt = (frame: VideoFrame): void => {
			context.drawImage(frame, 0, 0, canvas.width, canvas.height);
			const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
			arrivals.frames++;
			arrivals.brightest = data.reduce(
				(max, value, index) => (index % 4 === 3 ? max : Math.max(max, value)),
				arrivals.brightest,
			);
		};
		const listenTo = (sound: AudioData): void => {
			const samples = new Float32Array(sound.numberOfFrames);
			sound.copyTo(samples, { planeIndex: 0, format: 'f32-planar' });
			arrivals.seconds += sound.numberOfFrames / sound.sampleRate;
			arrivals.loudest = samples.reduce(
				(max, sample) => Math.max(max, Math.abs(sample)),
				arrivals.loudest,
			);
		};
		const read = async (track: MediaStreamTrack): Promise<void> => {
			const reader = new MediaStreamTrackProcessor({
				track,
			}).readable.getReader();
			for (;;) {
				const { value, done } = await reader.read();
				if (done) {
					return;
				}
				if (value instanceof VideoFrame) {
					lookAt(value);
				} else {
					listenTo(value);
				}
				value.close();
			}
		};

		window.RTCPeerConnection = class extends RTCPeerConnection {
			constructor(configuration?: RTCConfiguration) {
				super(configuration);
				this.addEventListener('track', ({ track }) => void read(track));
			}
		};
	});
}

/** From here on only what arrives later counts. */
export async function forgetArrivals(monitor: Page): Promise<void> {
	await monitor.evaluate(() => {
		Object.assign((window as unknown as ReceivingWindow).arrivals, {
			frames: 0,
			brightest: 0,
			seconds: 0,
			loudest: 0,
		});
	});
}

/**
 * What has arrived since the page was loaded, or since `forgetArrivals`, and in three more seconds
 * of sound, long enough for the fake microphone to beep. What is not expected may not have arrived
 * even once.
 */
export async function expectArrivals(
	monitor: Page,
	expected: { picture: boolean; sound: boolean },
): Promise<void> {
	const arrivals = (): Promise<Arrivals> =>
		monitor.evaluate(() => ({
			...(window as unknown as ReceivingWindow).arrivals,
		}));

	await expect.poll(async () => (await arrivals()).frames).toBeGreaterThan(0);
	const { seconds } = await arrivals();
	await expect
		.poll(async () => (await arrivals()).seconds)
		.toBeGreaterThan(seconds + 3);

	const { brightest, loudest } = await arrivals();
	if (expected.picture) {
		expect(brightest, 'the brightest spot in any frame').toBeGreaterThan(100);
	} else {
		expect(brightest, 'the brightest spot in any frame').toBeLessThan(20);
	}
	if (expected.sound) {
		expect(loudest, 'the loudest sound').toBeGreaterThan(0.1);
	} else {
		expect(loudest, 'the loudest sound').toBeLessThan(0.001);
	}
}

import { expect, type Locator } from '@playwright/test';

type Picture = { width: number; time: number; brightest: number; pixels: string };

/** What a screen shows right now, scaled down. */
function currentPicture(screen: Locator): Promise<Picture> {
	return screen.getByTestId('screen-video').evaluate((node) => {
		const video = node as HTMLVideoElement;
		const canvas = document.createElement('canvas');
		canvas.width = 64;
		canvas.height = 48;
		const context = canvas.getContext('2d')!;
		context.drawImage(video, 0, 0, canvas.width, canvas.height);
		const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
		const colours = data.filter((_, index) => index % 4 !== 3);

		return {
			width: video.videoWidth,
			time: video.currentTime,
			brightest: Math.max(...colours),
			pixels: colours.join()
		};
	});
}

/** The highest sound level (0 to 1) that arrives at a screen within the given time. */
function soundLevel(screen: Locator, milliseconds: number): Promise<number> {
	return screen.getByTestId('screen-video').evaluate(async (node, milliseconds) => {
		const audio = new AudioContext();
		await audio.resume();
		if (audio.state !== 'running') {
			throw new Error('The sound cannot be measured: the audio context does not run.');
		}

		const analyser = audio.createAnalyser();
		analyser.fftSize = 8192;
		const stream = (node as HTMLVideoElement).srcObject as MediaStream;
		audio.createMediaStreamSource(stream).connect(analyser);

		const samples = new Float32Array(analyser.fftSize);
		const end = performance.now() + milliseconds;
		let highest = 0;
		while (performance.now() < end) {
			await new Promise((resolve) => setTimeout(resolve, 50));
			analyser.getFloatTimeDomainData(samples);
			highest = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), highest);
		}
		await audio.close();

		return highest;
	}, milliseconds);
}

/**
 * The picture is there and changes. An advancing playback time alone would not do: it also advances
 * while only black frames arrive.
 */
export async function expectMovingPicture(screen: Locator): Promise<void> {
	let previous: Picture | undefined;

	await expect(async () => {
		const before = previous;
		const now = await currentPicture(screen);
		previous = now;

		expect(now.width).toBeGreaterThan(0);
		expect(now.brightest).toBeGreaterThan(100);
		expect(now.time).toBeGreaterThan(before?.time ?? Infinity);
		expect(now.pixels).not.toBe(before?.pixels);
	}).toPass({ intervals: [250], timeout: 15_000 });
}

/** Frames still arrive, but they are black. */
export async function expectBlackPicture(screen: Locator): Promise<void> {
	let previous: Picture | undefined;

	await expect(async () => {
		const before = previous;
		const now = await currentPicture(screen);
		previous = now;

		expect(now.width).toBeGreaterThan(0);
		expect(now.brightest).toBeLessThan(20);
		expect(now.time).toBeGreaterThan(before?.time ?? Infinity);
	}).toPass({ intervals: [250], timeout: 15_000 });
}

/** The fake microphone beeps about once a second. */
export async function expectSound(screen: Locator): Promise<void> {
	await expect.poll(() => soundLevel(screen, 1_500), { timeout: 15_000 }).toBeGreaterThan(0.1);
}

export async function expectSilence(screen: Locator): Promise<void> {
	await expect.poll(() => soundLevel(screen, 3_000), { timeout: 15_000 }).toBeLessThan(0.001);
}

/**
 * Watches a screen without a gap while the action runs and for three more seconds of playback, long
 * enough for the fake microphone to beep. Not a single bright frame and no sound may arrive.
 */
export async function expectNothingArrivesDuring(
	screen: Locator,
	action: () => Promise<void>
): Promise<void> {
	const observation = await screen.getByTestId('screen-video').evaluateHandle(async (node) => {
		const video = node as HTMLVideoElement;
		const canvas = document.createElement('canvas');
		canvas.width = 64;
		canvas.height = 48;
		const context = canvas.getContext('2d', { willReadFrequently: true })!;

		const audio = new AudioContext();
		await audio.resume();
		if (audio.state !== 'running') {
			throw new Error('The sound cannot be measured: the audio context does not run.');
		}
		// Holds more than half a second, so that looking at every frame misses nothing.
		const analyser = audio.createAnalyser();
		analyser.fftSize = 32768;
		audio.createMediaStreamSource(video.srcObject as MediaStream).connect(analyser);
		const samples = new Float32Array(analyser.fftSize);

		const seen = { frames: 0, brightest: 0, loudest: 0 };
		const measureSound = (): void => {
			analyser.getFloatTimeDomainData(samples);
			seen.loudest = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), seen.loudest);
		};
		const measureFrame = (): void => {
			context.drawImage(video, 0, 0, canvas.width, canvas.height);
			const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
			seen.frames++;
			seen.brightest = data.reduce(
				(max, value, index) => (index % 4 === 3 ? max : Math.max(max, value)),
				seen.brightest
			);
			video.requestVideoFrameCallback(measureFrame);
		};
		video.requestVideoFrameCallback(measureFrame);
		const timer = setInterval(measureSound, 200);

		return {
			finish: async (): Promise<typeof seen> => {
				const end = video.currentTime + 3;
				while (video.currentTime < end) {
					await new Promise((resolve) => setTimeout(resolve, 50));
				}
				clearInterval(timer);
				measureSound();
				await audio.close();
				return { ...seen };
			}
		};
	});

	await action();

	const { frames, brightest, loudest } = await observation.evaluate(({ finish }) => finish());
	expect(frames).toBeGreaterThan(0);
	expect(brightest, 'the brightest spot in any frame').toBeLessThan(20);
	expect(loudest, 'the loudest sound').toBeLessThan(0.001);
}

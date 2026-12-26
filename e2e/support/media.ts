import { expect, type BrowserContext, type Locator } from '@playwright/test';

type Picture = {
	width: number;
	time: number;
	brightest: number;
	pixels: string;
};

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
			pixels: colours.join(),
		};
	});
}

/** The highest sound level (0 to 1) that arrives at a screen within the given time. */
function soundLevel(screen: Locator, milliseconds: number): Promise<number> {
	return screen
		.getByTestId('screen-video')
		.evaluate(async (node, milliseconds) => {
			const audio = new AudioContext();
			await audio.resume();
			if (audio.state !== 'running') {
				throw new Error(
					'The sound cannot be measured: the audio context does not run.',
				);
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
				highest = samples.reduce(
					(max, sample) => Math.max(max, Math.abs(sample)),
					highest,
				);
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
	await expect
		.poll(() => soundLevel(screen, 1_500), { timeout: 15_000 })
		.toBeGreaterThan(0.1);
}

/** Nothing is heard for the given time, which has to be longer than the pause between two beeps. */
export async function expectSilence(
	screen: Locator,
	milliseconds = 3_000,
): Promise<void> {
	await expect
		.poll(() => soundLevel(screen, milliseconds), { timeout: 15_000 })
		.toBeLessThan(0.001);
}

/**
 * Pass as `prepare`: plays with sound only after a real press, as browsers do on a page nobody has touched yet. The
 * automated browser is not that strict: to it, every look of a test at the page counts as a touch.
 */
export async function refuseSoundUntilPressed(
	context: BrowserContext,
): Promise<void> {
	await context.addInitScript(() => {
		let isPressed = false;
		addEventListener('pointerdown', () => (isPressed = true), {
			capture: true,
		});

		const play = HTMLMediaElement.prototype.play;
		HTMLMediaElement.prototype.play = async function (): Promise<void> {
			if (!this.muted && !isPressed) {
				this.pause();
				throw new DOMException(
					'The user did not interact with the page.',
					'NotAllowedError',
				);
			}
			return play.call(this);
		};
	});
}

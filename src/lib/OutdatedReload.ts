import { forget, recall, remember } from '$lib/sessionMemory';

const COUNT_KEY = 'outdatedReloads';

/**
 * Milliseconds before each reload in a row. The last one is for all that follow: an app that waits longer and longer
 * would still be waiting long after the server is fine again.
 */
const PAUSES = [0, 2000, 5000, 10_000];
const LONGEST_PAUSE = PAUSES[PAUSES.length - 1];

/**
 * Reloads the page when the server says that its version is another one. During an update the pages can be newer than
 * the server for some seconds. Reloading does not help then, and without a pause it would go in circles.
 */
export default class OutdatedReload {
	private timeout?: ReturnType<typeof setTimeout>;

	public schedule(): void {
		// The socket keeps trying in the meantime, and is told the same again.
		this.timeout ??= setTimeout(() => location.reload(), this.nextPause());
	}

	/** The versions are the same. */
	public settle(): void {
		this.cancel();
		forget(COUNT_KEY);
	}

	public cancel(): void {
		clearTimeout(this.timeout);
		this.timeout = undefined;
	}

	private nextPause(): number {
		const stored = recall(COUNT_KEY);
		const count = typeof stored === 'number' ? stored : 0;
		remember(COUNT_KEY, count + 1);

		// A browser that stores nothing can't count, so every reload would look like the first.
		return recall(COUNT_KEY) === count + 1
			? (PAUSES[count] ?? LONGEST_PAUSE)
			: LONGEST_PAUSE;
	}
}

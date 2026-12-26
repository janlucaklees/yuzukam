// A device that connects to many others at once sends a few hundred messages in a burst.
const BURST = 500;
const PER_SECOND = 20;

/** Keeps a single connection from flooding the server, which anybody can connect to. */
export default class MessageLimiter {
	private left = BURST;
	private updatedAt = performance.now();

	/** Counts a message. Returns whether it is still within the limit. */
	public isWithinLimit(): boolean {
		const now = performance.now();
		this.left = Math.min(
			BURST,
			this.left + ((now - this.updatedAt) / 1000) * PER_SECOND,
		);
		this.updatedAt = now;
		this.left -= 1;

		return this.left >= 0;
	}
}

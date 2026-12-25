const FREE_ATTEMPTS = 5;
const SECONDS_PER_ATTEMPT = 60;

/**
 * Slows down guessing: some attempts are free, each one comes back after a minute. It counts for all
 * clients together, because behind a proxy they share one address, and what a proxy says about the
 * real one can be forged.
 */
export default class AttemptLimiter {
	private left = FREE_ATTEMPTS;
	private updatedAt = performance.now();

	public secondsUntilNext(): number {
		const now = performance.now();
		const regained = (now - this.updatedAt) / 1000 / SECONDS_PER_ATTEMPT;
		this.left = Math.min(FREE_ATTEMPTS, this.left + regained);
		this.updatedAt = now;

		return this.left >= 1 ? 0 : Math.ceil((1 - this.left) * SECONDS_PER_ATTEMPT);
	}

	public countFailure(): void {
		this.left -= 1;
	}
}

/**
 * An amount that is used up and comes back with time: full at first, and full again after the given
 * number of seconds without use.
 */
export default class Allowance {
	private left: number;
	private updatedAt = performance.now();

	constructor(
		private readonly size: number,
		private readonly secondsToRefill: number,
	) {
		this.left = size;
	}

	private refill(): void {
		const now = performance.now();
		const seconds = (now - this.updatedAt) / 1000;
		this.left = Math.min(
			this.size,
			this.left + (seconds / this.secondsToRefill) * this.size,
		);
		this.updatedAt = now;
	}

	/** Whether that much is left. */
	public has(amount: number): boolean {
		this.refill();

		return this.left >= amount;
	}

	/** Takes the amount if that much is left. Returns whether it was. */
	public take(amount: number): boolean {
		this.refill();
		if (this.left < amount) {
			return false;
		}

		this.left -= amount;
		return true;
	}

	/** Puts back an amount that was taken for nothing. */
	public giveBack(amount: number): void {
		this.left = Math.min(this.size, this.left + amount);
	}

	public isFull(): boolean {
		this.refill();

		return this.left >= this.size;
	}
}

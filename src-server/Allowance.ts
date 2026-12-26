/** Something that can be used up, and comes back over time. */
export default class Allowance {
	private left: number;
	private updatedAt = performance.now();

	constructor(
		private readonly size: number,
		private readonly perSecond: number,
	) {
		this.left = size;
	}

	private refill(): void {
		const now = performance.now();
		this.left = Math.min(
			this.size,
			this.left + ((now - this.updatedAt) / 1000) * this.perSecond,
		);
		this.updatedAt = now;
	}

	/** Uses some of it. Returns false, and takes nothing, when there is not enough left. */
	public take(amount = 1): boolean {
		this.refill();
		if (this.left < amount) {
			return false;
		}

		this.left -= amount;
		return true;
	}

	/** Whether it is as if it had never been used. */
	public isFull(): boolean {
		this.refill();

		return this.left === this.size;
	}
}

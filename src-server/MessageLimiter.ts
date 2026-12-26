import Allowance from './Allowance';

// A device that connects to many others at once sends a few messages to each: measured, about four per
// device, so fewer than a hundred in the largest room. Afterwards it asks for a sign of life every five
// seconds.
const BURST = 500;
const PER_SECOND = 20;

/**
 * Keeps a single connection from flooding the server, which anybody can connect to. A new connection
 * starts afresh; what an address may send in all is counted by AddressLimits.
 */
export default class MessageLimiter {
	private readonly allowance = new Allowance(BURST, BURST / PER_SECOND);

	/** Counts a message. Returns whether it is still within the limit. */
	public isWithinLimit(): boolean {
		return this.allowance.take(1);
	}
}

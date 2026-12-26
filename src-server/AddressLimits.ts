import Allowance from './Allowance';
import type { Settings } from './settings';

type Limits = Pick<
	Settings,
	| 'maxConnections'
	| 'maxConnectionsPerAddress'
	| 'maxNewConnectionsPerAddress'
	| 'maxTrafficPerAddress'
>;

type Visitor = {
	connections: number;
	newConnections: Allowance;
	traffic: Allowance;
};

// In seconds.
const NEW_CONNECTIONS_REFILL = 100;
const TRAFFIC_REFILL = 256;

/**
 * Every message counts as this many bytes more than it has, for everybody it goes to, so that many tiny
 * ones are not free.
 */
const MESSAGE_OVERHEAD = 256;

/**
 * How many addresses are remembered at most. Further ones are refused until others are forgotten, so
 * that the list itself cannot fill the memory: about 600 bytes for each, so 6 MB when full.
 */
const MAX_VISITORS = 10_000;

// In milliseconds. How often a full list is searched for addresses to forget, at most.
const FORGET_PAUSE = 1000;

/**
 * Keeps the server, which anybody can connect to, from being filled or used as a line for other
 * things: counts connections in all, and connections, new connections and passed-on bytes per address.
 *
 * What it knows about an address is only in memory, and forgotten once that address has no connection
 * and nothing counts against it any more, see `forget`. Nothing here may log an address or put one into
 * an error.
 */
export default class AddressLimits {
	private readonly visitors = new Map<string, Visitor>();
	private connections = 0;
	private forgotAt = 0;

	constructor(private readonly limits: Limits) {}

	/** Whether the address may open one more connection. Counts nothing, see `enter`. */
	public hasRoomFor(address: string): boolean {
		if (this.connections >= this.limits.maxConnections) {
			return false;
		}

		const visitor = this.visitors.get(address);
		if (visitor === undefined) {
			if (this.visitors.size >= MAX_VISITORS) {
				this.forgetWhenFull();
			}

			return this.visitors.size < MAX_VISITORS;
		}

		return (
			visitor.connections < this.limits.maxConnectionsPerAddress &&
			visitor.newConnections.has(1)
		);
	}

	/** Counts a connection that is about to be opened, right after `hasRoomFor` allowed it. */
	public enter(address: string): void {
		let visitor = this.visitors.get(address);
		if (visitor === undefined) {
			visitor = {
				connections: 0,
				newConnections: new Allowance(
					this.limits.maxNewConnectionsPerAddress,
					NEW_CONNECTIONS_REFILL,
				),
				traffic: new Allowance(
					this.limits.maxTrafficPerAddress,
					TRAFFIC_REFILL,
				),
			};
			this.visitors.set(address, visitor);
		}

		visitor.newConnections.take(1);
		visitor.connections += 1;
		this.connections += 1;
	}

	/** Takes back an `enter` whose connection did not come about, as if it had never been asked for. */
	public cancel(address: string): void {
		this.visitors.get(address)?.newConnections.giveBack(1);
		this.leave(address);
	}

	/** Counts a connection as closed. Once for every `enter` that was not cancelled. */
	public leave(address: string): void {
		const visitor = this.visitors.get(address);
		if (visitor !== undefined) {
			visitor.connections -= 1;
		}
		this.connections -= 1;
	}

	/**
	 * Counts a message of this many bytes that the address has the server send to that many devices.
	 * Returns whether it still may.
	 */
	public allowTraffic(address: string, bytes: number, copies: number): boolean {
		return (
			this.visitors
				.get(address)
				?.traffic.take((bytes + MESSAGE_OVERHEAD) * copies) ?? false
		);
	}

	private forgetWhenFull(): void {
		const now = performance.now();
		if (now - this.forgotAt >= FORGET_PAUSE) {
			this.forgotAt = now;
			this.forget();
		}
	}

	/** Forgets every address that is not connected and against which nothing counts any more. */
	public forget(): void {
		for (const [address, visitor] of this.visitors) {
			if (
				visitor.connections === 0 &&
				visitor.newConnections.isFull() &&
				visitor.traffic.isFull()
			) {
				this.visitors.delete(address);
			}
		}
	}
}

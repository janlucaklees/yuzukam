import Allowance from './Allowance';

/** At the same time. Two families of the largest size can share an address. */
const MAX_CONNECTIONS = 40;

// New connections. All devices of a household connect at once after the server was gone.
const CONNECTIONS_BURST = 60;
const CONNECTIONS_PER_SECOND = 1;

// Bytes sent. Two devices need about 30 kB to connect to each other, so this is enough for a hundred such
// pairs at once.
const TRAFFIC_BURST = 4 * 1024 * 1024;
const TRAFFIC_PER_SECOND = 64 * 1024;
/**
 * In bytes. What a message counts at least, because even a tiny one is work for the server. The signs of life of
 * MAX_CONNECTIONS devices, one every five seconds each, take a sixteenth of what comes back.
 */
const MIN_MESSAGE = 512;

const CLEANUP_INTERVAL = 10_000;

type Usage = {
	connections: number;
	newConnections: Allowance;
	traffic: Allowance;
};

/**
 * What the devices behind one internet address may use of the server together. It outlasts their connections,
 * so connecting again brings nothing. An address is kept in memory only, and forgotten once it is not connected
 * and its allowances are full again, which takes little more than a minute.
 */
export default class AddressLimits {
	private readonly usages = new Map<string, Usage>();

	constructor() {
		setInterval(() => this.forgetUnused(), CLEANUP_INTERVAL);
	}

	private find(address: string): Usage {
		const usage = this.usages.get(address) ?? {
			connections: 0,
			newConnections: new Allowance(CONNECTIONS_BURST, CONNECTIONS_PER_SECOND),
			traffic: new Allowance(TRAFFIC_BURST, TRAFFIC_PER_SECOND),
		};
		this.usages.set(address, usage);

		return usage;
	}

	/** Counts an attempt to connect. Returns whether it is within the limits. */
	public allowsConnection(address: string): boolean {
		const { connections, newConnections } = this.find(address);

		return newConnections.take() && connections < MAX_CONNECTIONS;
	}

	public enter(address: string): void {
		this.find(address).connections += 1;
	}

	public leave(address: string): void {
		this.find(address).connections -= 1;
	}

	/** Counts a message that has arrived, whatever it says. Returns whether it is within the limit. */
	public allowsMessage(address: string, bytes: number): boolean {
		return this.find(address).traffic.take(Math.max(bytes, MIN_MESSAGE));
	}

	/** Counts what a message to several devices takes beyond the first one. Returns whether it is within the limit. */
	public allowsCopies(address: string, bytes: number): boolean {
		return this.find(address).traffic.take(bytes);
	}

	private forgetUnused(): void {
		for (const [address, usage] of this.usages) {
			if (
				usage.connections === 0 &&
				usage.newConnections.isFull() &&
				usage.traffic.isFull()
			) {
				this.usages.delete(address);
			}
		}
	}
}

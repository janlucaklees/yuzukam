import { get, type OutgoingHttpHeaders } from 'node:http';
import type { Socket } from 'node:net';
import { networkInterfaces } from 'node:os';

import { expect, test as base } from '@playwright/test';

import { FAMILY, type Family, type Sealed } from './family';

export const APP_VERSION = process.env.APP_VERSION!;
const HOST = 'localhost:3000';
/** The second server, whose limits are small, see docker-compose.yml. */
export const LIMITED_HOST = 'localhost:3001';

/** Both servers take the word of this machine for the address of a device, as that of a proxy. */
const FORWARDED_FOR = 'X-Forwarded-For';

type Identity = {
	version?: string;
	uuid?: string;
	family?: Family;
	/** The server to connect to, if not the usual one. */
	host?: string;
	/** The internet address the server is to count the client under, if not that of this machine. */
	address?: string;
};

/**
 * The address of this machine in its network. A connection to it does not come from the address the
 * servers trust.
 */
export function ownAddress(): string {
	const address = Object.values(networkInterfaces())
		.flat()
		.find((entry) => entry?.family === 'IPv4' && !entry.internal)?.address;
	if (address === undefined) {
		throw new Error('This machine has no address in a network.');
	}

	return address;
}

type Message = {
	sender?: string;
	recipient?: string;
	subject?: string;
	payload?: Record<string, unknown>;
	error?: string;
};

/** A client that speaks the server's WebSocket interface without a browser. */
export class Client {
	readonly uuid: string;
	readonly received: Message[] = [];
	/** Settles with the close code once the connection has ended. */
	readonly closed: Promise<number>;

	private readonly socket: WebSocket;
	private readonly family: Family;
	// One after the other, so that the order stays the same.
	private work: Promise<unknown> = Promise.resolve();

	constructor({
		version = APP_VERSION,
		uuid = crypto.randomUUID(),
		family = FAMILY,
		host = HOST,
		address,
	}: Identity = {}) {
		this.uuid = uuid;
		this.family = family;
		const url = `ws://${host}/api/connect?version=${version}`;
		// Node takes headers here, which a browser does not, and the types describe a browser.
		const options = {
			protocols: ['yuzukam', `room.${family.roomId}`, `device.${uuid}`],
			headers: address === undefined ? {} : { [FORWARDED_FOR]: address },
		};
		this.socket = new WebSocket(url, options as unknown as string[]);
		this.socket.addEventListener('message', (event) => {
			this.work = this.work.then(async () => {
				this.received.push(await this.unseal(JSON.parse(event.data)));
			});
		});
		this.closed = new Promise((resolve) => {
			this.socket.addEventListener('close', (event) => resolve(event.code));
		});
	}

	private async unseal(message: Message): Promise<Message> {
		const { sender = '', recipient = '', subject = '', payload } = message;
		if (sender === 'server' || payload === undefined) {
			return message;
		}
		const envelope = { sender, recipient, subject };
		return {
			...message,
			payload: await this.family.open(envelope, payload as Sealed),
		};
	}

	send(
		recipient: string,
		subject: string,
		payload: Record<string, unknown>,
	): void {
		const envelope = { sender: this.uuid, recipient, subject };
		this.work = this.work.then(async () => {
			this.sendRaw(
				JSON.stringify({
					...envelope,
					payload: await this.family.seal(envelope, payload),
				}),
			);
		});
	}

	sendRaw(data: string | Uint8Array<ArrayBuffer>): void {
		this.socket.send(data);
	}

	/** Waits until a message with these fields has arrived. */
	async expectMessage(fields: Message): Promise<void> {
		await expect
			.poll(() => this.received, { timeout: 5_000 })
			.toContainEqual(expect.objectContaining(fields));
	}

	async close(): Promise<void> {
		this.socket.close();
		await this.closed;
	}
}

export const test = base.extend<{
	connect: (identity?: Identity) => Promise<Client>;
	/** Like `holdConnection`. What it opened is ended with the test. */
	hold: (options?: HoldOptions) => Promise<HeldConnection>;
}>({
	// eslint-disable-next-line no-empty-pattern
	hold: async ({}, use) => {
		const held: HeldConnection[] = [];

		await use(async (options) => {
			const connection = await holdConnection(options);
			held.push(connection);
			return connection;
		});

		held.forEach((connection) => connection.end());
		// The servers count a connection until they have noticed its end.
		await new Promise((resolve) => setTimeout(resolve, 200));
	},

	// eslint-disable-next-line no-empty-pattern
	connect: async ({}, use) => {
		const clients: Client[] = [];

		await use(async (identity = {}) => {
			const client = new Client(identity);
			clients.push(client);
			if ((identity.version ?? APP_VERSION) === APP_VERSION) {
				await client.expectMessage({ subject: 'connection-confirmed' });
			}
			return client;
		});

		await Promise.all(clients.map((client) => client.close()));
	},
});

export { expect };

/** A plain request that leaves the path exactly as written, `..` included. */
export function requestRaw(
	path: string,
): Promise<{ status: number; body: string }> {
	return new Promise((resolve, reject) => {
		get(`http://${HOST}`, { path }, (response) => {
			let body = '';
			response.setEncoding('utf8');
			response.on('data', (chunk) => (body += chunk));
			response.on('end', () => resolve({ status: response.statusCode!, body }));
		}).on('error', reject);
	});
}

/** A connection that was opened by hand. */
export type HeldConnection = {
	status: number;
	uuid: string;
	/** How many bytes it has taken from the server so far. */
	taken: () => number;
	/** Whether neither side has ended it, as far as this side has noticed. */
	isOpen: () => boolean;
	/** Has one that did not read start to. */
	read: () => void;
	/** Ends it. Does nothing for one that was refused. */
	end: () => void;
};

type HoldOptions = {
	host?: string;
	/** The internet address the server is to count the connection under. */
	address?: string;
	/** The family whose room it enters. Without one it gets a room of its own, where nobody writes to it. */
	family?: Family;
	/** Whether it takes what the server sends. One that does not is a device that takes none of its messages. */
	isReading?: boolean;
	/** Whether the request has the key every request for a WebSocket has. Without it, none comes about. */
	hasKey?: boolean;
};

/** A room nobody else is in. */
function ownRoom(): string {
	return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
		byte.toString(16).padStart(2, '0'),
	).join('');
}

/** Connects by hand and keeps the connection. Settles with the status of the answer. */
export function holdConnection({
	host = HOST,
	address,
	family,
	isReading = true,
	hasKey = true,
}: HoldOptions = {}): Promise<HeldConnection> {
	const uuid = crypto.randomUUID();
	const headers = {
		Connection: 'Upgrade',
		Upgrade: 'websocket',
		'Sec-WebSocket-Version': '13',
		'Sec-WebSocket-Protocol': `yuzukam, room.${family?.roomId ?? ownRoom()}, device.${uuid}`,
		...(hasKey && { 'Sec-WebSocket-Key': btoa('sixteen bytes ..') }),
		...(address !== undefined && { [FORWARDED_FOR]: address }),
	};
	const refused = {
		taken: () => 0,
		isOpen: () => false,
		read: () => {},
		end: () => {},
	};

	return new Promise((resolve, reject) => {
		get(
			`http://${host}`,
			{ path: `/api/connect?version=${APP_VERSION}`, headers },
			(response) => {
				response.resume();
				resolve({ status: response.statusCode!, uuid, ...refused });
			},
		)
			.on('upgrade', (response, socket: Socket, head: Buffer) => {
				let taken = 0;
				let isOpen = true;
				const connection: HeldConnection = {
					status: response.statusCode!,
					uuid,
					taken: () => taken,
					isOpen: () => isOpen,
					read: () => socket.resume(),
					end: () => socket.destroy(),
				};

				socket.pause();
				socket.on('error', () => {});
				socket.on('close', () => (isOpen = false));
				socket.on('data', (chunk: Buffer) => (taken += chunk.length));
				// Not until here: a listener for data would otherwise start the reading.
				socket.pause();

				taken += head.length;
				if (isReading) {
					connection.read();
				}
				resolve(connection);
			})
			.on('error', reject);
	});
}

/**
 * Asks to connect the way a browser does for a page of a device in a family. Settles with the
 * status of the answer.
 */
export function requestConnection(
	headers: OutgoingHttpHeaders,
	uuid: string = crypto.randomUUID(),
): Promise<number> {
	const path = `/api/connect?version=${APP_VERSION}`;
	const handshake = {
		Connection: 'Upgrade',
		Upgrade: 'websocket',
		'Sec-WebSocket-Version': '13',
		'Sec-WebSocket-Protocol': `yuzukam, room.${FAMILY.roomId}, device.${uuid}`,
		'Sec-WebSocket-Key': btoa('sixteen bytes ..'),
	};

	return new Promise((resolve, reject) => {
		get(
			`http://${HOST}`,
			{ path, headers: { ...handshake, ...headers } },
			(response) => {
				response.resume();
				resolve(response.statusCode!);
			},
		)
			.on('upgrade', (response, socket) => {
				socket.destroy();
				resolve(response.statusCode!);
			})
			.on('error', reject);
	});
}

import { get, type OutgoingHttpHeaders } from 'node:http';

import { expect, test as base } from '@playwright/test';

import { FAMILY, type Family, type Sealed } from './family';

export const APP_VERSION = process.env.APP_VERSION!;
const HOST = 'localhost:3000';

type Identity = {
	version?: string;
	uuid?: string;
	family?: Family;
};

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
	}: Identity = {}) {
		this.uuid = uuid;
		this.family = family;
		const url = `ws://${HOST}/api/connect?version=${version}`;
		this.socket = new WebSocket(url, [
			'yuzukam',
			`room.${family.roomId}`,
			`device.${uuid}`,
		]);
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
}>({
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

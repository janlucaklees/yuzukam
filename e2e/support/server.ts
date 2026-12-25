import { get, type OutgoingHttpHeaders } from 'node:http';

import { expect, test as base } from '@playwright/test';

export const APP_VERSION = process.env.APP_VERSION!;
const HOST = 'localhost:3000';

type Identity = { version?: string; uuid?: string };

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

	constructor({ version = APP_VERSION, uuid = crypto.randomUUID() }: Identity = {}) {
		this.uuid = uuid;
		this.socket = new WebSocket(`ws://${HOST}/api/connect?version=${version}&uuid=${this.uuid}`);
		this.socket.addEventListener('message', (event) => {
			this.received.push(JSON.parse(event.data));
		});
		this.closed = new Promise((resolve) => {
			this.socket.addEventListener('close', (event) => resolve(event.code));
		});
	}

	send(recipient: string, subject: string, payload: Record<string, unknown>): void {
		this.sendRaw(JSON.stringify({ sender: this.uuid, recipient, subject, payload }));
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

export const test = base.extend<{ connect: (identity?: Identity) => Promise<Client> }>({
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
	}
});

export { expect };

/** A plain request that leaves the path exactly as written, `..` included. */
export function requestRaw(path: string): Promise<{ status: number; body: string }> {
	return new Promise((resolve, reject) => {
		get(`http://${HOST}`, { path }, (response) => {
			let body = '';
			response.setEncoding('utf8');
			response.on('data', (chunk) => (body += chunk));
			response.on('end', () => resolve({ status: response.statusCode!, body }));
		}).on('error', reject);
	});
}

/** Asks to connect the way a browser does for a page. Settles with the status of the answer. */
export function requestConnection(headers: OutgoingHttpHeaders): Promise<number> {
	const path = `/api/connect?version=${APP_VERSION}&uuid=${crypto.randomUUID()}`;
	const handshake = {
		Connection: 'Upgrade',
		Upgrade: 'websocket',
		'Sec-WebSocket-Version': '13',
		'Sec-WebSocket-Key': btoa('sixteen bytes ..')
	};

	return new Promise((resolve, reject) => {
		get(`http://${HOST}`, { path, headers: { ...handshake, ...headers } }, (response) => {
			response.resume();
			resolve(response.statusCode!);
		})
			.on('upgrade', (response, socket) => {
				socket.destroy();
				resolve(response.statusCode!);
			})
			.on('error', reject);
	});
}

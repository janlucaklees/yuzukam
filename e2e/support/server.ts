import { get } from 'node:http';

import { expect, test as base } from '@playwright/test';

export const APP_VERSION = process.env.APP_VERSION!;
const HOST = 'localhost:3000';

type Message = {
	sender?: string;
	recipient?: string;
	subject?: string;
	payload?: Record<string, unknown>;
	error?: string;
};

/** A client that speaks the server's WebSocket interface without a browser. */
export class Client {
	readonly uuid = crypto.randomUUID();
	readonly received: Message[] = [];
	/** Settles with the close code once the connection has ended. */
	readonly closed: Promise<number>;

	private readonly socket: WebSocket;

	constructor(version: string) {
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

	sendRaw(text: string): void {
		this.socket.send(text);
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

export const test = base.extend<{ connect: (version?: string) => Promise<Client> }>({
	// eslint-disable-next-line no-empty-pattern
	connect: async ({}, use) => {
		const clients: Client[] = [];

		await use(async (version = APP_VERSION) => {
			const client = new Client(version);
			clients.push(client);
			if (version === APP_VERSION) {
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

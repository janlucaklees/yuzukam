import { get, type IncomingMessage, type OutgoingHttpHeaders } from 'node:http';

import { expect, test as base } from '@playwright/test';

import { ACCESS_COOKIE } from './access';

export const APP_VERSION = process.env.APP_VERSION!;
const HOST = 'localhost:3000';

type Identity = {
	version?: string;
	uuid?: string;
	/** The server to connect to, and the cookie to show there. */
	host?: string;
	cookie?: string;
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

	constructor({
		version = APP_VERSION,
		uuid = crypto.randomUUID(),
		host = HOST,
		cookie = ACCESS_COOKIE
	}: Identity = {}) {
		this.uuid = uuid;
		const url = `ws://${host}/api/connect?version=${version}&uuid=${this.uuid}`;
		// Node takes headers here, unlike a browser.
		this.socket = new WebSocket(url, { headers: { Cookie: cookie } } as unknown as string[]);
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

type ConnectionAnswer = { status: number; setCookie?: string };

function toAnswer({ statusCode, headers }: IncomingMessage): ConnectionAnswer {
	return { status: statusCode!, setCookie: headers['set-cookie']?.[0] };
}

/**
 * Asks to connect the way a browser does for a page of a device that is signed in. Settles with the
 * status of the answer and the cookie that comes with it.
 */
export function requestConnection(
	headers: OutgoingHttpHeaders,
	{ host = HOST, uuid = crypto.randomUUID() }: Identity = {}
): Promise<ConnectionAnswer> {
	const path = `/api/connect?version=${APP_VERSION}&uuid=${uuid}`;
	const handshake = {
		Connection: 'Upgrade',
		Upgrade: 'websocket',
		'Sec-WebSocket-Version': '13',
		Cookie: ACCESS_COOKIE,
		'Sec-WebSocket-Key': btoa('sixteen bytes ..')
	};

	return new Promise((resolve, reject) => {
		get(`http://${host}`, { path, headers: { ...handshake, ...headers } }, (response) => {
			response.resume();
			resolve(toAnswer(response));
		})
			.on('upgrade', (response, socket) => {
				socket.destroy();
				resolve(toAnswer(response));
			})
			.on('error', reject);
	});
}

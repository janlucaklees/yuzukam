import pkg from '../package.json';

import { type ServerWebSocket } from 'bun';

import CloseCodes from '../src/types/CloseCodes';
import { PING, PONG } from '../src/types/signsOfLife';
import {
	parseDeviceKey,
	parseIsOnlyIfFree,
	parseRoomId,
	PROTOCOL,
	toDeviceId,
} from '../src/types/roomProtocol';

import AddressLimits from './AddressLimits';
import Allowance from './Allowance';
import ClientAddresses from './ClientAddresses';
import Rooms from './Rooms';
import createSecurityHeaders from './securityHeaders';
import isOwnPage from './isOwnPage';
import parseMessage, { MAX_MESSAGE_SIZE } from './parseMessage';

const PORT = 3000;
const PUBLIC_DIRECTORY = './public';
/** Pages besides the app itself, which have an address without the ending of their file. */
const PAGES = ['/privacy', '/imprint'];
const SECURITY_HEADERS = createSecurityHeaders(PUBLIC_DIRECTORY);

// In bytes. Nothing the app requests has a body.
const MAX_REQUEST_SIZE = 1024;

/**
 * In bytes. What waits for a client that does not read is kept in memory. Far more than one gets while all
 * devices of a family connect; above it, the connection is ended.
 */
const MAX_WAITING = 256 * 1024;

// Messages of a single connection. A device that connects to many others at once sends a few hundred.
const MESSAGES_BURST = 500;
const MESSAGES_PER_SECOND = 20;

/** Of all clients together. Each can take up MAX_WAITING of the memory. */
const MAX_CONNECTIONS = Number(process.env.MAX_CONNECTIONS || 1000);
if (!Number.isInteger(MAX_CONNECTIONS) || MAX_CONNECTIONS < 1) {
	throw new Error('MAX_CONNECTIONS: this is no number of connections.');
}

type ClientData = {
	version: string;
	uuid: string;
	roomId: string;
	/** What the limits for each internet address count by. */
	address: string;
	messages: Allowance;
	/** Whether the others may still know this client from a connection that this one replaced. */
	isReplacement: boolean;
};

const rooms = new Rooms<ServerWebSocket<ClientData>>();
const clientAddresses = new ClientAddresses(process.env.TRUSTED_PROXIES ?? '');
const addressLimits = new AddressLimits();
let connectionCount = 0;

/** The channel for messages to everybody in a room. */
function toTopic({ roomId }: ClientData): string {
	return `room:${roomId}`;
}

function respond(
	body: string | Bun.BunFile | null,
	status = 200,
	headers: Record<string, string> = {},
): Response {
	return new Response(body, {
		status,
		headers: { ...SECURITY_HEADERS, ...headers },
	});
}

// The last line of defence: an error while handling a message would otherwise end the whole server, and
// with it the connection of every device.
process.on('uncaughtException', (error) => console.error(error));

function refuseMessages(ws: ServerWebSocket<ClientData>): void {
	ws.close(
		CloseCodes.TOO_MANY_MESSAGES,
		'Connection closed: Too many messages.',
	);
}

/**
 * Counts what a client has sent, for its address and its connection, and ends the connection when it was too much.
 * Returns whether to go on with it.
 */
function acceptMessage(
	ws: ServerWebSocket<ClientData>,
	message: string | Buffer,
): boolean {
	// First of all, so that nothing a client sends is free.
	const isWithinLimit = addressLimits.allowsMessage(
		ws.data.address,
		Buffer.byteLength(message),
	);

	// One that was refused or replaced has nothing more to say.
	if (rooms.find(ws.data.roomId, ws.data.uuid) !== ws) {
		return false;
	}

	if (!isWithinLimit || !ws.data.messages.take()) {
		refuseMessages(ws);
		return false;
	}

	return true;
}

function announceDisconnect(ws: ServerWebSocket<ClientData>): void {
	ws.publish(
		toTopic(ws.data),
		JSON.stringify({
			sender: 'server',
			recipient: 'all',
			subject: 'client-disconnected',
			payload: {
				uuid: ws.data.uuid,
			},
		}),
	);
}

Bun.serve<ClientData>({
	port: PORT,
	hostname: '0.0.0.0',
	maxRequestBodySize: MAX_REQUEST_SIZE,
	fetch(req, server) {
		const url = new URL(req.url);

		// Lets the app tell a server that is gone from one that only refuses a connection.
		if (url.pathname === '/api/status') {
			return respond(null, 204, { 'Cache-Control': 'no-store' });
		}

		if (url.pathname === '/api/connect') {
			const address = clientAddresses.find(
				req,
				server.requestIP(req)?.address ?? '',
			);
			if (!addressLimits.allowsConnection(address)) {
				return respond('Too many connections.', 429);
			}

			if (connectionCount >= MAX_CONNECTIONS) {
				return respond('The server is full.', 503);
			}

			const version = url.searchParams.get('version');

			if (version === null) {
				return respond('No version given.', 400);
			}

			if (!isOwnPage(req)) {
				return respond('Foreign page.', 403);
			}

			const protocols = req.headers.get('sec-websocket-protocol');
			const deviceKey = parseDeviceKey(protocols);
			const uuid =
				deviceKey === null
					? null
					: toDeviceId(
							new Bun.CryptoHasher('sha256').update(deviceKey).digest(),
						);
			const roomId = parseRoomId(protocols);

			// An outdated app may not name room and device this way. It is let through as far as being told
			// to renew itself, see below, and learns nothing else.
			if (version === pkg.version) {
				if (uuid === null) {
					return respond('No device given.', 400);
				}

				if (roomId === null) {
					return respond('No room given.', 400);
				}

				if (!rooms.hasSpaceFor(roomId, uuid)) {
					return respond('Too many devices.', 429);
				}

				if (
					parseIsOnlyIfFree(protocols) &&
					rooms.find(roomId, uuid) !== undefined
				) {
					return respond('Already connected.', 409);
				}
			}

			const wasUpgradeSuccessful = server.upgrade(req, {
				// A browser drops the connection unless one of the protocols it named is confirmed.
				headers:
					protocols === null
						? undefined
						: { 'Sec-WebSocket-Protocol': PROTOCOL },
				data: {
					uuid: uuid ?? '',
					version,
					roomId: roomId ?? '',
					address,
					messages: new Allowance(MESSAGES_BURST, MESSAGES_PER_SECOND),
					isReplacement: false,
				},
			});

			if (!wasUpgradeSuccessful) {
				return respond('Expected a WebSocket connection.', 426, {
					Upgrade: 'websocket',
				});
			}

			return undefined;
		}

		if (url.pathname === '/' || url.pathname === '') {
			return respond(Bun.file(`${PUBLIC_DIRECTORY}/index.html`));
		}

		if (PAGES.includes(url.pathname)) {
			return respond(Bun.file(`${PUBLIC_DIRECTORY}${url.pathname}.html`));
		}

		return respond(Bun.file(`${PUBLIC_DIRECTORY}/${url.pathname}`));
	},
	error() {
		return respond('Not found', 404);
	},
	websocket: {
		// The connection of a client that sends more is closed.
		maxPayloadLength: MAX_MESSAGE_SIZE,
		backpressureLimit: MAX_WAITING,
		closeOnBackpressureLimit: true,
		open(ws) {
			const { uuid, roomId, address } = ws.data;

			// Comes first: closing the connection below already counts it out again.
			connectionCount += 1;
			addressLimits.enter(address);

			// Exclude the client, in case of a version mismatch.
			if (ws.data.version !== pkg.version) {
				ws.close(
					CloseCodes.VERSION_MISMATCH,
					'Connection closed: Version mismatch.',
				);
				return;
			}

			// Let the client into its room. Close any open connection for the same client; by then
			// it is no longer the registered one.
			const previousConnection = rooms.find(roomId, uuid);
			rooms.enter(roomId, uuid, ws);
			ws.data.isReplacement = previousConnection !== undefined;
			previousConnection?.close(
				CloseCodes.MULTIPLE_CONNECTIONS,
				'Connection closed: New client connection established.',
			);

			// Subscribe the client to the broadcasted messages of its room.
			ws.subscribe(toTopic(ws.data));

			// Notify other clients.
			ws.publish(
				toTopic(ws.data),
				JSON.stringify({
					sender: 'server',
					recipient: 'all',
					subject: 'client-connected',
					payload: {
						uuid,
					},
				}),
			);

			// Notify the client about successful connection.
			ws.send(
				JSON.stringify({
					sender: 'server',
					recipient: uuid,
					subject: 'connection-confirmed',
					payload: {},
				}),
			);
		},
		message(ws, rawMessage) {
			if (!acceptMessage(ws, rawMessage)) {
				return;
			}

			// A sign of life, see SignalingSocket.
			if (rawMessage === PING) {
				ws.send(PONG);
				return;
			}

			let json: unknown;
			try {
				json = JSON.parse(rawMessage.toString());
			} catch {
				// Malformed payload
				ws.send(JSON.stringify({ error: 'Invalid JSON.' }));
				return;
			}

			const message = parseMessage(json);
			if (message === null) {
				ws.send(JSON.stringify({ error: 'Invalid message.' }));
				return;
			}

			const checkedMessage = JSON.stringify({
				sender: ws.data.uuid,
				...message,
			});

			// A message to all is passed on once for each of them. The first time is counted already.
			const copies =
				message.recipient === 'all' ? rooms.countOthers(ws.data.roomId) : 1;
			const bytes = Buffer.byteLength(checkedMessage) * Math.max(copies - 1, 0);
			if (!addressLimits.allowsCopies(ws.data.address, bytes)) {
				refuseMessages(ws);
				return;
			}

			// Broadcast, if special 'all' recipient was used.
			if (message.recipient === 'all') {
				// Only a freshly opened page introduces itself to all. If it replaced another one, the video
				// connections of that one are of no use to it, so have the others drop them first. A page
				// that merely reconnected keeps them.
				if (message.subject === 'introduction' && ws.data.isReplacement) {
					ws.data.isReplacement = false;
					announceDisconnect(ws);
				}

				ws.publish(toTopic(ws.data), checkedMessage);
				return;
			}

			// Return error when recipient was not found.
			const recipient = rooms.find(ws.data.roomId, message.recipient);
			if (!recipient) {
				ws.send(
					JSON.stringify({
						error: 'Invalid Recipient.',
					}),
				);
				return;
			}

			recipient.send(checkedMessage);
		},
		// Pings of the protocol itself, which Bun answers. The app sends none, but others can.
		ping(ws, data) {
			acceptMessage(ws, data);
		},
		// Mostly the answer of a browser when Bun asks a quiet connection whether it is still there.
		pong(ws, data) {
			acceptMessage(ws, data);
		},
		close(ws) {
			connectionCount -= 1;
			addressLimits.leave(ws.data.address);

			// Only the registered connection stands for the client. One that was replaced by a newer
			// connection or refused because of its version leaves without a word.
			if (rooms.find(ws.data.roomId, ws.data.uuid) !== ws) {
				return;
			}

			rooms.leave(ws.data.roomId, ws.data.uuid);
			ws.unsubscribe(toTopic(ws.data));

			// Notify other clients.
			announceDisconnect(ws);
		},
	},
});

console.log(`Server running on http://localhost:${PORT}`);

import pkg from '../package.json';

import { type ServerWebSocket } from 'bun';
import { validate as isValidUuid } from 'uuid';

import CloseCodes from '../src/types/CloseCodes';
import { PING, PONG } from '../src/types/signsOfLife';
import {
	parseDeviceId,
	parseRoomId,
	PROTOCOL,
} from '../src/types/roomProtocol';

import { findCountedName, isAddressWithin, OWN_NETWORKS } from './address';
import AddressLimits from './AddressLimits';
import MessageLimiter from './MessageLimiter';
import Rooms from './Rooms';
import createSecurityHeaders from './securityHeaders';
import isOwnPage from './isOwnPage';
import parseMessage, { MAX_MESSAGE_SIZE } from './parseMessage';
import readSettings from './settings';

const settings = readSettings(process.env);
const PUBLIC_DIRECTORY = './public';
/** Pages besides the app itself, which have an address without the ending of their file. */
const PAGES = ['/privacy', '/imprint'];
const SECURITY_HEADERS = createSecurityHeaders(PUBLIC_DIRECTORY);

// In bytes. Nothing the app requests has a body.
const MAX_REQUEST_SIZE = 1024;

/**
 * How many bytes may wait for a device that does not take its messages, before its connection is closed.
 * The most that honestly comes at once is what 19 other devices send to one that joins them: about
 * 210 kB, so a slow device has more than twice that. How much memory a connection with this much waiting
 * occupies is in docs/superpowers/specs/2026-12-26-server-limits-design.md.
 */
const MAX_WAITING_SIZE = 512 * 1024;

// In milliseconds.
const FORGET_INTERVAL = 30_000;

// In seconds.
const IDLE_TIMEOUT = 120;

/** How many senders within a network of one's own the warning about the proxy names, at most. */
const MAX_NAMED_SENDERS = 8;

type ClientData = {
	version: string;
	uuid: string;
	roomId: string;
	/** The name under which the limits count its address. */
	address: string;
	limiter: MessageLimiter;
	/** When the device was last heard, as `performance.now()` says. */
	heardAt: number;
	/** Whether the others may still know this client from a connection that this one replaced. */
	isReplacement: boolean;
};

const rooms = new Rooms<ServerWebSocket<ClientData>>();
const addressLimits = new AddressLimits(settings);
setInterval(() => addressLimits.forget(), FORGET_INTERVAL);

type Client = ServerWebSocket<ClientData>;

const namedSenders = new Set<string>();
let hasWarnedAboutVisitor = false;

/**
 * Tells the operator that a request named a forwarded address but came from somewhere the server was not
 * told to believe. Either the server runs behind a proxy that TRUSTED_PROXIES does not name, and then all
 * devices count as one address and share its limits. Or somebody tries to pass for another address, which
 * this keeps from working.
 *
 * It never names a visitor. The sender of the request is named only when its address exists within a
 * network of one's own and not on the internet: that is the proxy or the forwarding of a port in front of
 * the server, or a device of that network that reaches the server without the proxy. Each such sender is
 * named once, and all others together once, so that one cannot keep the other from being told.
 */
function warnAboutProxy(peer: string | undefined): void {
	const isNamed = peer !== undefined && isAddressWithin(peer, OWN_NETWORKS);
	if (isNamed) {
		if (namedSenders.has(peer) || namedSenders.size >= MAX_NAMED_SENDERS) {
			return;
		}
		namedSenders.add(peer);
	} else {
		if (hasWarnedAboutVisitor) {
			return;
		}
		hasWarnedAboutVisitor = true;
	}

	const sender = isNamed
		? `${peer}, an address within a network of your own`
		: 'an address on the internet, which is not named here';
	console.warn(
		`A request names a forwarded address, but came from ${sender}, which TRUSTED_PROXIES does not list. ` +
			'The forwarded address was ignored. If that sender is your reverse proxy, set TRUSTED_PROXIES to ' +
			'its address: until then all devices count as one address and share its limits. See the README.',
	);
}

/**
 * Sends a message to a device. The connection of one that does not take its messages is ended, so that
 * the server never keeps more for it than MAX_WAITING_SIZE and one message.
 */
function deliver(ws: Client, text: string): void {
	if (ws.readyState !== WebSocket.OPEN) {
		return;
	}

	// Bun counts the silence anew with everything that is sent, so a device that is gone would stay for
	// as long as others write to it.
	if (performance.now() - ws.data.heardAt > IDLE_TIMEOUT * 1000) {
		ws.terminate();
		return;
	}

	ws.send(text);
	if (ws.getBufferedAmount() > MAX_WAITING_SIZE) {
		ws.terminate();
	}
}

/** Sends a message to everybody else in the room of the device. */
function deliverToOthers(ws: Client, text: string): void {
	for (const other of rooms.others(ws.data.roomId, ws.data.uuid)) {
		deliver(other, text);
	}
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

function announceDisconnect(ws: Client): void {
	deliverToOthers(
		ws,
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
	port: settings.port,
	hostname: '0.0.0.0',
	maxRequestBodySize: MAX_REQUEST_SIZE,
	fetch(req, server) {
		const url = new URL(req.url);

		// Lets the app tell a server that is gone from one that only refuses a connection.
		if (url.pathname === '/api/status') {
			return respond(null, 204, { 'Cache-Control': 'no-store' });
		}

		if (url.pathname === '/api/connect') {
			const version = url.searchParams.get('version');

			if (version === null) {
				return respond('No version given.', 400);
			}

			if (!isOwnPage(req)) {
				return respond('Foreign page.', 403);
			}

			const protocols = req.headers.get('sec-websocket-protocol');
			const uuid = parseDeviceId(protocols);
			const roomId = parseRoomId(protocols);

			// An outdated app may not name room and device this way. It is let through as far as being told
			// to renew itself, see below, and learns nothing else.
			if (version === pkg.version) {
				if (uuid === null) {
					return respond('No uuid given.', 400);
				}

				if (!isValidUuid(uuid)) {
					return respond('Invalid uuid.', 400);
				}

				if (roomId === null) {
					return respond('No room given.', 400);
				}
			}

			// The plain request of a page or a tool, which cannot become a connection. Answered before
			// its address is looked at.
			if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
				return respond('Expected a WebSocket connection.', 426, {
					Upgrade: 'websocket',
				});
			}

			const peer = server.requestIP(req)?.address;
			const forwardedFor = req.headers.get('x-forwarded-for');
			if (
				forwardedFor !== null &&
				!isAddressWithin(peer, settings.trustedProxies)
			) {
				warnAboutProxy(peer);
			}

			// Without an address to go by, which does not happen over the internet, all count as one.
			const address =
				findCountedName(peer, forwardedFor, settings.trustedProxies) ??
				'unknown';
			if (!addressLimits.hasRoomFor(address)) {
				return respond('Too many connections.', 429);
			}

			// Counted before it comes about: Bun may open the connection, and the server end it again, before
			// `upgrade` returns.
			addressLimits.enter(address);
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
					limiter: new MessageLimiter(),
					heardAt: performance.now(),
					isReplacement: false,
				},
			});

			if (!wasUpgradeSuccessful) {
				// A request that did not become a connection costs its address nothing.
				addressLimits.cancel(address);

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
		// In seconds, and what Bun does by itself, said here so that it stays: a connection over which
		// nothing has gone for this long is ended, unless its browser still answers Bun's own pings. The app gives a sign of life every 5 seconds, so this
		// is 24 of them missed. See `deliver` for a silent device that others write to.
		idleTimeout: IDLE_TIMEOUT,
		// Only a second line: `deliver` ends the connection of a device that does not take its messages
		// before this much waits for it. Beyond it, Bun drops what is sent.
		backpressureLimit: MAX_WAITING_SIZE + 2 * MAX_MESSAGE_SIZE,
		open(ws) {
			const { uuid, roomId } = ws.data;

			// Exclude the client, in case of a version mismatch.
			if (ws.data.version !== pkg.version) {
				ws.close(
					CloseCodes.VERSION_MISMATCH,
					'Connection closed: Version mismatch.',
				);
				return;
			}

			// Told with a code and not by refusing the connection, which a page cannot tell from a server
			// that is full. The app says that this does not pass by itself.
			if (!rooms.hasSpaceFor(roomId, uuid)) {
				ws.close(
					CloseCodes.TOO_MANY_DEVICES,
					'Connection closed: Too many devices.',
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

			// Notify other clients.
			deliverToOthers(
				ws,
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
			deliver(
				ws,
				JSON.stringify({
					sender: 'server',
					recipient: uuid,
					subject: 'connection-confirmed',
					payload: {},
				}),
			);
		},
		message(ws, rawMessage) {
			ws.data.heardAt = performance.now();

			// One that was refused or replaced has nothing more to say.
			if (rooms.find(ws.data.roomId, ws.data.uuid) !== ws) {
				return;
			}

			const tooMuch = (): void => {
				ws.close(
					CloseCodes.TOO_MANY_MESSAGES,
					'Connection closed: Too many messages.',
				);
			};
			if (!ws.data.limiter.isWithinLimit()) {
				tooMuch();
				return;
			}

			// What an address may have the server send is counted as it leaves: a message that is passed on
			// with the bytes it then has, once for everybody it goes to. An answer of the server counts as
			// the message it answers; the 256 bytes added to every message cover the rare larger answer.
			const size =
				typeof rawMessage === 'string'
					? Buffer.byteLength(rawMessage)
					: rawMessage.byteLength;
			const mayHaveSent = (copies = 1, bytes = size): boolean => {
				if (addressLimits.allowTraffic(ws.data.address, bytes, copies)) {
					return true;
				}

				tooMuch();
				return false;
			};

			// A sign of life, see SignalingSocket.
			if (rawMessage === PING) {
				if (mayHaveSent()) {
					deliver(ws, PONG);
				}
				return;
			}

			let json: unknown;
			try {
				json = JSON.parse(rawMessage.toString());
			} catch {
				// Malformed payload
				if (mayHaveSent()) {
					deliver(ws, JSON.stringify({ error: 'Invalid JSON.' }));
				}
				return;
			}

			const message = parseMessage(json);
			if (message === null) {
				if (mayHaveSent()) {
					deliver(ws, JSON.stringify({ error: 'Invalid message.' }));
				}
				return;
			}

			const checkedMessage = JSON.stringify({
				sender: ws.data.uuid,
				...message,
			});
			const checkedSize = Buffer.byteLength(checkedMessage);

			// Broadcast, if special 'all' recipient was used.
			if (message.recipient === 'all') {
				const others = rooms.others(ws.data.roomId, ws.data.uuid).length;
				if (!mayHaveSent(Math.max(1, others), checkedSize)) {
					return;
				}

				// Only a freshly opened page introduces itself to all. If it replaced another one, the video
				// connections of that one are of no use to it, so have the others drop them first. A page
				// that merely reconnected keeps them.
				if (message.subject === 'introduction' && ws.data.isReplacement) {
					ws.data.isReplacement = false;
					announceDisconnect(ws);
				}

				deliverToOthers(ws, checkedMessage);
				return;
			}

			if (!mayHaveSent(1, checkedSize)) {
				return;
			}

			// Return error when recipient was not found.
			const recipient = rooms.find(ws.data.roomId, message.recipient);
			if (!recipient) {
				deliver(
					ws,
					JSON.stringify({
						error: 'Invalid Recipient.',
					}),
				);
				return;
			}

			deliver(recipient, checkedMessage);
		},
		close(ws) {
			// Before anything else: this holds for every connection, also one that never got into a room.
			addressLimits.leave(ws.data.address);

			// Only the registered connection stands for the client. One that was replaced by a newer
			// connection or refused because of its version leaves without a word.
			if (rooms.find(ws.data.roomId, ws.data.uuid) !== ws) {
				return;
			}

			rooms.leave(ws.data.roomId, ws.data.uuid);

			// Notify other clients.
			announceDisconnect(ws);
		},
	},
});

console.log(`Server running on http://localhost:${settings.port}`);

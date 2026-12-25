import pkg from '../package.json';

import { type ServerWebSocket } from 'bun';
import { validate as isValidUuid } from 'uuid';

import type { AccessDenial } from '../src/types/Access';
import CloseCodes from '../src/types/CloseCodes';

import AccessControl, { isLongEnough, MIN_PIN_LENGTH, MIN_SECRET_LENGTH } from './AccessControl';
import createSecurityHeaders from './securityHeaders';
import isOwnPage from './isOwnPage';
import parseMessage, { MAX_MESSAGE_SIZE } from './parseMessage';

const PORT = 3000;
const PUBLIC_DIRECTORY = './public';
const SECURITY_HEADERS = createSecurityHeaders(PUBLIC_DIRECTORY);

// In bytes. Only the PIN is ever sent as the body of a request.
const MAX_REQUEST_SIZE = 4096;

const { YUZUKAM_PIN = '', YUZUKAM_SECRET = '' } = process.env;

// Whoever hosts Yuzukam notices that it does not run, and finds the reason in the log.
if (!isLongEnough(YUZUKAM_PIN)) {
	console.error(
		`Yuzukam can't start: YUZUKAM_PIN is missing or shorter than ${MIN_PIN_LENGTH} characters. Set it, always in quotes, for example YUZUKAM_PIN='your own PIN', and start Yuzukam again.`
	);
	process.exit(1);
}

const accessControl = new AccessControl(YUZUKAM_PIN, YUZUKAM_SECRET);

type ClientData = {
	version: string;
	uuid: string;
	/** Whether the others may still know this client from a connection that this one replaced. */
	isReplacement: boolean;
};

const clients = new Map<string, ServerWebSocket<ClientData>>();

function respond(
	body: string | Bun.BunFile | null,
	status = 200,
	headers: Record<string, string> = {}
): Response {
	return new Response(body, { status, headers: { ...SECURITY_HEADERS, ...headers } });
}

function refuse(denial: AccessDenial): Response {
	const isBlocked = denial.reason === 'too-many-attempts';

	return respond(JSON.stringify(denial), isBlocked ? 429 : 401, {
		'Content-Type': 'application/json',
		'Cache-Control': 'no-store',
		...(isBlocked && { 'Retry-After': String(denial.waitSeconds) })
	});
}

/** Tells a device whether it may come in, and lets it in with the right PIN. */
async function handleAccess(req: Request): Promise<Response> {
	if (!isOwnPage(req)) {
		return respond('Foreign page.', 403);
	}

	if (req.method === 'POST') {
		const denial = accessControl.checkPin(await req.text());
		return denial ? refuse(denial) : respond(null, 204, accessControl.createCookieHeader(req));
	}

	const denial = accessControl.check(req);
	return denial ? refuse(denial) : respond(null, 204, { 'Cache-Control': 'no-store' });
}

// The last line of defence: an error while handling a message would otherwise end the whole server, and
// with it the connection of every device.
process.on('uncaughtException', (error) => console.error(error));

function announceDisconnect(ws: ServerWebSocket<ClientData>): void {
	ws.publish(
		'general',
		JSON.stringify({
			sender: 'server',
			recipient: 'all',
			subject: 'client-disconnected',
			payload: {
				uuid: ws.data.uuid
			}
		})
	);
}

Bun.serve<ClientData>({
	port: PORT,
	hostname: '0.0.0.0',
	maxRequestBodySize: MAX_REQUEST_SIZE,
	fetch(req, server) {
		const url = new URL(req.url);
		const clientIP = server.requestIP(req)?.address ?? 'unknown';
		const timestamp = new Date().toISOString().replace('T', ' ').split('.')[0];

		console.log(`[${timestamp}] ${clientIP} accessed ${url.pathname}`);

		if (url.pathname === '/api/access') {
			return handleAccess(req);
		}

		if (url.pathname === '/api/connect') {
			const version = url.searchParams.get('version');
			const uuid = url.searchParams.get('uuid');

			if (version === null) {
				return respond('No version given.', 400);
			}

			if (uuid === null) {
				return respond('No uuid given.', 400);
			}

			if (!isValidUuid(uuid)) {
				return respond('Invalid uuid.', 400);
			}

			if (!isOwnPage(req)) {
				return respond('Foreign page.', 403);
			}

			// An outdated app doesn't know about the PIN. It is let through as far as being told to renew
			// itself, see below, and learns nothing else.
			const denial = version === pkg.version ? accessControl.check(req) : null;
			if (denial) {
				return refuse(denial);
			}

			const wasUpgradeSuccessful = server.upgrade(req, {
				headers: version === pkg.version ? accessControl.createCookieHeader(req) : undefined,
				data: {
					uuid,
					version,
					isReplacement: false
				}
			});

			if (!wasUpgradeSuccessful) {
				return respond('Expected a WebSocket connection.', 426, { Upgrade: 'websocket' });
			}

			return undefined;
		}

		if (url.pathname === '/' || url.pathname === '') {
			return respond(Bun.file(`${PUBLIC_DIRECTORY}/index.html`));
		}

		return respond(Bun.file(`${PUBLIC_DIRECTORY}/${url.pathname}`));
	},
	error() {
		return respond('Not found', 404);
	},
	websocket: {
		// The connection of a client that sends more is closed.
		maxPayloadLength: MAX_MESSAGE_SIZE,
		open(ws) {
			const uuid = ws.data.uuid;

			// Exclude the client, in case of a version mismatch.
			if (ws.data.version !== pkg.version) {
				ws.close(CloseCodes.VERSION_MISMATCH, 'Connection closed: Version mismatch.');
				return;
			}

			// Store the client in the client map. Close any open connection for the same client; by then
			// it is no longer the registered one.
			const previousConnection = clients.get(uuid);
			clients.set(uuid, ws);
			ws.data.isReplacement = previousConnection !== undefined;
			previousConnection?.close(
				CloseCodes.MULTIPLE_CONNECTIONS,
				'Connection closed: New client connection established.'
			);

			// Subscribe the client to the general channel for broadcasted messages.
			ws.subscribe('general');

			// Notify other clients.
			ws.publish(
				'general',
				JSON.stringify({
					sender: 'server',
					recipient: 'all',
					subject: 'client-connected',
					payload: {
						uuid
					}
				})
			);

			// Notify the client about successful connection.
			ws.send(
				JSON.stringify({
					sender: 'server',
					recipient: uuid,
					subject: 'connection-confirmed',
					payload: {}
				})
			);
		},
		message(ws, rawMessage) {
			// One that was refused or replaced has nothing more to say.
			if (clients.get(ws.data.uuid) !== ws) {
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

			const message = parseMessage(json, ws.data.uuid);
			if (message === null) {
				ws.send(JSON.stringify({ error: 'Invalid message.' }));
				return;
			}

			const checkedMessage = JSON.stringify({ sender: ws.data.uuid, ...message });

			// Broadcast, if special 'all' recipient was used.
			if (message.recipient === 'all') {
				// Only a freshly opened page introduces itself to all. If it replaced another one, the video
				// connections of that one are of no use to it, so have the others drop them first. A page
				// that merely reconnected keeps them.
				if (message.subject === 'introduction' && ws.data.isReplacement) {
					ws.data.isReplacement = false;
					announceDisconnect(ws);
				}

				ws.publish('general', checkedMessage);
				return;
			}

			// Return error when recipient was not found.
			const recipient = clients.get(message.recipient);
			if (!recipient) {
				ws.send(
					JSON.stringify({
						error: 'Invalid Recipient.'
					})
				);
				return;
			}

			recipient.send(checkedMessage);
		},
		close(ws) {
			// Only the registered connection stands for the client. One that was replaced by a newer
			// connection or refused because of its version leaves without a word.
			if (clients.get(ws.data.uuid) !== ws) {
				return;
			}

			// Remove the client from the client map and the general broadcasting channel.
			clients.delete(ws.data.uuid);
			ws.unsubscribe('general');

			// Notify other clients.
			announceDisconnect(ws);
		}
	}
});

console.log(`Server running on http://localhost:${PORT}`);

if (!accessControl.isSecretSet) {
	console.error(
		`Every device has to enter the PIN again after each restart: YUZUKAM_SECRET is missing or shorter than ${MIN_SECRET_LENGTH} characters. Make one with "openssl rand -hex 32", set it and restart.`
	);
}

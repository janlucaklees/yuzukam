import { type SignalingEventMap } from '$types/SignalingEventMap';
import CloseCodes from '$types/CloseCodes';
import type { Message } from '$types/Message';
import type { SealedPayload } from '$types/SealedPayload';
import { toProtocols } from '$types/roomProtocol';
import { PING } from '$types/signsOfLife';

import { EventSystem } from '$lib/event-system';
import type RoomSecrets from '$lib/family/RoomSecrets';
import parsePayload from '$lib/parsePayload';
import SignalingChannel from '$lib/SignalingChannel';
import type { Callback } from '$types/Callback';

declare const __APP_VERSION__: string;

interface SignalingSocketEventMap {
	close: [code: number];
	error: [error: Event];
}

type MessageEventMap = {
	[K in keyof SignalingEventMap]: [message: SignalingEventMap[K]];
};

/** What only the server has to say. Everything else comes from other devices, and is sealed. */
const SERVER_SUBJECTS = [
	'connection-confirmed',
	'client-connected',
	'client-disconnected',
];

// In milliseconds.
const RECONNECT_DELAY = 3000;
const MAX_RECONNECT_DELAY = 30_000;
/** A connection that lasted this long was a good one, and the next attempt is a first one again. */
const SETTLED_AFTER = 10_000;
const SIGN_OF_LIFE_INTERVAL = 5000;

/** For a connection that ended without anybody saying so. The same code browsers use for it. */
const LOST_CONNECTION = 1006;

/**
 * The line to the other devices in a room. The server passes the messages on, but can neither read,
 * change nor make them up.
 */
export default class SignalingSocket {
	private readonly endpoint: string;
	private socket: WebSocket;

	/** The last connection that ended without the browser noticing. */
	private lostSocket?: WebSocket;

	private isClosed = false;

	/** How many connections in a row did not come about or did not last. */
	private failures = 0;
	private confirmedAt?: number;

	private readonly events = new EventSystem<SignalingSocketEventMap>();
	private readonly messages = new EventSystem<MessageEventMap>();

	/** Sealed and ready, until there is a connection. */
	private waitingMessages: string[] = [];

	// Sealing and opening take a moment. Each waits for the one before, so that the order stays the same.
	private outgoing: Promise<void> = Promise.resolve();
	private incoming: Promise<void> = Promise.resolve();

	private readonly signOfLifeTimer: ReturnType<typeof setInterval>;
	private isWaitingForSignOfLife = false;

	constructor(
		private readonly clientUuid: string,
		private readonly secrets: RoomSecrets,
	) {
		this.endpoint = `ws${location.protocol.replace('http', '')}//${location.host}/api/connect?version=${__APP_VERSION__}`;
		this.socket = this.createSocket();
		this.signOfLifeTimer = setInterval(
			() => this.checkSignOfLife(),
			SIGN_OF_LIFE_INTERVAL,
		);
	}

	private createSocket(): WebSocket {
		const socket = new WebSocket(
			this.endpoint,
			toProtocols(this.secrets.roomId, this.clientUuid),
		);
		this.isWaitingForSignOfLife = false;
		this.confirmedAt = undefined;

		socket.addEventListener('open', () => {
			this.waitingMessages.forEach((message) => socket.send(message));
			this.waitingMessages = [];
		});

		socket.addEventListener('message', ({ data }) => {
			this.isWaitingForSignOfLife = false;
			this.enqueueIncoming(() => this.handleMessage(data));
		});

		socket.addEventListener('error', (error) =>
			this.events.dispatch('error', [error]),
		);

		socket.addEventListener('close', ({ code, reason }) =>
			this.handleClose(socket, code, reason),
		);

		return socket;
	}

	private handleClose(socket: WebSocket, code: number, reason: string): void {
		// It was given up before, see checkSignOfLife.
		if (socket === this.lostSocket) {
			return;
		}

		this.enqueueIncoming(() => this.events.dispatch('close', [code]));

		// Reconnect, but only if it wasn't closed for a good reason.
		if (
			code === CloseCodes.MULTIPLE_CONNECTIONS ||
			code === CloseCodes.GRACEFUL_SHUTDOWN
		) {
			console.log('Not reconnecting, reason: ', reason);
			return;
		}

		setTimeout(() => {
			if (this.isClosed) {
				return;
			}

			console.log('reconnecting...');
			this.socket = this.createSocket();
		}, this.nextReconnectDelay());
	}

	/**
	 * A server that refuses this device, or ends its connection right away, has its reasons: it is full, or
	 * the device asked too much of it. Asking again at once and for ever would only add to that, so every
	 * attempt in a row waits twice as long as the one before. A little chance spreads out the devices that
	 * all lost the server at the same moment.
	 */
	private nextReconnectDelay(): number {
		const hasLasted =
			this.confirmedAt !== undefined &&
			performance.now() - this.confirmedAt >= SETTLED_AFTER;
		this.failures = hasLasted ? 0 : this.failures + 1;

		const delay = Math.min(
			RECONNECT_DELAY * 2 ** Math.max(0, this.failures - 1),
			MAX_RECONNECT_DELAY,
		);

		return delay * (1 + Math.random() * 0.3);
	}

	/**
	 * A device that was asleep does not learn that its connection is gone: nobody told it, and as long as it
	 * has nothing to say, it does not find out. So ask regularly, and give the connection up when no answer
	 * comes.
	 */
	private checkSignOfLife(): void {
		const { socket } = this;
		if (socket.readyState !== WebSocket.OPEN) {
			return;
		}

		if (!this.isWaitingForSignOfLife) {
			this.isWaitingForSignOfLife = true;
			socket.send(PING);
			return;
		}

		// Closing waits for the other side, which is not there, so go on without waiting for the end of it.
		this.handleClose(socket, LOST_CONNECTION, 'No sign of life.');
		this.lostSocket = socket;
		socket.close();
	}

	private enqueueIncoming(task: () => void | Promise<void>): void {
		this.incoming = this.incoming
			// Once this is closed, what is left would still start connections.
			.then(() => (this.isClosed ? undefined : task()))
			.catch((error: unknown) => console.error(error));
	}

	private async handleMessage(data: string): Promise<void> {
		const message = JSON.parse(data) as Partial<Message<string, object>>;
		const { sender, recipient, subject, payload } = message;
		if (!sender || !recipient || !subject || !payload) {
			return;
		}

		if (SERVER_SUBJECTS.includes(subject)) {
			if (subject === 'connection-confirmed') {
				this.confirmedAt = performance.now();
			}
			this.dispatchMessage(message);
			return;
		}

		// Not even from the server: it could hand a message back to its sender, or to the wrong device.
		if (
			sender === this.clientUuid ||
			(recipient !== 'all' && recipient !== this.clientUuid)
		) {
			return;
		}

		const content = await this.secrets.open(
			{ sender, recipient, subject },
			payload as SealedPayload,
		);
		const parsedPayload = parsePayload(subject, content);
		if (parsedPayload === null) {
			console.warn(
				'Ignored a message that no device of this room can have sent.',
			);
			return;
		}

		if (!this.isClosed) {
			this.dispatchMessage({
				sender,
				recipient,
				subject,
				payload: parsedPayload,
			});
		}
	}

	private dispatchMessage(message: Partial<Message<string, object>>): void {
		const subject = message.subject as keyof SignalingEventMap;

		this.messages.dispatch(subject, [message as never]);
	}

	/** Settles once the message is on its way, or waits for the connection. */
	public sendMessage<K extends keyof SignalingEventMap>(
		recipient: string,
		subject: K,
		payload: SignalingEventMap[K]['payload'],
	): Promise<void> {
		// What it says now: the object may be changed before its turn comes.
		const content = JSON.parse(JSON.stringify(payload)) as object;

		this.outgoing = this.outgoing
			.then(async () => {
				const envelope = { sender: this.clientUuid, recipient, subject };
				const sealedPayload = await this.secrets.seal(envelope, content);
				this.deliver(JSON.stringify({ ...envelope, payload: sealedPayload }));
			})
			.catch((error: unknown) => console.error(error));

		return this.outgoing;
	}

	private deliver(message: string): void {
		if (this.isClosed) {
			return;
		}

		if (this.socket.readyState !== WebSocket.OPEN) {
			this.waitingMessages.push(message);
			return;
		}

		this.socket.send(message);
	}

	public onMessage<K extends keyof SignalingEventMap>(
		subject: K,
		callback: (message: SignalingEventMap[K]) => void,
	): void {
		this.messages.on(subject, callback);
	}

	public on<K extends keyof SignalingSocketEventMap>(
		type: K,
		callback: Callback<SignalingSocketEventMap[K]>,
	): void {
		this.events.on(type, callback);
	}

	public createChannel(peerUuid: string): SignalingChannel {
		const channel = new SignalingChannel(this, peerUuid);
		return channel;
	}

	public close(): void {
		this.isClosed = true;
		clearInterval(this.signOfLifeTimer);
		this.socket.close(
			CloseCodes.GRACEFUL_SHUTDOWN,
			'Connection closed: Graceful shutdown.',
		);
	}
}

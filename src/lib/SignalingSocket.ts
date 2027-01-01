import { type SignalingEventMap } from '$types/SignalingEventMap';
import CloseCodes from '$types/CloseCodes';
import type { Message } from '$types/Message';
import type { SealedPayload } from '$types/SealedPayload';
import { toProtocols } from '$types/roomProtocol';
import { PING } from '$types/signsOfLife';
import type {
	DeviceSubject,
	NetworkComparison,
	SealedMessage,
	ServerSubject,
} from '$types/transport';

import { EventSystem } from '$lib/event-system';
import type { Device } from '$lib/family/device';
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

type UnsealedMessage = {
	recipient: string;
	subject: DeviceSubject;
	content: object;
};

type IncomingMessage = Partial<Message<string, object>> & { network?: unknown };

function isNetworkComparison(value: unknown): value is NetworkComparison {
	return value === 'same' || value === 'different' || value === 'unknown';
}

/** What only the server has to say. Everything else comes from other devices, and is sealed. */
const SERVER_SUBJECTS: ServerSubject[] = [
	'connection-confirmed',
	'client-connected',
	'client-disconnected',
];

// In milliseconds.
const RECONNECT_DELAY = 3000;
/** Short enough that nobody goes and reloads the page by hand once the server is back. */
const MAX_RECONNECT_DELAY = 30_000;
/** A connection that lasted this long shows that the server is fine. */
const STABLE_AFTER = 30_000;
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

	private readonly events = new EventSystem<SignalingSocketEventMap>();
	private readonly messages = new EventSystem<MessageEventMap>();

	private connectedAt = Infinity;
	/** How often in a row a connection did not come about, or did not last. */
	private failures = 0;

	/**
	 * Whether another page has connected as this same device. Then this one comes back only once the other is
	 * gone, or the two would push each other out in turn.
	 */
	private isDisplaced = false;

	/** Until there is a connection. Not sealed yet, as a sealed message is good for a short time only. */
	private waitingMessages: UnsealedMessage[] = [];

	// Sealing and opening take a moment. Each waits for the one before, so that the order stays the same.
	private outgoing: Promise<void> = Promise.resolve();
	private incoming: Promise<void> = Promise.resolve();

	private readonly signOfLifeTimer: ReturnType<typeof setInterval>;
	private isWaitingForSignOfLife = false;

	constructor(
		private readonly device: Device,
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
			toProtocols(this.secrets.roomId, this.device.key, this.isDisplaced),
		);
		this.isWaitingForSignOfLife = false;

		socket.addEventListener('open', () => {
			this.connectedAt = Date.now();
			void this.enqueueOutgoing(() => this.deliverWaiting());
		});

		socket.addEventListener('message', ({ data }) => {
			this.isWaitingForSignOfLife = false;
			this.enqueueIncoming(() => this.handleMessage(data));
		});

		socket.addEventListener('error', (error) => {
			// While another page stands for this device, the server is supposed to refuse this one.
			if (!this.isDisplaced) {
				this.events.dispatch('error', [error]);
			}
		});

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
		if (code === CloseCodes.GRACEFUL_SHUTDOWN) {
			console.log('Not reconnecting, reason: ', reason);
			return;
		}

		this.isDisplaced ||= code === CloseCodes.MULTIPLE_CONNECTIONS;

		setTimeout(() => {
			if (this.isClosed) {
				return;
			}

			console.log('reconnecting...');
			this.socket = this.createSocket();
		}, this.nextDelay());
	}

	/** Longer each time up to a limit, so that a server which refuses the device is not asked again and again. */
	private nextDelay(): number {
		this.failures =
			Date.now() - this.connectedAt >= STABLE_AFTER ? 1 : this.failures + 1;
		this.connectedAt = Infinity;

		return Math.min(
			RECONNECT_DELAY * 2 ** (this.failures - 1),
			MAX_RECONNECT_DELAY,
		);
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
		const message = JSON.parse(data) as IncomingMessage;
		const { sender, recipient, subject, payload, network } = message;
		if (!sender || !recipient || !subject || !payload) {
			return;
		}

		if ((SERVER_SUBJECTS as string[]).includes(subject)) {
			if (subject === 'connection-confirmed') {
				this.isDisplaced = false;
			}
			this.dispatchMessage(message);
			return;
		}

		// Not even from the server: it could hand a message back to its sender, or to the wrong device.
		if (
			sender === this.device.id ||
			(recipient !== 'all' && recipient !== this.device.id)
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
				network: isNetworkComparison(network) ? network : undefined,
			});
		}
	}

	private dispatchMessage(message: IncomingMessage): void {
		const subject = message.subject as keyof SignalingEventMap;

		this.messages.dispatch(subject, [message as never]);
	}

	/** Settles once the message is on its way, or waits for the connection. */
	public sendMessage<K extends DeviceSubject>(
		recipient: string,
		subject: K,
		payload: SignalingEventMap[K]['payload'],
	): Promise<void> {
		// What it says now: the object may be changed before its turn comes.
		const content = JSON.parse(JSON.stringify(payload)) as object;

		return this.enqueueOutgoing(async () => {
			this.waitingMessages.push({ recipient, subject, content });
			await this.deliverWaiting();
		});
	}

	/**
	 * For what is worth nothing later: unlike sendMessage, this does not wait for a connection. Settles with
	 * whether the message is on its way. If not, it never will be.
	 */
	public async sendMessageNow<K extends DeviceSubject>(
		recipient: string,
		subject: K,
		payload: SignalingEventMap[K]['payload'],
	): Promise<boolean> {
		let isSent = false;
		await this.enqueueOutgoing(async () => {
			isSent = await this.deliver({ recipient, subject, content: payload });
		});

		return isSent;
	}

	private enqueueOutgoing(task: () => Promise<void>): Promise<void> {
		this.outgoing = this.outgoing
			.then(task)
			.catch((error: unknown) => console.error(error));

		return this.outgoing;
	}

	/** Sends what waits, in its order, as long as there is a connection. */
	private async deliverWaiting(): Promise<void> {
		while (this.isConnected() && this.waitingMessages.length > 0) {
			if (await this.deliver(this.waitingMessages[0])) {
				this.waitingMessages.shift();
			}
		}
	}

	/** Returns whether there was a connection to send it over. */
	private async deliver({
		recipient,
		subject,
		content,
	}: UnsealedMessage): Promise<boolean> {
		const envelope = { sender: this.device.id, recipient, subject };
		const payload = await this.secrets.seal(envelope, content);
		// Asked only now, as the connection may have ended in the meantime.
		if (!this.isConnected()) {
			return false;
		}

		const message: SealedMessage = { ...envelope, payload };
		this.socket.send(JSON.stringify(message));
		return true;
	}

	private isConnected(): boolean {
		return !this.isClosed && this.socket.readyState === WebSocket.OPEN;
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

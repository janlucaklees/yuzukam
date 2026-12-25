import { type SignalingEventMap } from '$types/SignalingEventMap';
import CloseCodes from '$types/CloseCodes';

import SignalingChannel from '$lib/SignalingChannel';

// Keeping this generic, so I keep my sanity.
type Listener = {
	type: string;
	callback: CallableFunction;
};

export default class SignalingSocket {
	private clientUuid: string;
	private endpoint: string;
	private socket: WebSocket;

	private isClosed = false;

	private messageQueue: SignalingEventMap[keyof SignalingEventMap][] = [];

	private listeners: Listener[] = [];

	constructor(version: string, uuid: string) {
		this.clientUuid = uuid;
		this.endpoint = `ws${location.protocol.replace('http', '')}//${location.hostname}:${location.port}/api/connect?version=${version}&uuid=${uuid}`;
		this.socket = this.createSocket();
	}

	private createSocket(): WebSocket {
		const socket = new WebSocket(this.endpoint);

		// Send queued messages, after connecting
		socket.addEventListener('open', () => {
			this.messageQueue.forEach((message) => this.socket.send(JSON.stringify(message)));
			this.messageQueue = [];
		});

		// Make sure to reconnect when the socket closes.
		socket.addEventListener('close', (event) => {
			// But only if it wasn't closed for a good reason.
			if (
				event.code === CloseCodes.MULTIPLE_CONNECTIONS ||
				event.code === CloseCodes.GRACEFUL_SHUTDOWN
			) {
				console.log('Not reconnecting, reason: ', event.reason);
				return;
			}

			this.reconnect();
		});

		// Reapply cached listeners on new socket
		this.listeners.forEach(({ type, callback }) => {
			socket.addEventListener(type, callback as EventListenerOrEventListenerObject);
		});

		return socket;
	}

	private reconnect(): void {
		setTimeout(() => {
			if (this.isClosed) {
				return;
			}

			console.log('reconnecting...');
			this.socket = this.createSocket();
		}, 3000);
	}

	public sendMessage<K extends keyof SignalingEventMap>(
		recipient: string,
		subject: K,
		payload: SignalingEventMap[K]['payload']
	): void {
		const message = {
			sender: this.clientUuid,
			recipient,
			subject,
			payload
		} as SignalingEventMap[K];

		if (this.socket.readyState !== WebSocket.OPEN) {
			this.messageQueue.push(message);
			return;
		}

		this.socket.send(JSON.stringify(message));
	}

	public onMessage<K extends keyof SignalingEventMap>(
		subject: K,
		callback: (message: SignalingEventMap[K]) => void
	): void {
		const preparedCallback = (event: WebSocketEventMap['message']): void => {
			const message = JSON.parse(event.data);

			if (message.subject === subject) {
				callback(message);
			}
		};

		this.listeners.push({ type: 'message', callback: preparedCallback });
		this.socket.addEventListener('message', preparedCallback);
	}

	public on<K extends keyof WebSocketEventMap>(
		type: K,
		callback: (event: WebSocketEventMap[K]) => void
	): void {
		this.listeners.push({ type, callback });
		this.socket.addEventListener(type, callback);
	}

	public createChannel(peerUuid: string): SignalingChannel {
		const channel = new SignalingChannel(this, peerUuid);
		return channel;
	}

	public close(): void {
		this.isClosed = true;
		this.socket.close(CloseCodes.GRACEFUL_SHUTDOWN, 'Connection closed: Graceful shutdown.');
	}
}

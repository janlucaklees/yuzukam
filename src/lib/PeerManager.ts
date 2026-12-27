import SignalingSocket from '$lib/SignalingSocket';
import AbstractSyncLifecycledClass from '$lib/AbstractSyncLifecycledClass';
import {
	EventSystem,
	InertEventSystem,
	type EventSystemInterface,
} from '$lib/event-system';

import type { ClientType } from '$types/ClientType';
import type { Callback } from '$types/Callback';

interface PeerManagerEventMap {
	/** A device has opened the app anew. */
	'peer-started': [peerUuid: string];
	/** A device is there, and stays with the baby or with the parents. */
	'peer-present': [peerUuid: string, type: ClientType];
	/** Messages do not get through to a device any more. It may have left, or be back in a moment. */
	'peer-unreachable': [peerUuid: string];
}

export default class PeerManager extends AbstractSyncLifecycledClass {
	private eventSystem: EventSystemInterface<PeerManagerEventMap> =
		new EventSystem<PeerManagerEventMap>();

	private reachablePeers = new Set<string>();

	constructor(
		private readonly socket: SignalingSocket,
		private type: ClientType,
	) {
		super();
	}

	protected handleInitialization(): void {
		// Listen for incoming introductions from other peers.
		this.socket.onMessage('introduction', (message) => {
			// Reply to any broadcasted introduction with a directed one.
			if (message.recipient === 'all') {
				this.sendPresence(message.sender, 'introduction');

				this.eventSystem.dispatch('peer-started', [message.sender]);
			}

			this.handlePresence(message.sender, message.payload.type);
		});

		this.socket.onMessage('presence', (message) => {
			this.handlePresence(message.sender, message.payload.type);
		});

		// The server only knows who is connected. So whoever connects, for the first time or again, hears
		// from everyone who is there already...
		this.socket.onMessage('client-connected', (message) => {
			this.sendPresence(message.payload.uuid, 'presence');
		});

		// ...and says that it is back. This is no introduction: that stands for a freshly opened page and
		// would end the video connections that are still running. The first confirmation is over by now.
		this.socket.onMessage('connection-confirmed', () => {
			this.sendPresence('all', 'presence');
		});

		this.socket.onMessage('client-disconnected', (message) => {
			this.markAsUnreachable(message.payload.uuid);
		});

		// Without the server nobody can be reached.
		this.socket.on('close', () => {
			this.reachablePeers.forEach((peerUuid) =>
				this.markAsUnreachable(peerUuid),
			);
		});
	}

	// The listeners above can't be taken off the socket, which may outlive this object.
	private sendPresence(
		recipient: string,
		subject: 'introduction' | 'presence',
	): void {
		if (this.isDestroyed()) {
			return;
		}

		void this.socket.sendMessage(recipient, subject, { type: this.type });
	}

	private handlePresence(peerUuid: string, type: ClientType): void {
		this.reachablePeers.add(peerUuid);

		this.eventSystem.dispatch('peer-present', [peerUuid, type]);
	}

	private markAsUnreachable(peerUuid: string): void {
		this.reachablePeers.delete(peerUuid);

		this.eventSystem.dispatch('peer-unreachable', [peerUuid]);
	}

	public setType(type: ClientType): void {
		this.type = type;

		this.sendPresence('all', 'presence');
	}

	public sendIntroduction(): void {
		// Broadcast introduction to all peers.
		this.sendPresence('all', 'introduction');
	}

	public on<K extends keyof PeerManagerEventMap>(
		type: K,
		callback: Callback<PeerManagerEventMap[K]>,
	): void {
		this.eventSystem.on(type, callback);
	}

	protected handleDestruction(): void {
		this.eventSystem.destroy();
		this.eventSystem = new InertEventSystem<PeerManagerEventMap>();

		this.reachablePeers.clear();
	}
}

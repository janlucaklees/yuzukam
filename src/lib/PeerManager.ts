import SignalingSocket from '$lib/SignalingSocket';
import AbstractSyncLifecycledClass from '$lib/AbstractSyncLifecycledClass';
import { EventSystem, InertEventSystem, type EventSystemInterface } from '$lib/event-system';

import type { ClientMetadata } from '$types/ClientMetadata';
import type { Callback } from '$types/Callback';

interface PeerManagerEventMap {
	/** A device has opened the app anew. */
	'peer-started': [peerUuid: string];
	'peer-metadata': [peerUuid: string, metadata: ClientMetadata];
	/** Messages do not get through to a device any more. It may have left, or be back in a moment. */
	'peer-unreachable': [peerUuid: string];
}

export default class PeerManager extends AbstractSyncLifecycledClass {
	private eventSystem: EventSystemInterface<PeerManagerEventMap> =
		new EventSystem<PeerManagerEventMap>();

	private reachablePeers = new Set<string>();

	constructor(
		private readonly socket: SignalingSocket,
		private metadata: ClientMetadata
	) {
		super();
	}

	protected handleInitialization(): void {
		// Listen for incoming introductions from other peers.
		this.socket.onMessage('introduction', (message) => {
			// Reply to any broadcasted introduction with a directed one.
			if (message.recipient === 'all') {
				this.sendMetadata(message.sender, 'introduction');

				this.eventSystem.dispatch('peer-started', [message.sender]);
			}

			this.handleMetadata(message.sender, message.payload);
		});

		this.socket.onMessage('metadata', (message) => {
			this.handleMetadata(message.sender, message.payload);
		});

		// The server only knows who is connected. So whoever connects, for the first time or again, hears
		// from everyone who is there already...
		this.socket.onMessage('client-connected', (message) => {
			this.sendMetadata(message.payload.uuid, 'metadata');
		});

		// ...and says that it is back. This is no introduction: that stands for a freshly opened page and
		// would end the video connections that are still running. The first confirmation is over by now.
		this.socket.onMessage('connection-confirmed', () => {
			this.sendMetadata('all', 'metadata');
		});

		this.socket.onMessage('client-disconnected', (message) => {
			this.markAsUnreachable(message.payload.uuid);
		});

		// Without the server nobody can be reached.
		this.socket.on('close', () => {
			this.reachablePeers.forEach((peerUuid) => this.markAsUnreachable(peerUuid));
		});
	}

	// The listeners above can't be taken off the socket, which may outlive this object.
	private sendMetadata(recipient: string, subject: 'introduction' | 'metadata'): void {
		if (this.isDestroyed()) {
			return;
		}

		void this.socket.sendMessage(recipient, subject, this.metadata);
	}

	private handleMetadata(peerUuid: string, metadata: ClientMetadata): void {
		this.reachablePeers.add(peerUuid);

		this.eventSystem.dispatch('peer-metadata', [peerUuid, metadata]);
	}

	private markAsUnreachable(peerUuid: string): void {
		this.reachablePeers.delete(peerUuid);

		this.eventSystem.dispatch('peer-unreachable', [peerUuid]);
	}

	public setMetadata(metadata: Partial<ClientMetadata>): void {
		this.metadata = Object.assign({}, this.metadata, metadata);

		void this.socket.sendMessage('all', 'metadata', this.metadata);
	}

	public sendIntroduction(): void {
		// Broadcast introduction to all peers.
		void this.socket.sendMessage('all', 'introduction', this.metadata);
	}

	public on<K extends keyof PeerManagerEventMap>(
		type: K,
		callback: Callback<PeerManagerEventMap[K]>
	): void {
		this.eventSystem.on(type, callback);
	}

	protected handleDestruction(): void {
		this.eventSystem.destroy();
		this.eventSystem = new InertEventSystem<PeerManagerEventMap>();

		this.reachablePeers.clear();
	}
}

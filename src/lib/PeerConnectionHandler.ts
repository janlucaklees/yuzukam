import { isHomeCandidate, keepHomeCandidates } from '$lib/homeNetwork';
import SignalingChannel from '$lib/SignalingChannel';
import { EventSystem } from '$lib/event-system';
import type { Callback } from '$types/Callback';

interface PeerConnectionHandlerEventMap extends Record<string, unknown[]> {
	connectionstatechange: [state: RTCPeerConnectionState];
	stream: [stream: MediaStream];
}

// Asked again after every step, because the connection may be replaced or closed in the meantime.
function isClosed(connection: RTCPeerConnection): boolean {
	return connection.signalingState === 'closed';
}

export default class PeerConnectionHandler {
	private eventSystem = new EventSystem<PeerConnectionHandlerEventMap>();

	private channel: SignalingChannel;
	private connection: RTCPeerConnection;
	private bufferedIceCandidates: RTCIceCandidateInit[] = [];
	private hasOffer = false;

	constructor(channel: SignalingChannel) {
		this.channel = channel;
		this.connection = this.createConnection();

		this.channel.onMessage('icecandidate', (message) => {
			if (this.connection.remoteDescription) {
				this.addIceCandidate(message.payload);
			} else {
				this.bufferedIceCandidates.push(message.payload);
			}
		});

		// Register listener for receiving answer.
		this.channel.onMessage('description', (message) => {
			if (
				message.payload.type === 'answer' &&
				this.connection.signalingState === 'have-local-offer'
			) {
				void this.setRemoteDescription(message.payload);
			}
		});

		// Register listener to wait for an incoming offer.
		this.channel.onMessage('description', (message) => {
			if (message.payload.type === 'offer') {
				// The other side makes an offer only when it starts a connection, so an earlier one is over.
				if (this.hasOffer) {
					this.replaceConnection();
					this.setToReceive();
				}
				this.hasOffer = true;

				void this.answer(message.payload);
			}
		});
	}

	private createConnection(): RTCPeerConnection {
		const connection = new RTCPeerConnection();

		connection.addEventListener('icecandidate', (event) => {
			if (event.candidate && isHomeCandidate(event.candidate.candidate)) {
				this.channel.sendMessage('icecandidate', event.candidate);
			}
		});

		// Listen for incoming streams
		connection.addEventListener('track', ({ track, streams }) => {
			track.addEventListener('unmute', () => {
				this.eventSystem.dispatch('stream', [streams[0]]);
			});
		});

		// Connection state change listener
		connection.addEventListener('connectionstatechange', () => {
			this.eventSystem.dispatch('connectionstatechange', [connection.connectionState]);
		});

		return connection;
	}

	private replaceConnection(): void {
		this.connection.close();
		this.connection = this.createConnection();
		this.bufferedIceCandidates = [];

		this.eventSystem.dispatch('connectionstatechange', [this.connection.connectionState]);
	}

	public on<K extends keyof PeerConnectionHandlerEventMap>(
		type: K,
		callback: Callback<PeerConnectionHandlerEventMap[K]>
	): void {
		this.eventSystem.on(type, callback);
	}

	private async setRemoteDescription(description: RTCSessionDescriptionInit): Promise<void> {
		const { connection } = this;

		await connection.setRemoteDescription({
			type: description.type,
			sdp: keepHomeCandidates(description.sdp ?? '')
		});
		// The candidates are for the connection that has taken its place.
		if (isClosed(connection)) {
			return;
		}

		this.bufferedIceCandidates.forEach((candidate) => this.addIceCandidate(candidate));
		this.bufferedIceCandidates = [];
	}

	private addIceCandidate(candidate: RTCIceCandidateInit): void {
		if (!isHomeCandidate(candidate.candidate ?? '')) {
			return;
		}

		// One that was still on its way when the connection was replaced does not fit the new one.
		const { usernameFragment } = candidate;
		const { sdp } = this.connection.remoteDescription!;
		if (usernameFragment && !sdp.includes(`a=ice-ufrag:${usernameFragment}\r\n`)) {
			return;
		}

		void this.connection.addIceCandidate(candidate);
	}

	public setToReceive(): void {
		this.connection.addTransceiver('video', { direction: 'recvonly' });
		this.connection.addTransceiver('audio', { direction: 'recvonly' });
	}

	public setToTransmit(stream: MediaStream): void {
		// Always both kinds, even if the stream has no tracks at the moment because its devices are just
		// being changed. The tracks of the next stream then still find their place.
		this.connection.addTransceiver('video', { direction: 'sendonly', streams: [stream] });
		this.connection.addTransceiver('audio', { direction: 'sendonly', streams: [stream] });

		this.replaceStream(stream);
	}

	public replaceStream(stream: MediaStream): void {
		for (const { sender, receiver } of this.connection.getTransceivers()) {
			const track = stream.getTracks().find(({ kind }) => kind === receiver.track.kind);
			void sender.replaceTrack(track ?? null);
		}
	}

	/** Offers the connection to the peer. */
	public async call(): Promise<void> {
		const { connection } = this;

		const offer = await connection.createOffer();
		if (isClosed(connection)) {
			return;
		}

		// Set it as a local description and send it to the peer.
		await connection.setLocalDescription(offer);
		if (!isClosed(connection)) {
			this.channel.sendMessage('description', offer);
		}
	}

	private async answer(offer: RTCSessionDescriptionInit): Promise<void> {
		const { connection } = this;

		await this.setRemoteDescription(offer);
		if (isClosed(connection)) {
			return;
		}

		// Create answer, set it as a local description and send it to the peer.
		const answer = await connection.createAnswer();
		if (isClosed(connection)) {
			return;
		}

		await connection.setLocalDescription(answer);
		if (!isClosed(connection)) {
			this.channel.sendMessage('description', answer);
		}
	}

	/** Drops the connection and offers a new one that sends the given stream. */
	public restart(stream: MediaStream): void {
		this.replaceConnection();
		this.setToTransmit(stream);
		void this.call();
	}

	public close(): void {
		this.connection.close();
	}
}

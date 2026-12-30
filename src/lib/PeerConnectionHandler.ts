import { isHomeCandidate, removeAddresses } from '$lib/homeNetwork';
import SignalingChannel from '$lib/SignalingChannel';
import { EventSystem } from '$lib/event-system';
import parseDeviceDetails from '$lib/parseDeviceDetails';
import type { Callback } from '$types/Callback';
import type { DeviceDetails } from '$types/DeviceDetails';

interface PeerConnectionHandlerEventMap extends Record<string, unknown[]> {
	connectionstatechange: [state: RTCPeerConnectionState];
	stream: [stream: MediaStream];
	/** What the other device tells about itself, now and whenever it changes. */
	details: [details: DeviceDetails];
}

// Asked again after every step, because the connection may be replaced or closed in the meantime.
function isClosed(connection: RTCPeerConnection): boolean {
	return connection.signalingState === 'closed';
}

export default class PeerConnectionHandler {
	private eventSystem = new EventSystem<PeerConnectionHandlerEventMap>();

	private channel: SignalingChannel;
	private connection: RTCPeerConnection;
	private detailsChannel?: RTCDataChannel;
	private bufferedIceCandidates: RTCIceCandidateInit[] = [];
	private hasOffer = false;

	constructor(
		channel: SignalingChannel,
		private details: DeviceDetails,
	) {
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

		this.detailsChannel = this.createDetailsChannel(connection);

		// Listen for incoming streams
		connection.addEventListener('track', ({ track, streams }) => {
			track.addEventListener('unmute', () => {
				if (connection !== this.connection) {
					return;
				}

				this.eventSystem.dispatch('stream', [streams[0]]);
			});
		});

		// Connection state change listener
		connection.addEventListener('connectionstatechange', () => {
			if (connection === this.connection) {
				this.announceState();
			}
		});

		return connection;
	}

	private announceState(): void {
		this.eventSystem.dispatch('connectionstatechange', [
			this.connection.connectionState,
		]);
	}

	/** For what the devices tell each other about themselves. It takes the same way as the video. */
	private createDetailsChannel(connection: RTCPeerConnection): RTCDataChannel {
		// Both sides open it with the same id, so that neither has to wait for the other to announce it.
		const channel = connection.createDataChannel('details', {
			negotiated: true,
			id: 0,
		});

		channel.addEventListener('open', () => {
			this.sendDetails();
		});

		channel.addEventListener('message', ({ data }) => {
			if (channel !== this.detailsChannel) {
				return;
			}

			const details = parseDeviceDetails(data);
			if (details !== null) {
				this.eventSystem.dispatch('details', [details]);
			}
		});

		return channel;
	}

	/** Tells the other device, at once or as soon as there is a connection. */
	public setDetails(details: DeviceDetails): void {
		this.details = details;
		this.sendDetails();
	}

	private sendDetails(): void {
		if (this.detailsChannel?.readyState === 'open') {
			this.detailsChannel.send(JSON.stringify(this.details));
		}
	}

	private replaceConnection(): void {
		this.connection.close();
		this.connection = this.createConnection();
		this.bufferedIceCandidates = [];

		this.announceState();
	}

	public on<K extends keyof PeerConnectionHandlerEventMap>(
		type: K,
		callback: Callback<PeerConnectionHandlerEventMap[K]>,
	): void {
		this.eventSystem.on(type, callback);
	}

	private async setRemoteDescription(
		description: RTCSessionDescriptionInit,
	): Promise<void> {
		const { connection } = this;

		await connection.setRemoteDescription({
			type: description.type,
			sdp: removeAddresses(description.sdp ?? ''),
		});
		// The candidates are for the connection that has taken its place.
		if (isClosed(connection)) {
			return;
		}

		this.bufferedIceCandidates.forEach((candidate) =>
			this.addIceCandidate(candidate),
		);
		this.bufferedIceCandidates = [];
	}

	private addIceCandidate(candidate: RTCIceCandidateInit): void {
		if (
			isClosed(this.connection) ||
			!isHomeCandidate(candidate.candidate ?? '')
		) {
			return;
		}

		// One that was still on its way when the connection was replaced does not fit the new one.
		const { usernameFragment } = candidate;
		const { sdp } = this.connection.remoteDescription!;
		if (
			usernameFragment &&
			!sdp.includes(`a=ice-ufrag:${usernameFragment}\r\n`)
		) {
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
		this.connection.addTransceiver('video', {
			direction: 'sendonly',
			streams: [stream],
		});
		this.connection.addTransceiver('audio', {
			direction: 'sendonly',
			streams: [stream],
		});

		this.replaceStream(stream);
	}

	public replaceStream(stream: MediaStream): void {
		const tracks = stream.getTracks();
		for (const { sender, receiver } of this.connection.getTransceivers()) {
			const track = tracks.find(({ kind }) => kind === receiver.track.kind);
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

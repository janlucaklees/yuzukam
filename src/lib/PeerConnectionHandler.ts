import {
	isForeignRoute,
	isHomeCandidate,
	isHomeRoute,
	removeAddresses,
} from '$lib/homeNetwork';
import SignalingChannel from '$lib/SignalingChannel';
import { EventSystem } from '$lib/event-system';
import parseDeviceDetails from '$lib/parseDeviceDetails';
import parseRouteProof from '$lib/parseRouteProof';
import type { Callback } from '$types/Callback';
import type { ConnectionState } from '$types/ConnectionState';
import type { DeviceDetails } from '$types/DeviceDetails';

interface PeerConnectionHandlerEventMap extends Record<string, unknown[]> {
	/** `connected` only once the connection is known to stay in the home network. */
	connectionstatechange: [state: ConnectionState];
	/** Nothing while it is not known where the connection leads. */
	stream: [stream: MediaStream | undefined];
	/** What the other device tells about itself, now and whenever it changes. */
	details: [details: DeviceDetails];
}

// In milliseconds. A connection can change its way at any time.
const ROUTE_CHECK_INTERVAL = 1000;
/** Browsers may learn a moment later that they were told an address. */
const ROUTE_PATIENCE = 5000;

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

	/** What to send, as soon as that is allowed. */
	private outgoingStream?: MediaStream;
	private incomingStream?: MediaStream;
	/** May arrive before this device knows that the connection stays in the home network. */
	private otherDetails?: DeviceDetails;

	/**
	 * Whether this device, and the other one, can prove that the connection stays in the home network. One is
	 * enough: often only one of them was told the other's address before it was used.
	 */
	private hasOwnProof = false;
	private hasOtherProof = false;
	/** Only once this device has looked itself, and has seen nothing that speaks against it. */
	private canTrustOtherProof = false;
	private unprovenSince?: number;
	private isRouteProven = false;
	private readonly routeTimer: ReturnType<typeof setInterval>;

	constructor(
		channel: SignalingChannel,
		private details: DeviceDetails,
	) {
		this.channel = channel;
		this.connection = this.createConnection();
		this.routeTimer = setInterval(
			() => void this.checkRoute(),
			ROUTE_CHECK_INTERVAL,
		);

		this.channel.onMessage('route-refused', () => this.endRefused());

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

				this.incomingStream = streams[0];
				if (this.isRouteProven) {
					this.eventSystem.dispatch('stream', [streams[0]]);
				}
			});
		});

		// Connection state change listener
		connection.addEventListener('connectionstatechange', () => {
			if (connection === this.connection) {
				this.announceState();
				void this.checkRoute();
			}
		});

		return connection;
	}

	private announceState(): void {
		const { connectionState } = this.connection;

		this.eventSystem.dispatch('connectionstatechange', [
			connectionState === 'connected' && !this.isRouteProven
				? 'connecting'
				: connectionState,
		]);
	}

	/** Reads which way the connection takes at the moment. */
	private async checkRoute(): Promise<void> {
		const { connection } = this;
		if (connection.connectionState !== 'connected') {
			return;
		}

		const report = await connection.getStats().catch(() => undefined);
		if (connection !== this.connection || isClosed(connection)) {
			return;
		}

		this.canTrustOtherProof = report !== undefined && !isForeignRoute(report);
		const hasProof = report !== undefined && isHomeRoute(report);
		if (hasProof !== this.hasOwnProof) {
			this.hasOwnProof = hasProof;
			this.sendRouteProof();
		}
		this.judgeRoute();
	}

	private sendRouteProof(): void {
		if (this.detailsChannel?.readyState === 'open') {
			this.detailsChannel.send(
				JSON.stringify({ isHomeRoute: this.hasOwnProof }),
			);
		}
	}

	/** Lets picture, sound and details through while there is a proof, and ends the connection without one. */
	private judgeRoute(): void {
		const isProven =
			this.hasOwnProof || (this.hasOtherProof && this.canTrustOtherProof);
		if (isProven !== this.isRouteProven) {
			this.isRouteProven = isProven;
			this.attachTracks();
			this.sendDetails();
			this.eventSystem.dispatch('stream', [
				isProven ? this.incomingStream : undefined,
			]);
			this.announceOtherDetails();
			this.announceState();
		}

		if (isProven) {
			this.unprovenSince = undefined;
			return;
		}

		this.unprovenSince ??= performance.now();
		if (performance.now() - this.unprovenSince >= ROUTE_PATIENCE) {
			this.channel.sendMessage('route-refused', {});
			this.endRefused();
		}
	}

	private endRefused(): void {
		this.connection.close();
		this.forgetRoute();
		this.eventSystem.dispatch('stream', [undefined]);
		this.eventSystem.dispatch('connectionstatechange', ['refused']);
	}

	private forgetRoute(): void {
		this.hasOwnProof = false;
		this.hasOtherProof = false;
		this.canTrustOtherProof = false;
		this.isRouteProven = false;
		this.unprovenSince = undefined;
		this.incomingStream = undefined;
		this.otherDetails = undefined;
	}

	/** For what the devices tell each other about themselves. It takes the same way as the video. */
	private createDetailsChannel(connection: RTCPeerConnection): RTCDataChannel {
		// Both sides open it with the same id, so that neither has to wait for the other to announce it.
		const channel = connection.createDataChannel('details', {
			negotiated: true,
			id: 0,
		});

		channel.addEventListener('open', () => {
			this.sendRouteProof();
			this.sendDetails();
		});

		channel.addEventListener('message', ({ data }) => {
			if (channel !== this.detailsChannel) {
				return;
			}

			const proof = parseRouteProof(data);
			if (proof !== null) {
				this.hasOtherProof = proof;
				this.judgeRoute();
				return;
			}

			const details = parseDeviceDetails(data);
			if (details !== null) {
				this.otherDetails = details;
				this.announceOtherDetails();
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
		if (this.isRouteProven && this.detailsChannel?.readyState === 'open') {
			this.detailsChannel.send(JSON.stringify(this.details));
		}
	}

	private announceOtherDetails(): void {
		if (this.isRouteProven && this.otherDetails) {
			this.eventSystem.dispatch('details', [this.otherDetails]);
		}
	}

	private replaceConnection(): void {
		this.connection.close();
		this.forgetRoute();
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
		this.outgoingStream = stream;
		this.attachTracks();
	}

	private attachTracks(): void {
		// A device that only receives has nothing to attach.
		if (!this.outgoingStream) {
			return;
		}

		const tracks = this.isRouteProven ? this.outgoingStream.getTracks() : [];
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
		clearInterval(this.routeTimer);
		this.connection.close();
	}
}

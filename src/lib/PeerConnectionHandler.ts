import {
	isHomeCandidate,
	isHomeRoute,
	keepHomeCandidates,
} from '$lib/homeNetwork';
import SignalingChannel from '$lib/SignalingChannel';
import { EventSystem } from '$lib/event-system';
import parseDeviceDetails from '$lib/parseDeviceDetails';
import type { Callback } from '$types/Callback';
import type { DeviceDetails } from '$types/DeviceDetails';

/**
 * The state of the connection as the browser names it, with two more. A connection that the browser calls
 * connected counts as that only while its route is known to stay within the home network. Until then, and
 * whenever that has to be found out anew, it is being checked: alive, but nothing goes over it. It is
 * refused, and closed, when the check did not come to an end in time.
 */
export type ConnectionState = RTCPeerConnectionState | 'checking' | 'refused';

interface PeerConnectionHandlerEventMap extends Record<string, unknown[]> {
	connectionstatechange: [state: ConnectionState];
	/** What the other device sends. It is black and silent while the route is being checked. */
	stream: [stream: MediaStream];
	/** What the other device tells about itself, now and whenever it changes. */
	details: [details: DeviceDetails];
}

// How long a connection may take to show that it stays within the home network, in milliseconds. The
// address of the other device can arrive after the connection is made. Only the time in which it is
// connected counts.
const ROUTE_PATIENCE = 5_000;

// How long one look at the route holds, in milliseconds. Without a new one in that time, because the
// browser does not answer, the route counts as unknown again.
const ROUTE_EXPIRY = 3_000;

// How old an answer of the browser about the route can be, in milliseconds. Chromium repeats its last one
// for 50, so only a look that begins later than that after a change says something about the new route,
// and of two looks only one that begins later than that after the other says something new.
const ROUTE_ANSWER_AGE = 100;

// How often to look at the route of a connection, in milliseconds. The browser does not say when it knows
// more about a route, only when it takes another one.
const ROUTE_INTERVAL = 1_000;

// How long the answering device keeps the addresses of the calling one to itself, in milliseconds.
const HEAD_START = 1_000;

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
	/** Whether the addresses of the other device wait, see `answer`. */
	private isHolding = false;
	/** What this device sends, once the route allows it. */
	private stream?: MediaStream;
	/** What the other device sends. */
	private received?: MediaStream;
	/** What the other device has told about itself and this one may not look at yet. */
	private receivedDetails?: DeviceDetails;
	/** Whether the route of the connection is known to stay within the home network. */
	private isHome = false;
	private routeChecks = 0;
	private lastRouteCheck = 0;
	/** When the route last changed or may have, as `performance.now()` tells it. */
	private routeChangedAt = 0;
	/** Whether the connection was ever connected. From then on the browser may still be busy with an old look. */
	private wasConnected = false;
	/** How many looks in a row have to find the route within the home network before it counts as known. */
	private proofsNeeded = 1;
	private proofs = 0;
	private lastProofAt = 0;
	private routeWatch?: ReturnType<typeof setInterval>;
	private expiry?: ReturnType<typeof setTimeout>;
	private refusal?: ReturnType<typeof setTimeout>;
	/** How much of `ROUTE_PATIENCE` is left, and since when it is running out. */
	private patience = ROUTE_PATIENCE;
	private refusalSince = 0;

	constructor(
		channel: SignalingChannel,
		private details: DeviceDetails,
	) {
		this.channel = channel;
		this.connection = this.createConnection();

		this.channel.onMessage('icecandidate', (message) => {
			if (this.connection.remoteDescription && !this.isHolding) {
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
		// Everything over one route, so that there is only one to check.
		const connection = new RTCPeerConnection({ bundlePolicy: 'max-bundle' });

		connection.addEventListener('icecandidate', (event) => {
			if (event.candidate && isHomeCandidate(event.candidate.candidate)) {
				this.channel.sendMessage('icecandidate', event.candidate);
			}
		});

		this.detailsChannel = this.createDetailsChannel(connection);

		// Listen for incoming streams
		connection.addEventListener('track', ({ track, streams }) => {
			// Switched off until the route allows it, see `passStreams`.
			track.enabled = this.isHome;
			track.addEventListener('unmute', () => {
				if (connection !== this.connection || isClosed(connection)) {
					return;
				}

				this.received = streams[0];
				this.passStreams();
			});
		});

		// Connection state change listener
		connection.addEventListener('connectionstatechange', () => {
			if (connection.connectionState === 'connected') {
				this.releaseIceCandidates(connection);
			}
			// They exist only once the connection is being made. Adding the same listener again does nothing.
			for (const transport of [
				connection.sctp?.transport,
				...connection.getReceivers().map((receiver) => receiver.transport),
			]) {
				transport?.iceTransport?.addEventListener(
					'selectedcandidatepairchange',
					onRouteChange,
				);
			}
			// It may come back over another route.
			onRouteChange();
		});

		// Nothing goes over a new route before it is checked.
		const onRouteChange = (): void => {
			if (connection !== this.connection || isClosed(connection)) {
				return;
			}

			this.routeChangedAt = performance.now();
			// The browser may answer a look with what it began to collect for an earlier one, before the
			// change. On a connection that was never connected there is no earlier one.
			this.proofsNeeded = this.wasConnected ? 2 : 1;
			this.proofs = 0;
			this.wasConnected ||= connection.connectionState === 'connected';
			this.setHome(connection, false);
			this.reportState(connection);
			void this.checkRoute(connection);
		};

		clearInterval(this.routeWatch);
		this.routeWatch = setInterval(() => {
			if (connection.connectionState === 'connected') {
				void this.checkRoute(connection);
			}
		}, ROUTE_INTERVAL);

		return connection;
	}

	/** Looks at the route of the connection and takes the result, see `setHome`. */
	private async checkRoute(connection: RTCPeerConnection): Promise<void> {
		if (
			connection !== this.connection ||
			connection.connectionState !== 'connected'
		) {
			return;
		}

		// The wait for a route that can't be read has to end as well.
		if (!this.isHome) {
			this.setHome(connection, false);
		}
		// Too early to learn anything about the route as it is now.
		const tooEarly = this.routeChangedAt + ROUTE_ANSWER_AGE - performance.now();
		if (tooEarly > 0) {
			setTimeout(() => void this.checkRoute(connection), tooEarly);
			return;
		}

		const check = ++this.routeChecks;
		const begin = performance.now();
		// A route that can't be read is not known either.
		const isHome = await connection.getStats().then(isHomeRoute, () => false);
		// A look does not count if a later one has overtaken it, if the route has changed since it began, or
		// if the connection is no longer in use.
		if (
			check < this.lastRouteCheck ||
			begin < this.routeChangedAt + ROUTE_ANSWER_AGE ||
			connection !== this.connection ||
			connection.connectionState !== 'connected'
		) {
			return;
		}

		this.lastRouteCheck = check;
		if (isHome && !this.isHome) {
			if (this.proofs === 0 || begin >= this.lastProofAt + ROUTE_ANSWER_AGE) {
				this.proofs++;
				this.lastProofAt = performance.now();
			}
			if (this.proofs < this.proofsNeeded) {
				setTimeout(() => void this.checkRoute(connection), ROUTE_ANSWER_AGE);
				return;
			}
		} else if (!isHome) {
			this.proofs = 0;
		}

		this.setHome(connection, isHome);
	}

	/**
	 * Lets picture, sound and what the devices tell about themselves through only while the route of the
	 * connection is known to stay within the home network, and ends a connection that does not show this in time.
	 */
	private setHome(connection: RTCPeerConnection, isHome: boolean): void {
		clearTimeout(this.expiry);
		if (isHome) {
			this.expiry = setTimeout(
				() => this.setHome(connection, false),
				ROUTE_EXPIRY,
			);
		}
		// The time limit only pauses while the connection is interrupted. Starting anew every time would never
		// refuse one that comes and goes, and running on would refuse one that is merely interrupted.
		const isConnected = connection.connectionState === 'connected';
		if (this.refusal !== undefined && (isHome || !isConnected)) {
			clearTimeout(this.refusal);
			this.refusal = undefined;
			this.patience -= performance.now() - this.refusalSince;
		}
		if (isHome) {
			this.patience = ROUTE_PATIENCE;
		} else if (isConnected && this.refusal === undefined) {
			this.refusalSince = performance.now();
			this.refusal = setTimeout(() => this.refuse(), this.patience);
		}

		if (isHome !== this.isHome) {
			this.isHome = isHome;
			this.passStreams();
			this.sendDetails();
			this.passDetails();
			this.reportState(connection);
		}
	}

	private reportState({ connectionState }: RTCPeerConnection): void {
		this.eventSystem.dispatch('connectionstatechange', [
			connectionState === 'connected' && !this.isHome
				? 'checking'
				: connectionState,
		]);
	}

	private refuse(): void {
		this.close();
		this.eventSystem.dispatch('connectionstatechange', ['refused']);
	}

	/** Sends and shows picture and sound, or neither while the route does not allow it. */
	private passStreams(): void {
		if (isClosed(this.connection)) {
			return;
		}

		for (const { sender, receiver } of this.connection.getTransceivers()) {
			const track = this.stream
				?.getTracks()
				.find(({ kind }) => kind === receiver.track.kind);
			void sender.replaceTrack((this.isHome && track) || null);
		}

		// What has arrived stays where it is shown, so that it goes on by itself after a check. A track that
		// is switched off shows black and plays silence.
		for (const { track } of this.connection.getReceivers()) {
			track.enabled = this.isHome;
		}
		if (this.isHome && this.received) {
			this.eventSystem.dispatch('stream', [this.received]);
		}
	}

	/** For what the devices tell each other about themselves. It takes the same way as the video. */
	private createDetailsChannel(connection: RTCPeerConnection): RTCDataChannel {
		// Both sides open it with the same id, so that neither has to wait for the other to announce it.
		const channel = connection.createDataChannel('details', {
			negotiated: true,
			id: 0,
		});

		channel.addEventListener('open', () => this.sendDetails());

		channel.addEventListener('message', ({ data }) => {
			const details = parseDeviceDetails(data);
			if (details !== null) {
				this.receivedDetails = details;
				this.passDetails();
			}
		});

		return channel;
	}

	/** Tells the other device, at once or as soon as there is a connection whose route allows it. */
	public setDetails(details: DeviceDetails): void {
		this.details = details;
		this.sendDetails();
	}

	/** Takes what the other device tells about itself. It waits while the route does not allow it: the other device may know the route first. */
	private passDetails(): void {
		if (!this.isHome) {
			return;
		}

		if (this.receivedDetails) {
			this.eventSystem.dispatch('details', [this.receivedDetails]);
			this.receivedDetails = undefined;
		}
	}

	private sendDetails(): void {
		if (this.isHome && this.detailsChannel?.readyState === 'open') {
			this.detailsChannel.send(JSON.stringify(this.details));
		}
	}

	private replaceConnection(): void {
		this.close();
		this.connection = this.createConnection();
		this.bufferedIceCandidates = [];
		this.isHolding = false;

		this.reportState(this.connection);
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
			sdp: keepHomeCandidates(description.sdp ?? ''),
		});
		// The candidates are for the connection that has taken its place.
		if (isClosed(connection)) {
			return;
		}

		if (!this.isHolding) {
			this.releaseIceCandidates(connection);
		}
	}

	private releaseIceCandidates(connection: RTCPeerConnection): void {
		if (connection !== this.connection || isClosed(connection)) {
			return;
		}

		this.isHolding = false;
		// They follow by themselves once the description is there.
		if (!connection.remoteDescription) {
			return;
		}

		this.bufferedIceCandidates.forEach((candidate) =>
			this.addIceCandidate(candidate),
		);
		this.bufferedIceCandidates = [];
	}

	private addIceCandidate(candidate: RTCIceCandidateInit): void {
		// One can still arrive after the connection was refused.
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
		this.stream = stream;
		this.passStreams();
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

		// The calling device gets a head start in reaching this one. Otherwise this one reaches it first, from
		// an address that the calling device has not been told yet, or only as a name it has to look up first,
		// and a browser may never tell that such a route is the told one after all. The other way round is no
		// problem: the calling device films, so it tells its real address, which browsers recognise later.
		this.isHolding = true;
		setTimeout(() => this.releaseIceCandidates(connection), HEAD_START);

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
		clearInterval(this.routeWatch);
		clearTimeout(this.expiry);
		clearTimeout(this.refusal);
		this.refusal = undefined;
		this.patience = ROUTE_PATIENCE;
		this.wasConnected = false;
		this.isHome = false;
		this.passStreams();
		this.received = undefined;
		this.receivedDetails = undefined;
		this.connection.close();
	}
}

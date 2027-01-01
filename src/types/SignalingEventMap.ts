import type { ClientType } from './ClientType';
import type { Message } from './Message';
import type { SealedPayload } from './SealedPayload';
import type { NetworkComparison } from './transport';

/** A device is there. The others need to know its type, as a camera connects to monitors only. */
type Presence = { type: ClientType };

/** A new device asks to be let into the family, and commits to its key without showing it. */
type JoinRequest = { commitment: string };

/** The key of one side, see Handover: first the one of the family, then the one of the new device. */
type JoinKey = { publicKey: string };

/** The secret of the family, readable only for the device that asked. */
type JoinAnswer = { secret: SealedPayload };

/**
 * Everything that goes over the server: only what it takes to find and connect to each other. Whatever else
 * a device has to say goes over the connection itself, see DeviceDetails.
 */
interface SignalingEventMap {
	'join-request': Message<'join-request', JoinRequest>;
	'join-offer': Message<'join-offer', JoinKey>;
	'join-reveal': Message<'join-reveal', JoinKey>;
	/** Someone has said no to the new device. */
	'join-refusal': Message<'join-refusal', object>;
	'join-answer': Message<'join-answer', JoinAnswer>;
	/** The new device has the secret. */
	'join-received': Message<'join-received', object>;
	'connection-confirmed': Message<'connection-confirmed', object>;
	'client-connected': Message<'client-connected', { uuid: string }>;
	'client-disconnected': Message<'client-disconnected', { uuid: string }>;
	introduction: Message<'introduction', Presence>;
	/** The server adds how the networks of both devices compare. Not sealed, so good for an advice only. */
	description: Message<'description', RTCSessionDescriptionInit> & {
		network?: NetworkComparison;
	};
	icecandidate: Message<'icecandidate', RTCIceCandidateInit>;
	presence: Message<'presence', Presence>;
}

export {
	type JoinAnswer,
	type JoinKey,
	type JoinRequest,
	type Presence,
	type SignalingEventMap,
};

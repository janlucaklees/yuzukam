import type { ClientType } from './ClientType';
import type { Message } from './Message';
import type { SealedPayload } from './SealedPayload';

/** A device is there. The others need to know its type, as a camera connects to monitors only. */
type Presence = { type: ClientType };

/** A new device asks to be let into the family. */
type JoinRequest = { publicKey: string };

/** The secret of the family, readable only for the device that asked. */
type JoinAnswer = { publicKey: string; secret: SealedPayload };

/**
 * Everything that goes over the server: only what it takes to find and connect to each other. Whatever else
 * a device has to say goes over the connection itself, see DeviceDetails.
 */
interface SignalingEventMap {
	'join-request': Message<'join-request', JoinRequest>;
	'join-answer': Message<'join-answer', JoinAnswer>;
	'connection-confirmed': Message<'connection-confirmed', object>;
	'client-connected': Message<'client-connected', { uuid: string }>;
	'client-disconnected': Message<'client-disconnected', { uuid: string }>;
	introduction: Message<'introduction', Presence>;
	description: Message<'description', RTCSessionDescriptionInit>;
	icecandidate: Message<'icecandidate', RTCIceCandidateInit>;
	presence: Message<'presence', Presence>;
}

export {
	type JoinAnswer,
	type JoinRequest,
	type Presence,
	type SignalingEventMap,
};

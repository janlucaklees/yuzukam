import type { ClientMetadata } from './ClientMetadata';
import type { Message } from './Message';
import type { SealedPayload } from './SealedPayload';

/** A new device asks to be let into the family. */
type JoinRequest = { publicKey: string };

/** The secret of the family, readable only for the device that asked. */
type JoinAnswer = { publicKey: string; secret: SealedPayload };

interface SignalingEventMap {
	'join-request': Message<'join-request', JoinRequest>;
	'join-answer': Message<'join-answer', JoinAnswer>;
	'connection-confirmed': Message<'connection-confirmed', object>;
	'client-connected': Message<'client-connected', { uuid: string }>;
	'client-disconnected': Message<'client-disconnected', { uuid: string }>;
	introduction: Message<'introduction', ClientMetadata>;
	description: Message<'description', RTCSessionDescriptionInit>;
	icecandidate: Message<'icecandidate', RTCIceCandidateInit>;
	metadata: Message<'metadata', ClientMetadata>;
}

export { type JoinAnswer, type JoinRequest, type SignalingEventMap };

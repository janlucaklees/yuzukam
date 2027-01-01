import type { Message } from './Message';
import type { SealedPayload } from './SealedPayload';
import type { SignalingEventMap } from './SignalingEventMap';

/** What only the server has to say. */
type ServerSubject =
	| 'connection-confirmed'
	| 'client-connected'
	| 'client-disconnected';

/** What devices say to each other. The server passes it on. */
type DeviceSubject = Exclude<keyof SignalingEventMap, ServerSubject>;

/** A message between two devices as the server sees it: it can't read the content. */
type SealedMessage = Message<DeviceSubject, SealedPayload>;

/** Whether the server thinks that two devices are in the same network. */
type NetworkComparison = 'same' | 'different' | 'unknown';

/** The answer to a message the server can't pass on. */
type Refusal = { error: string };

/** Everything the server sends, except for the sign of life. */
type ServerMessage =
	| SignalingEventMap[ServerSubject]
	| (SealedMessage & { network?: NetworkComparison })
	| Refusal;

export {
	type DeviceSubject,
	type NetworkComparison,
	type SealedMessage,
	type ServerMessage,
	type ServerSubject,
};

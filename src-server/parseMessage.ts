import type { DeviceSubject, SealedMessage } from '../src/types/transport';

type Fields = Record<string, unknown>;

/** What a client asks the server to pass on. The sender is not part of it: the server knows it. */
type ClientMessage = Omit<SealedMessage, 'sender'>;

/**
 * The largest message accepted, in bytes. The largest one the app sends is a description: about 8 kB
 * from Chromium, once it is encrypted. Browsers with more ways to encode a video need some more.
 */
const MAX_MESSAGE_SIZE = 24 * 1024;

const MAX_ID_LENGTH = 64;
const MAX_IV_LENGTH = 32;

/** Everything else is unknown, or only for the server to say. */
const SUBJECTS: DeviceSubject[] = [
	'introduction',
	'presence',
	'description',
	'icecandidate',
	'join-request',
	'join-offer',
	'join-reveal',
	'join-refusal',
	'join-answer',
	'join-received',
];

function isObject(value: unknown): value is Fields {
	return typeof value === 'object' && value !== null;
}

function isDeviceSubject(value: unknown): value is DeviceSubject {
	return (SUBJECTS as unknown[]).includes(value);
}

function isText(value: unknown, maxLength: number): value is string {
	return typeof value === 'string' && value.length <= maxLength;
}

/**
 * Checks what the server can see of a message; the content is for the recipient to check. Only the known
 * fields are kept. Returns null when the message does not fit.
 */
export default function parseMessage(message: unknown): ClientMessage | null {
	if (!isObject(message)) {
		return null;
	}

	const { recipient, subject, payload } = message;
	if (
		!isText(recipient, MAX_ID_LENGTH) ||
		!isDeviceSubject(subject) ||
		!isObject(payload)
	) {
		return null;
	}

	const { iv, data } = payload;
	if (!isText(iv, MAX_IV_LENGTH) || !isText(data, MAX_MESSAGE_SIZE)) {
		return null;
	}

	return { recipient, subject, payload: { iv, data } };
}

export { MAX_MESSAGE_SIZE };

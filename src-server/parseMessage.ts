import type { ClientMetadata } from '../src/types/ClientMetadata';

type Fields = Record<string, unknown>;

/** What a client asks the server to pass on. The sender is not part of it: the server knows it. */
type ClientMessage = {
	recipient: string;
	subject: string;
	payload: object;
};

/**
 * The largest message accepted, in bytes. The largest one the app sends is a description: about 6 kB
 * from Chromium.
 */
const MAX_MESSAGE_SIZE = 64 * 1024;

const MAX_NAME_LENGTH = 200;
const MAX_CANDIDATE_LENGTH = 1024;
const MAX_ID_LENGTH = 256;

function isObject(value: unknown): value is Fields {
	return typeof value === 'object' && value !== null;
}

function isText(value: unknown, maxLength: number): value is string {
	return typeof value === 'string' && value.length <= maxLength;
}

function isMissing(value: unknown): value is null | undefined {
	return value === undefined || value === null;
}

function parseBatteryStatus(status: unknown): ClientMetadata['batteryStatus'] | null {
	if (status === undefined) {
		return undefined;
	}

	if (
		!isObject(status) ||
		typeof status.isCharging !== 'boolean' ||
		typeof status.level !== 'number' ||
		status.level < 0 ||
		status.level > 1
	) {
		return null;
	}

	return { isCharging: status.isCharging, level: status.level };
}

function parseMetadata(payload: Fields, sender: string): ClientMetadata | null {
	const { uuid, type, name } = payload;
	const batteryStatus = parseBatteryStatus(payload.batteryStatus);

	if (
		uuid !== sender ||
		(type !== 'camera' && type !== 'monitor') ||
		!isText(name, MAX_NAME_LENGTH) ||
		batteryStatus === null
	) {
		return null;
	}

	return { uuid: sender, type, name, batteryStatus };
}

function parseDescription({ type, sdp }: Fields): RTCSessionDescriptionInit | null {
	if ((type !== 'offer' && type !== 'answer') || !isText(sdp, MAX_MESSAGE_SIZE)) {
		return null;
	}

	return { type, sdp };
}

function parseIceCandidate(payload: Fields): RTCIceCandidateInit | null {
	const { candidate, sdpMid, sdpMLineIndex, usernameFragment } = payload;

	if (
		!isText(candidate, MAX_CANDIDATE_LENGTH) ||
		!(isMissing(sdpMid) || isText(sdpMid, MAX_ID_LENGTH)) ||
		!(isMissing(sdpMLineIndex) || isLineIndex(sdpMLineIndex)) ||
		!(isMissing(usernameFragment) || isText(usernameFragment, MAX_ID_LENGTH))
	) {
		return null;
	}

	return { candidate, sdpMid, sdpMLineIndex, usernameFragment };
}

function isLineIndex(value: unknown): value is number {
	return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 0xffff;
}

function parsePayload(subject: string, payload: Fields, sender: string): object | null {
	switch (subject) {
		case 'introduction':
		case 'metadata':
			return parseMetadata(payload, sender);
		case 'description':
			return parseDescription(payload);
		case 'icecandidate':
			return parseIceCandidate(payload);
		default:
			// Everything else is unknown, or only for the server to say.
			return null;
	}
}

/**
 * Checks a message from the given sender. Only the known fields are kept. Returns null when the
 * message does not fit.
 */
export default function parseMessage(message: unknown, sender: string): ClientMessage | null {
	if (!isObject(message)) {
		return null;
	}

	const { recipient, subject, payload } = message;
	if (!isText(recipient, MAX_ID_LENGTH) || typeof subject !== 'string' || !isObject(payload)) {
		return null;
	}

	const parsedPayload = parsePayload(subject, payload, sender);
	return parsedPayload && { recipient, subject, payload: parsedPayload };
}

export { MAX_MESSAGE_SIZE };

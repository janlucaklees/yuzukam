import { MAX_NAME_LENGTH, type ClientMetadata } from '$types/ClientMetadata';

import type { JoinAnswer, JoinRequest } from '$types/SignalingEventMap';

type Fields = Record<string, unknown>;

/** Far more than any browser needs. */
const MAX_DESCRIPTION_LENGTH = 64 * 1024;
const MAX_CANDIDATE_LENGTH = 1024;
const MAX_ID_LENGTH = 256;
const MAX_KEY_LENGTH = 256;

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
	if ((type !== 'offer' && type !== 'answer') || !isText(sdp, MAX_DESCRIPTION_LENGTH)) {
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

function parseJoinRequest({ publicKey }: Fields): JoinRequest | null {
	return isText(publicKey, MAX_KEY_LENGTH) ? { publicKey } : null;
}

function parseJoinAnswer({ publicKey, secret }: Fields): JoinAnswer | null {
	if (
		!isText(publicKey, MAX_KEY_LENGTH) ||
		!isObject(secret) ||
		!isText(secret.iv, MAX_KEY_LENGTH) ||
		!isText(secret.data, MAX_KEY_LENGTH)
	) {
		return null;
	}

	return { publicKey, secret: { iv: secret.iv, data: secret.data } };
}

/**
 * Checks the content of a message from the given device. The server can't do that, as it can't read it.
 * Only the known fields are kept. Returns null when the content does not fit.
 */
export default function parsePayload(
	subject: string,
	payload: unknown,
	sender: string
): object | null {
	if (!isObject(payload)) {
		return null;
	}

	switch (subject) {
		case 'introduction':
		case 'metadata':
			return parseMetadata(payload, sender);
		case 'description':
			return parseDescription(payload);
		case 'icecandidate':
			return parseIceCandidate(payload);
		case 'join-request':
			return parseJoinRequest(payload);
		case 'join-answer':
			return parseJoinAnswer(payload);
		default:
			return null;
	}
}

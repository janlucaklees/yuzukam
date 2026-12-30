import { isObject, isText } from '$lib/checks';

import type {
	JoinAnswer,
	JoinKey,
	JoinRequest,
	Presence,
} from '$types/SignalingEventMap';

type Fields = Record<string, unknown>;

/** Far more than any browser needs. */
const MAX_DESCRIPTION_LENGTH = 24 * 1024;
const MAX_CANDIDATE_LENGTH = 1024;
const MAX_ID_LENGTH = 256;
const MAX_KEY_LENGTH = 256;

function isMissing(value: unknown): value is null | undefined {
	return value === undefined || value === null;
}

function parsePresence({ type }: Fields): Presence | null {
	return type === 'camera' || type === 'monitor' ? { type } : null;
}

function parseDescription({
	type,
	sdp,
}: Fields): RTCSessionDescriptionInit | null {
	if (
		(type !== 'offer' && type !== 'answer') ||
		!isText(sdp, MAX_DESCRIPTION_LENGTH)
	) {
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
	return (
		Number.isInteger(value) &&
		(value as number) >= 0 &&
		(value as number) <= 0xffff
	);
}

function parseJoinRequest({ commitment }: Fields): JoinRequest | null {
	return isText(commitment, MAX_KEY_LENGTH) ? { commitment } : null;
}

function parseJoinKey({ publicKey }: Fields): JoinKey | null {
	return isText(publicKey, MAX_KEY_LENGTH) ? { publicKey } : null;
}

function parseJoinAnswer({ secret }: Fields): JoinAnswer | null {
	if (
		!isObject(secret) ||
		!isText(secret.iv, MAX_KEY_LENGTH) ||
		!isText(secret.data, MAX_KEY_LENGTH)
	) {
		return null;
	}

	return { secret: { iv: secret.iv, data: secret.data } };
}

/**
 * Checks the content of a message from another device. The server can't do that, as it can't read it.
 * Only the known fields are kept. Returns null when the content does not fit.
 */
export default function parsePayload(
	subject: string,
	payload: unknown,
): object | null {
	if (!isObject(payload)) {
		return null;
	}

	switch (subject) {
		case 'introduction':
		case 'presence':
			return parsePresence(payload);
		case 'description':
			return parseDescription(payload);
		case 'icecandidate':
			return parseIceCandidate(payload);
		case 'route-refused':
		case 'join-refusal':
		case 'join-received':
			return {};
		case 'join-request':
			return parseJoinRequest(payload);
		case 'join-offer':
		case 'join-reveal':
			return parseJoinKey(payload);
		case 'join-answer':
			return parseJoinAnswer(payload);
		default:
			return null;
	}
}

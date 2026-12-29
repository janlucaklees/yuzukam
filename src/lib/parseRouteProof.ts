import { isObject, isText, parseJson } from '$lib/checks';

const MAX_LENGTH = 64;

/**
 * Whether the other device can prove that the connection stays in the home network. Returns null for a
 * message about something else.
 */
export default function parseRouteProof(message: unknown): boolean | null {
	if (!isText(message, MAX_LENGTH)) {
		return null;
	}

	const proof = parseJson(message);

	return isObject(proof) && typeof proof.isHomeRoute === 'boolean'
		? proof.isHomeRoute
		: null;
}

import { formatPairingCode, parsePairingCode } from '$lib/family/pairingCode';

const PARAMETER = 'code';

/** The address that brings another device into the family. */
export function createPairingLink(code: string): string {
	// Behind the #, because a browser never sends that part to the server.
	return `${location.origin}/#${PARAMETER}=${formatPairingCode(code)}`;
}

/** Takes the code out of the address of this page. Returns null without a proper one. */
export function takeCodeFromAddress(): string | null {
	const input = new URLSearchParams(location.hash.slice(1)).get(PARAMETER);
	if (input === null) {
		return null;
	}

	history.replaceState(history.state, '', location.pathname);

	return parsePairingCode(input);
}

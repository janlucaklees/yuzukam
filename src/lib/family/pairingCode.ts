// Without I, L, O and U, which are easily mistaken for others.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_LENGTH = 8;

/** Makes up a code for bringing one device into the family. */
export function createPairingCode(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));

	// 256 is a multiple of 32, so every character is as likely as any other.
	return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('');
}

/** Reads a code the way people type it. Returns null when it can't be one. */
export function parsePairingCode(input: string): string | null {
	const code = input
		.toUpperCase()
		.replace(/[\s\p{Pd}]/gu, '')
		.replaceAll('O', '0')
		.replace(/[IL]/g, '1');

	const isCode =
		code.length === CODE_LENGTH && [...code].every((character) => ALPHABET.includes(character));
	return isCode ? code : null;
}

/** In two halves, as it is easier to read and type: `ABCD-EFGH`. */
export function formatPairingCode(code: string): string {
	return `${code.slice(0, CODE_LENGTH / 2)}-${code.slice(CODE_LENGTH / 2)}`;
}

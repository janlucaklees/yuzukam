import { fromBase64, toBase64 } from '$lib/base64';
import RoomSecrets from '$lib/family/RoomSecrets';

import type { SealedPayload } from '$types/SealedPayload';

const CURVE = { name: 'ECDH', namedCurve: 'P-256' };

/** Digits of the sign. Someone in between has a single guess, and would need this very number. */
const SIGN_LENGTH = 6;

/** The keys below exist for one handover only, so what is sealed needs no names on it. */
const ENVELOPE = {
	sender: 'family',
	recipient: 'new device',
	subject: 'secret',
};

/** Both public keys, in Base64. */
type PublicKeys = { newDevice: string; family: string };

/** Fixes a public key without showing it. */
export async function commitTo(publicKey: string): Promise<string> {
	const hash = await crypto.subtle.digest('SHA-256', fromBase64(publicKey));

	return toBase64(new Uint8Array(hash));
}

/**
 * One side of handing the family's secret to a new device. Both sides make up a key pair for this one time
 * and forget it afterwards. So the secret stays safe even if someone recorded everything and finds out the
 * pairing code later.
 *
 * Both sides show a sign that follows from their keys. When it is the same, nobody is in between. For that the new
 * device has to commit to its key before it sees the other one, or someone in between could try out keys until
 * the signs match.
 */
export default class Handover {
	private constructor(
		private readonly privateKey: CryptoKey,
		/** For the other side, in Base64. */
		public readonly publicKey: string,
	) {}

	public static async create(): Promise<Handover> {
		const { privateKey, publicKey } = await crypto.subtle.generateKey(
			CURVE,
			false,
			['deriveBits'],
		);
		const rawKey = await crypto.subtle.exportKey('raw', publicKey);

		return new Handover(privateKey, toBase64(new Uint8Array(rawKey)));
	}

	private async agree(publicKey: string): Promise<ArrayBuffer> {
		const rawKey = fromBase64(publicKey);
		// The commitment is to the bytes, the sign follows from the text: only one text may stand for a key.
		if (toBase64(rawKey) !== publicKey) {
			throw new Error('This key is not spelled the way it has to be.');
		}

		const otherKey = await crypto.subtle.importKey(
			'raw',
			rawKey,
			CURVE,
			false,
			[],
		);

		return crypto.subtle.deriveBits(
			{ name: 'ECDH', public: otherKey },
			this.privateKey,
			256,
		);
	}

	/** What both sides show for comparison: `123 456`. */
	public async createSign(
		publicKey: string,
		keys: PublicKeys,
	): Promise<string> {
		const bits = await crypto.subtle.deriveBits(
			{
				name: 'HKDF',
				hash: 'SHA-256',
				salt: new Uint8Array(),
				info: new TextEncoder().encode(
					JSON.stringify(['yuzukam sign', keys.newDevice, keys.family]),
				),
			},
			await crypto.subtle.importKey(
				'raw',
				await this.agree(publicKey),
				'HKDF',
				false,
				['deriveBits'],
			),
			64,
		);
		const number =
			new DataView(bits).getBigUint64(0) % 10n ** BigInt(SIGN_LENGTH);

		return String(number)
			.padStart(SIGN_LENGTH, '0')
			.replace(/^(\d{3})/, '$1 ');
	}

	public async seal(
		publicKey: string,
		secret: Uint8Array,
	): Promise<SealedPayload> {
		const secrets = await RoomSecrets.fromSecret(await this.agree(publicKey));

		return secrets.seal(ENVELOPE, { secret: toBase64(secret) });
	}

	/** Throws when it is not meant for this side. */
	public async open(
		publicKey: string,
		sealedSecret: SealedPayload,
	): Promise<Uint8Array<ArrayBuffer>> {
		const secrets = await RoomSecrets.fromSecret(await this.agree(publicKey));
		const content = await secrets.open(ENVELOPE, sealedSecret);

		return fromBase64((content as { secret: string }).secret);
	}
}

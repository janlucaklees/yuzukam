import { fromBase64, toBase64 } from '$lib/base64';
import RoomSecrets from '$lib/family/RoomSecrets';

import type { SealedPayload } from '$types/SealedPayload';

const CURVE = { name: 'ECDH', namedCurve: 'P-256' };

/** The keys below exist for one handover only, so what is sealed needs no names on it. */
const ENVELOPE = {
	sender: 'family',
	recipient: 'new device',
	subject: 'secret',
};

/**
 * One side of handing the family's secret to a new device. Both sides make up a key pair for this one time
 * and forget it afterwards. So the secret stays safe even if someone recorded everything and finds out the
 * pairing code later.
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

	private async deriveSecrets(publicKey: string): Promise<RoomSecrets> {
		const otherKey = await crypto.subtle.importKey(
			'raw',
			fromBase64(publicKey),
			CURVE,
			false,
			[],
		);
		const shared = await crypto.subtle.deriveBits(
			{ name: 'ECDH', public: otherKey },
			this.privateKey,
			256,
		);

		return RoomSecrets.fromSecret(shared);
	}

	public async seal(
		publicKey: string,
		secret: Uint8Array,
	): Promise<SealedPayload> {
		return (await this.deriveSecrets(publicKey)).seal(ENVELOPE, {
			secret: toBase64(secret),
		});
	}

	/** Throws when it is not meant for this side. */
	public async open(
		publicKey: string,
		sealedSecret: SealedPayload,
	): Promise<Uint8Array<ArrayBuffer>> {
		const content = await (
			await this.deriveSecrets(publicKey)
		).open(ENVELOPE, sealedSecret);

		return fromBase64((content as { secret: string }).secret);
	}
}

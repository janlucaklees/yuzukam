import { fromBase64, toBase64 } from '$lib/base64';

import type { SealedPayload } from '$types/SealedPayload';

/** Makes trying out pairing codes expensive: that many rounds are needed for every single one. */
const ROUNDS = 600_000;
const CODE_SALT = 'yuzukam pairing v1';
const IV_LENGTH = 12;

/** What a message says about itself on the outside. */
type Envelope = {
	sender: string;
	recipient: string;
	subject: string;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

// Not secret, but checked: the server can't pass a message off as another device's, or as another kind.
function toAdditionalData({
	sender,
	recipient,
	subject,
}: Envelope): Uint8Array<ArrayBuffer> {
	return encoder.encode(JSON.stringify([sender, recipient, subject]));
}

function toHkdf(purpose: string): HkdfParams {
	return {
		name: 'HKDF',
		hash: 'SHA-256',
		salt: new Uint8Array(),
		info: encoder.encode(purpose),
	};
}

/**
 * What the devices in a room of the server share. The server only learns the id of the room, which tells
 * nothing about the key.
 */
export default class RoomSecrets {
	private constructor(
		public readonly roomId: string,
		private readonly key: CryptoKey,
	) {}

	/** The room in which a device is brought into the family. */
	public static async fromPairingCode(code: string): Promise<RoomSecrets> {
		const password = await crypto.subtle.importKey(
			'raw',
			encoder.encode(code),
			'PBKDF2',
			false,
			['deriveBits'],
		);

		return RoomSecrets.fromSecret(
			await crypto.subtle.deriveBits(
				{
					name: 'PBKDF2',
					hash: 'SHA-256',
					salt: encoder.encode(CODE_SALT),
					iterations: ROUNDS,
				},
				password,
				256,
			),
		);
	}

	/** The room of the family itself. The secret has to be long and random. */
	public static async fromSecret(secret: BufferSource): Promise<RoomSecrets> {
		const master = await crypto.subtle.importKey('raw', secret, 'HKDF', false, [
			'deriveBits',
			'deriveKey',
		]);

		const roomId = await crypto.subtle.deriveBits(
			toHkdf('yuzukam room'),
			master,
			256,
		);
		const key = await crypto.subtle.deriveKey(
			toHkdf('yuzukam messages'),
			master,
			{ name: 'AES-GCM', length: 256 },
			false,
			['encrypt', 'decrypt'],
		);

		return new RoomSecrets(
			Array.from(new Uint8Array(roomId), (byte) =>
				byte.toString(16).padStart(2, '0'),
			).join(''),
			key,
		);
	}

	public async seal(
		envelope: Envelope,
		payload: object,
	): Promise<SealedPayload> {
		const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
		const data = await crypto.subtle.encrypt(
			{ name: 'AES-GCM', iv, additionalData: toAdditionalData(envelope) },
			this.key,
			encoder.encode(JSON.stringify(payload)),
		);

		return { iv: toBase64(iv), data: toBase64(new Uint8Array(data)) };
	}

	/** Returns null for anything that does not come unchanged from a device that knows the secrets. */
	public async open(
		envelope: Envelope,
		{ iv, data }: SealedPayload,
	): Promise<unknown> {
		try {
			const payload = await crypto.subtle.decrypt(
				{
					name: 'AES-GCM',
					iv: fromBase64(iv),
					additionalData: toAdditionalData(envelope),
				},
				this.key,
				fromBase64(data),
			);

			return JSON.parse(decoder.decode(payload));
		} catch {
			return null;
		}
	}
}

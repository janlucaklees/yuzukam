import { createHash, webcrypto } from 'node:crypto';

import type { Page } from '@playwright/test';

// The same protection as in the app, written a second time from its description. If the two did not agree,
// no device could talk to a client of the tests.

const { subtle } = webcrypto;
const encoder = new TextEncoder();

export type Sealed = { iv: string; data: string };
type Envelope = { sender: string; recipient: string; subject: string };

/** The key of a device, as the app would make it up. */
export function createDeviceKey(): string {
	return Buffer.from(webcrypto.getRandomValues(new Uint8Array(16))).toString(
		'hex',
	);
}

/** The id under which the others know the device with this key. */
export function toDeviceId(key: string): string {
	const digits = createHash('sha256').update(key).digest('hex').slice(0, 32);
	const variant = ((parseInt(digits[16], 16) & 0x3) | 0x8).toString(16);
	return [
		digits.slice(0, 8),
		digits.slice(8, 12),
		`8${digits.slice(13, 16)}`,
		`${variant}${digits.slice(17, 20)}`,
		digits.slice(20),
	].join('-');
}

export class Family {
	private constructor(
		readonly secret: number[],
		readonly roomId: string,
		private readonly key: webcrypto.CryptoKey,
	) {}

	/** What the devices share that meet by a pairing code. */
	static async fromPairingCode(code: string): Promise<Family> {
		const bits = await subtle.deriveBits(
			{
				name: 'PBKDF2',
				hash: 'SHA-256',
				salt: encoder.encode('yuzukam pairing v1'),
				iterations: 600_000,
			},
			await subtle.importKey(
				'raw',
				encoder.encode(code.replaceAll('-', '')),
				'PBKDF2',
				false,
				['deriveBits'],
			),
			256,
		);
		return Family.create([...new Uint8Array(bits)]);
	}

	static async create(secret: number[]): Promise<Family> {
		const master = await subtle.importKey(
			'raw',
			new Uint8Array(secret),
			'HKDF',
			false,
			['deriveBits'],
		);
		const derive = (info: string): Promise<ArrayBuffer> =>
			subtle.deriveBits(
				{
					name: 'HKDF',
					hash: 'SHA-256',
					salt: new Uint8Array(),
					info: encoder.encode(info),
				},
				master,
				256,
			);

		return new Family(
			secret,
			Buffer.from(await derive('yuzukam room')).toString('hex'),
			await subtle.importKey(
				'raw',
				await derive('yuzukam messages'),
				'AES-GCM',
				false,
				['encrypt', 'decrypt'],
			),
		);
	}

	private static toAlgorithm(
		envelope: Envelope,
		iv: Uint8Array<ArrayBuffer>,
	): AesGcmParams {
		const { sender, recipient, subject } = envelope;
		return {
			name: 'AES-GCM',
			iv,
			additionalData: encoder.encode(
				JSON.stringify([sender, recipient, subject]),
			),
		};
	}

	async seal(
		envelope: Envelope,
		payload: unknown,
		sentAt = Date.now(),
	): Promise<Sealed> {
		const iv = webcrypto.getRandomValues(new Uint8Array(12));
		const data = await subtle.encrypt(
			Family.toAlgorithm(envelope, iv),
			this.key,
			encoder.encode(JSON.stringify({ sentAt, payload })),
		);
		return {
			iv: Buffer.from(iv).toString('base64'),
			data: Buffer.from(data).toString('base64'),
		};
	}

	async open(
		envelope: Envelope,
		{ iv, data }: Sealed,
	): Promise<Record<string, unknown>> {
		const content = await subtle.decrypt(
			Family.toAlgorithm(envelope, new Uint8Array(Buffer.from(iv, 'base64'))),
			this.key,
			new Uint8Array(Buffer.from(data, 'base64')),
		);
		return JSON.parse(Buffer.from(content).toString()).payload;
	}
}

/** The one that devices and clients belong to, unless a test says otherwise. */
export const FAMILY = await Family.create(
	Array.from({ length: 32 }, (_, index) => index),
);
export const OTHER_FAMILY = await Family.create(
	Array.from({ length: 32 }, () => 7),
);

/** Lets a device belong to a family as if it had been paired before. The page has to be on its address. */
export async function rememberFamily(
	page: Page,
	{ secret }: Family,
): Promise<void> {
	await page.evaluate(async (secret) => {
		const algorithm = { name: 'AES-GCM', length: 256 };
		const key = await crypto.subtle.generateKey(algorithm, false, [
			'encrypt',
			'decrypt',
		]);
		const iv = crypto.getRandomValues(new Uint8Array(12));
		const bytes = new Uint8Array(secret);
		const data = await crypto.subtle.encrypt(
			{ name: 'AES-GCM', iv },
			key,
			bytes,
		);

		await new Promise<void>((resolve, reject) => {
			const opening = indexedDB.open('yuzukam');
			opening.onupgradeneeded = () =>
				opening.result.createObjectStore('family');
			opening.onerror = () => reject(opening.error);
			opening.onsuccess = () => {
				const writing = opening.result.transaction('family', 'readwrite');
				writing.objectStore('family').put({ key, iv, data }, 'secret');
				writing.oncomplete = () => {
					opening.result.close();
					resolve();
				};
			};
		});
	}, secret);
}

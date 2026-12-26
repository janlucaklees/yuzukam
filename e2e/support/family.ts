import { webcrypto } from 'node:crypto';

import type { Page } from '@playwright/test';

// The same protection as in the app, written a second time from its description. If the two did not agree,
// no device could talk to a client of the tests.

const { subtle } = webcrypto;
const encoder = new TextEncoder();

export type Sealed = { iv: string; data: string };
type Envelope = { sender: string; recipient: string; subject: string };

export class Family {
	private constructor(
		readonly secret: number[],
		readonly roomId: string,
		private readonly key: webcrypto.CryptoKey,
	) {}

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

	async seal(envelope: Envelope, payload: unknown): Promise<Sealed> {
		const iv = webcrypto.getRandomValues(new Uint8Array(12));
		const data = await subtle.encrypt(
			Family.toAlgorithm(envelope, iv),
			this.key,
			encoder.encode(JSON.stringify(payload)),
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
		const payload = await subtle.decrypt(
			Family.toAlgorithm(envelope, new Uint8Array(Buffer.from(iv, 'base64'))),
			this.key,
			new Uint8Array(Buffer.from(data, 'base64')),
		);
		return JSON.parse(Buffer.from(payload).toString());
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

// The family's secret is kept encrypted, with a key that the browser uses for this page but never gives out.
// So it can't simply be read in the storage of the browser. It does not protect from someone who copies the
// whole profile of the browser, nor from a script inside this page. IndexedDB is the only storage that can
// hold such a key.

const DATABASE = 'yuzukam';
const STORE = 'family';
const ENTRY = 'secret';

type StoredSecret = {
	key: CryptoKey;
	iv: Uint8Array<ArrayBuffer>;
	data: ArrayBuffer;
};

function toPromise<T>(request: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		request.onsuccess = (): void => resolve(request.result);
		request.onerror = (): void => reject(request.error);
	});
}

async function access<T>(
	mode: IDBTransactionMode,
	action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
	const opening = indexedDB.open(DATABASE);
	opening.onupgradeneeded = (): void =>
		void opening.result.createObjectStore(STORE);
	const database = await toPromise(opening);

	try {
		return await toPromise(
			action(database.transaction(STORE, mode).objectStore(STORE)),
		);
	} finally {
		database.close();
	}
}

export async function saveSecret(
	secret: Uint8Array<ArrayBuffer>,
): Promise<void> {
	// Without this, a browser may delete it when it runs out of space, and the device would have to be paired
	// anew. A browser may refuse, or ask first, so don't wait for it.
	void navigator.storage
		?.persist?.()
		.catch((error: unknown) => console.error(error));

	const key = await crypto.subtle.generateKey(
		{ name: 'AES-GCM', length: 256 },
		false,
		['encrypt', 'decrypt'],
	);
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const data = await crypto.subtle.encrypt(
		{ name: 'AES-GCM', iv },
		key,
		secret,
	);

	await access('readwrite', (store) =>
		store.put({ key, iv, data } satisfies StoredSecret, ENTRY),
	);
}

/** Returns null when this device belongs to no family. */
export async function loadSecret(): Promise<Uint8Array<ArrayBuffer> | null> {
	const stored = await access<StoredSecret | undefined>('readonly', (store) =>
		store.get(ENTRY),
	);
	if (stored === undefined) {
		return null;
	}

	const { key, iv, data } = stored;
	return new Uint8Array(
		await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data),
	);
}

export async function forgetSecret(): Promise<void> {
	await access('readwrite', (store) => store.delete(ENTRY));
}

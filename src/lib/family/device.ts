import { toDeviceId } from '$types/roomProtocol';

const STORAGE_KEY = 'deviceKey';
const KEY_LENGTH = 16;

/** This device as the server and the other devices know it. */
type Device = {
	/** Proves to the server that the id belongs to this device. The others never get it. */
	key: string;
	/** Follows from the key. */
	id: string;
};

async function toDevice(key: string): Promise<Device> {
	const hash = await crypto.subtle.digest(
		'SHA-256',
		new TextEncoder().encode(key),
	);

	return { key, id: toDeviceId(new Uint8Array(hash)) };
}

function createKey(): string {
	return Array.from(
		crypto.getRandomValues(new Uint8Array(KEY_LENGTH)),
		(byte) => byte.toString(16).padStart(2, '0'),
	).join('');
}

/** A device that exists only for a moment, and can't be recognised later. */
export function createPassingDevice(): Promise<Device> {
	return toDevice(createKey());
}

/** Made up when it is first needed: whoever only looks at the page gets none. */
export function getDevice(): Promise<Device> {
	// Left behind by versions before 1.0.0.
	localStorage.removeItem('uuid');

	const stored = localStorage.getItem(STORAGE_KEY);
	if (stored !== null) {
		return toDevice(JSON.parse(stored) as string);
	}

	const key = createKey();
	localStorage.setItem(STORAGE_KEY, JSON.stringify(key));

	return toDevice(key);
}

/** Has the next family know this device under another id, so that nobody can link the two. */
export function forgetDevice(): void {
	localStorage.removeItem(STORAGE_KEY);
}

export { type Device };

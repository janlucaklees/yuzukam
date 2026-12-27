import { get, writable } from 'svelte/store';

import { forgetDeviceId } from '$lib/family/deviceId';
import {
	forgetSecret,
	loadSecret,
	saveSecret,
} from '$lib/family/familyStorage';
import RoomSecrets from '$lib/family/RoomSecrets';

const SECRET_LENGTH = 32;

type Family = {
	/** What every device of the family has. Made up once, and handed on from device to device. */
	secret: Uint8Array<ArrayBuffer>;
	room: RoomSecrets;
};

/** The family this device belongs to, `null` without one, and `undefined` until that is known. */
export const family = writable<Family | null | undefined>(undefined);

async function enter(secret: Uint8Array<ArrayBuffer>): Promise<void> {
	family.set({ secret, room: await RoomSecrets.fromSecret(secret) });
}

/** Finds out which family this device belongs to, unless that is known. */
export async function recallFamily(): Promise<void> {
	if (get(family) !== undefined) {
		return;
	}

	const secret = await loadSecret().catch((error: unknown) => {
		// A browser that stores nothing. The device can still be paired, until the page is closed.
		console.error(error);
		return null;
	});
	if (secret === null) {
		family.set(null);
		return;
	}

	await enter(secret);
}

export async function joinFamily(
	secret: Uint8Array<ArrayBuffer>,
): Promise<void> {
	if (get(family)) {
		forgetDeviceId();
	}

	await saveSecret(secret).catch((error: unknown) => console.error(error));
	await enter(secret);
}

export async function startFamily(): Promise<void> {
	await joinFamily(crypto.getRandomValues(new Uint8Array(SECRET_LENGTH)));
}

/** Leaves nothing of the family, the device or its settings behind, and starts the app anew. */
export async function leaveFamily(): Promise<void> {
	// A browser that stores nothing has nothing to forget.
	await forgetSecret().catch((error: unknown) => console.error(error));
	localStorage.clear();
	sessionStorage.clear();

	location.reload();
}

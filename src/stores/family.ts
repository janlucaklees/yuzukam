import { createSignal } from 'solid-js';

import { forgetDevice } from '$lib/family/device';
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
const [family, setFamily] = createSignal<Family | null | undefined>(undefined);
export { family };

async function enter(secret: Uint8Array<ArrayBuffer>): Promise<void> {
	setFamily({ secret, room: await RoomSecrets.fromSecret(secret) });
}

/** Finds out which family this device belongs to, unless that is known. */
export async function recallFamily(): Promise<void> {
	if (family() !== undefined) {
		return;
	}

	const secret = await loadSecret().catch((error: unknown) => {
		// A browser that stores nothing. The device can still be paired, until the page is closed.
		console.error(error);
		return null;
	});
	if (secret === null) {
		setFamily(null);
		return;
	}

	await enter(secret);
}

export async function joinFamily(
	secret: Uint8Array<ArrayBuffer>,
): Promise<void> {
	if (family()) {
		forgetDevice();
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

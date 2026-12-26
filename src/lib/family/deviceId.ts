import { v4 as uuidv4 } from 'uuid';

const KEY = 'uuid';

/**
 * The id under which the other devices of the family, and the server, know this one. Made up when it is
 * first needed: whoever only looks at the page gets none.
 */
export function getDeviceId(): string {
	const stored = localStorage.getItem(KEY);
	if (stored !== null) {
		return JSON.parse(stored) as string;
	}

	const id = uuidv4();
	localStorage.setItem(KEY, JSON.stringify(id));

	return id;
}

/** Has the next family know this device under another id, so that nobody can link the two. */
export function forgetDeviceId(): void {
	localStorage.removeItem(KEY);
}

// What the app remembers for as long as the tab lives. It also reloads by itself, after an update of the
// server for example, and nobody may notice then. A browser that refuses to store anything only costs
// this memory.

export function remember(key: string, value: unknown): void {
	try {
		sessionStorage.setItem(key, JSON.stringify(value));
	} catch (error: unknown) {
		console.error(error);
	}
}

/** Returns what was remembered, which can be anything, or null. */
export function recall(key: string): unknown {
	try {
		return JSON.parse(sessionStorage.getItem(key) ?? 'null');
	} catch (error: unknown) {
		console.error(error);

		return null;
	}
}

export function forget(key: string): void {
	try {
		sessionStorage.removeItem(key);
	} catch (error: unknown) {
		console.error(error);
	}
}

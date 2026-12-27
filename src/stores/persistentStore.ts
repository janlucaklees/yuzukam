import { writable, type Writable } from 'svelte/store';

/** A store that is kept on this device. Nothing is written before the value changes for the first time. */
export default function createPersistentRune<T>(
	key: string,
	defaultValue: T,
): Writable<T> {
	const stored = localStorage.getItem(key);
	const value = writable<T>(
		stored === null ? defaultValue : (JSON.parse(stored) as T),
	);

	let isFirst = true;
	value.subscribe((value) => {
		// A new subscriber is told the current value at once, which is no change.
		if (isFirst) {
			isFirst = false;
			return;
		}

		localStorage.setItem(key, JSON.stringify(value));
	});

	return value;
}

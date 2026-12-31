import { createSignal, type Accessor } from 'solid-js';

/** A signal that is kept on this device. Nothing is written before the value changes for the first time. */
export default function createPersistentRune<T extends string | number | null>(
	key: string,
	defaultValue: T,
): [value: Accessor<T>, setValue: (value: T) => void] {
	const stored = localStorage.getItem(key);
	// The signal itself still has the old value right after a new one was set.
	let latest = stored === null ? defaultValue : (JSON.parse(stored) as T);
	const [value, setValue] = createSignal<T>(() => latest);

	return [
		value,
		(newValue): void => {
			if (newValue === latest) {
				return;
			}
			latest = newValue;

			// At once and not in an effect, which would come too late when the page is reloaded right after.
			localStorage.setItem(key, JSON.stringify(newValue));
			setValue(() => newValue);
		},
	];
}

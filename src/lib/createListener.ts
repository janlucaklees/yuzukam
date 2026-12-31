import { onCleanup } from 'solid-js';

/** Listens for as long as the component lives that calls it. */
export default function createListener<E extends Event>(
	target: EventTarget | undefined,
	type: string,
	listener: (event: E) => void,
): void {
	target?.addEventListener(type, listener as EventListener);
	onCleanup(() => target?.removeEventListener(type, listener as EventListener));
}

import type { JSX } from '@solidjs/web';
import { Errored, onSettled } from 'solid-js';

import { recall, remember } from '$lib/sessionMemory';

const LAST_RELOAD_KEY = 'lastErrorReload';
/** Milliseconds between two reloads, so that an error that stays doesn't have the page reload in a circle. */
const PAUSE = 60_000;

interface Props {
	children: JSX.Element;
}

/**
 * Loads the page anew after an error nothing else has caught. Solid would not update it any more, and nobody would
 * notice that a connection is lost.
 */
export default function ReloadOnError(props: Props): JSX.Element {
	return (
		<Errored fallback={(error) => <Reload error={error()} />}>
			{props.children}
		</Errored>
	);
}

function Reload(props: { error: unknown }): JSX.Element {
	onSettled(() => {
		console.error(props.error);

		const lastReload = recall(LAST_RELOAD_KEY);
		const elapsed =
			typeof lastReload === 'number' ? Date.now() - lastReload : PAUSE;
		// A clock that was set back must not make this longer.
		const wait = Math.min(Math.max(PAUSE - elapsed, 0), PAUSE);
		const timeout = setTimeout(() => {
			remember(LAST_RELOAD_KEY, Date.now());
			location.reload();
		}, wait);
		return () => clearTimeout(timeout);
	});

	return undefined;
}

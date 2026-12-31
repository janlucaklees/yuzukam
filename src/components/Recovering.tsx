import type { JSX } from '@solidjs/web';
import { Errored, onSettled } from 'solid-js';

/** Milliseconds before a broken part is built anew. */
const DELAY = 3_000;

interface Props {
	children: JSX.Element;
}

/**
 * Keeps an error in one part from stopping everything else, and builds that part anew. Without it, Solid would not
 * update the page any more after an error, and nobody would notice that a connection is lost.
 */
export default function Recovering(props: Props): JSX.Element {
	return (
		<Errored
			fallback={(error, reset) => <Broken error={error()} onRetry={reset} />}
		>
			{props.children}
		</Errored>
	);
}

function Broken(props: { error: unknown; onRetry: () => void }): JSX.Element {
	onSettled(() => {
		console.error(props.error);
		const timeout = setTimeout(() => props.onRetry(), DELAY);
		return () => clearTimeout(timeout);
	});

	return undefined;
}

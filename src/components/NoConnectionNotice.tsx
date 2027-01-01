import type { JSX } from '@solidjs/web';

import { m } from '$paraglide/messages';

import type { NetworkComparison } from '$types/transport';

interface Props {
	/** What the server guesses. It only words the advice. */
	network: NetworkComparison;
}

const HINTS: Record<NetworkComparison, () => string> = {
	same: () => m.no_connection_hint_same(),
	different: () => m.no_connection_hint_different(),
	unknown: () => m.no_connection_hint_unknown(),
};

export default function NoConnectionNotice(props: Props): JSX.Element {
	return (
		<div
			role="status"
			data-testid="no-connection"
			class="max-h-full max-w-md overflow-y-auto rounded-xl bg-yellow-200 px-4 py-3 text-center text-sm sm:text-base"
		>
			<div class="mb-1 text-lg sm:text-xl">{m.no_connection()}</div>
			<div data-testid="no-connection-hint">{HINTS[props.network]()}</div>
		</div>
	);
}

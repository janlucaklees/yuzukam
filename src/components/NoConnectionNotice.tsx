import type { JSX } from '@solidjs/web';

import { m } from '$paraglide/messages';

import type { NetworkComparison } from '$types/transport';

interface Props {
	/** What the server guesses. Missing when the camera has not even tried to connect. */
	network: NetworkComparison | undefined;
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
			<div class="mb-1 text-lg sm:text-xl">
				{props.network ? m.no_connection() : m.camera_not_ready()}
			</div>
			<div data-testid="no-connection-hint">
				{props.network ? HINTS[props.network]() : m.camera_not_ready_hint()}
			</div>
		</div>
	);
}

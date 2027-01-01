import type { JSX } from '@solidjs/web';

import { m } from '$paraglide/messages';

import type { NetworkComparison } from '$types/transport';

/**
 * Why there is no connection: what the server guesses about the networks, or that the camera has not
 * tried to connect, either never or not since the last connection was lost.
 */
export type Obstacle = NetworkComparison | 'not-ready' | 'gone';

interface Props {
	obstacle: Obstacle;
}

const TITLES: Record<Obstacle, () => string> = {
	same: () => m.no_connection(),
	different: () => m.no_connection(),
	unknown: () => m.no_connection(),
	'not-ready': () => m.camera_not_ready(),
	gone: () => m.camera_gone(),
};

const HINTS: Record<Obstacle, () => string> = {
	same: () => m.no_connection_hint_same(),
	different: () => m.no_connection_hint_different(),
	unknown: () => m.no_connection_hint_unknown(),
	'not-ready': () => m.camera_not_ready_hint(),
	gone: () => m.camera_gone_hint(),
};

export default function NoConnectionNotice(props: Props): JSX.Element {
	return (
		<div
			role="status"
			data-testid="no-connection"
			class="max-h-full max-w-md overflow-y-auto rounded-xl bg-yellow-200 px-4 py-3 text-center text-sm sm:text-base"
		>
			<div class="mb-1 text-lg sm:text-xl">{TITLES[props.obstacle]()}</div>
			<div data-testid="no-connection-hint">{HINTS[props.obstacle]()}</div>
		</div>
	);
}

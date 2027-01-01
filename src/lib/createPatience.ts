import {
	createEffect,
	createMemo,
	createSignal,
	type Accessor,
} from 'solid-js';

/** How long there has been no connection: as usual, longer than usual, or so long that something is in the way. */
type Patience = 'usual' | 'slow' | 'over';

// In milliseconds. In the same network, a connection takes less than a second.
const SLOW_AFTER = 5_000;
const OVER_AFTER = 15_000;

/**
 * Counts from now, and from each loss of the connection. The state alone does not tell: Chromium may never say that a
 * connection has failed, and the camera starts over again and again, which makes each attempt look like the first.
 */
export default function createPatience(
	state: Accessor<RTCPeerConnectionState | undefined>,
): Accessor<Patience> {
	const [patience, setPatience] = createSignal<Patience>('usual');
	const isConnected = createMemo(() => state() === 'connected');

	createEffect(isConnected, (isConnected) => {
		setPatience('usual');
		if (isConnected) {
			return;
		}

		const timers = [
			setTimeout(() => setPatience('slow'), SLOW_AFTER),
			setTimeout(() => setPatience('over'), OVER_AFTER),
		];
		return () => timers.forEach((timer) => clearTimeout(timer));
	});

	return patience;
}

import type { JSX } from '@solidjs/web';
import { Match, Switch } from 'solid-js';

interface Props {
	state: RTCPeerConnectionState | undefined;
}

const LOST: (RTCPeerConnectionState | undefined)[] = [
	'failed',
	'disconnected',
	'closed',
];

export default function ConnectionStateIndicator(props: Props): JSX.Element {
	return (
		<Switch
			fallback={
				<span data-testid="connection-pending" class="relative flex size-3">
					<span class="absolute inline-flex size-3 animate-ping rounded-full bg-blue-600 opacity-75" />
					<span class="relative inline-flex size-3 rounded-full bg-blue-500" />
				</span>
			}
		>
			<Match when={props.state === 'connected'}>
				<div
					data-testid="connection-connected"
					class="size-3 rounded-full bg-green-600"
				/>
			</Match>
			<Match when={LOST.includes(props.state)}>
				<div
					data-testid="connection-lost"
					class="size-3 animate-bounce rounded-full bg-red-600"
				/>
			</Match>
		</Switch>
	);
}

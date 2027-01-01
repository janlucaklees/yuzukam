import type { JSX } from '@solidjs/web';
import {
	createEffect,
	createMemo,
	createSignal,
	onCleanup,
	onSettled,
	untrack,
	useContext,
} from 'solid-js';

import { DetailsContext, PeersContext, SocketContext } from '../contexts';

import { m } from '$paraglide/messages';

import type { Peer } from '$types/Peer';

import createPatience from '$lib/createPatience';
import PeerConnectionHandler from '$lib/PeerConnectionHandler';

import ConnectionStateIndicator from '$components/ConnectionStateIndicator';

interface Props {
	/** Always the same device. */
	peer: Peer;
	stream: MediaStream;
}

// How long to wait for a connection, in milliseconds, before starting over. One that is interrupted
// often recovers by itself.
const PATIENCE = {
	failed: 0,
	disconnected: 5_000,
	starting: 15_000,
};

function toPhase(
	state: RTCPeerConnectionState | undefined,
): keyof typeof PATIENCE {
	return state === 'failed' || state === 'disconnected' ? state : 'starting';
}

export default function Transmitter(props: Props): JSX.Element {
	const socket = useContext(SocketContext);
	const peers = useContext(PeersContext);
	const ownDetails = useContext(DetailsContext);

	const uuid = untrack(() => props.peer.uuid);

	const [connectionState, setConnectionState] =
		createSignal<RTCPeerConnectionState>();
	const patience = createPatience(connectionState);
	const [restartCount, setRestartCount] = createSignal(0);
	// The other device reports its battery all the time. That must not start the wait below anew.
	const isReachable = createMemo(() => props.peer.isReachable);

	const channel = socket.createChannel(uuid);
	onCleanup(() => channel.close());
	const connection = new PeerConnectionHandler(channel, untrack(ownDetails));
	onCleanup(() => connection.close());

	connection.on('details', (details) => peers.update(uuid, { details }));
	connection.on('connectionstatechange', (newState) =>
		setConnectionState(newState),
	);
	connection.setToTransmit(untrack(() => props.stream));
	onSettled(() => void connection.call());

	createEffect(ownDetails, (details) => connection.setDetails(details), {
		defer: true,
	});

	// Takes over a stream that replaces the first one, without the monitor having to reconnect.
	createEffect(
		() => props.stream,
		(stream) => connection.replaceStream(stream),
		{ defer: true },
	);

	// The camera is the one to start over, for both sides. A monitor that can't be reached either is gone;
	// it says so itself when it is back.
	createEffect(
		() => ({
			state: connectionState(),
			isReachable: isReachable(),
			// Starting over again does not have to change the state, but it does start a new wait.
			restartCount: restartCount(),
		}),
		({ state, isReachable }) => {
			if (state === 'connected') {
				return;
			}

			if (!isReachable) {
				peers.delete(uuid);
				return;
			}

			const timeout = setTimeout(startOver, PATIENCE[toPhase(state)]);
			return () => clearTimeout(timeout);
		},
	);

	function startOver(): void {
		setRestartCount((count) => count + 1);
		connection.restart(props.stream);
	}

	function describe(): string {
		if (patience() === 'over') {
			return m.no_connection_to_monitor();
		}

		if (patience() === 'slow') {
			return m.connecting_slowly();
		}

		return props.peer.details
			? m.watching({ name: props.peer.details.name })
			: m.connecting();
	}

	return (
		<div
			data-testid={`watching-monitor-${uuid}`}
			class="flex items-center gap-2 rounded-lg bg-yellow-200 px-3 py-1 text-sm flat:rounded-full flat:pr-3 flat:pl-2 flat:text-xs"
		>
			<ConnectionStateIndicator state={connectionState()} />

			{describe()}
		</div>
	);
}

<script lang="ts">
	import { onMount, getContext } from 'svelte';
	import type { SvelteMap } from 'svelte/reactivity';
	import type { Readable } from 'svelte/store';

	import { m } from '$paraglide/messages';

	import type { ConnectionState } from '$types/ConnectionState';
	import type { DeviceDetails } from '$types/DeviceDetails';
	import type { Peer } from '$types/Peer';

	import type SignalingSocket from '$lib/SignalingSocket';
	import PeerConnectionHandler from '$lib/PeerConnectionHandler';
	import type SignalingChannel from '$lib/SignalingChannel';

	import ConnectionStateIndicator from '$components/ConnectionStateIndicator.svelte';

	//
	// Props
	interface Props {
		peer: Peer;
		stream: MediaStream;
	}
	let { peer, stream }: Props = $props();

	//
	// Context
	const socket: SignalingSocket = getContext('socket');
	const peers: SvelteMap<string, Peer> = getContext('peers');
	const ownDetails: Readable<DeviceDetails> = getContext('details');

	//
	// Constants
	// How long to wait for a connection, in milliseconds, before starting over. One that is interrupted
	// often recovers by itself.
	const PATIENCE = {
		failed: 0,
		disconnected: 5_000,
		starting: 15_000,
		// Sometimes neither browser can tell the route although it is at home, and the next connection is fine.
		// Not at once: the other device may still be saying that it refuses this one.
		refusedOnce: 1_000,
		// The other device may be back in the home network by then.
		refused: 30_000,
	};

	//
	// Globals
	let channel: SignalingChannel | undefined;
	let connection: PeerConnectionHandler | undefined;
	let connectionState: ConnectionState | undefined = $state();
	/** Stays until there is a connection that is not refused. */
	let isRefused = $state(false);
	/** How many connections in a row were refused. */
	let refusals = $state(0);
	let restartCount = $state(0);
	const isReachable = $derived(peer.isReachable);

	onMount(() => {
		channel = socket.createChannel(peer.uuid);
		connection = new PeerConnectionHandler(channel, $ownDetails);
		connection.setToTransmit(stream);
		void connection.call();

		connection.on('details', (details) => {
			const known = peers.get(peer.uuid);
			if (known) {
				peers.set(peer.uuid, { ...known, details });
			}
		});

		connection.on('connectionstatechange', (newState) => {
			// Both devices refuse a connection, so it can be said twice of the same one.
			if (newState === 'refused' && connectionState !== 'refused') {
				refusals++;
			} else if (newState === 'connected') {
				refusals = 0;
			}
			connectionState = newState;
			isRefused =
				newState === 'refused' || (isRefused && newState !== 'connected');
		});

		// Not in an onDestroy: that takes effect only after everything above it has run, and an effect that
		// deletes the peer removes this component before.
		return (): void => {
			connection?.close();
			channel?.close();
		};
	});

	$effect(() => connection?.setDetails($ownDetails));

	// Takes over a stream that replaces the first one, without the monitor having to reconnect.
	$effect(() => {
		connection?.replaceStream(stream);
	});

	// The camera is the one to start over, for both sides. A monitor that can't be reached either is gone;
	// it says so itself when it is back.
	$effect(() => {
		if (connectionState === 'connected') {
			return;
		}

		if (!isReachable) {
			peers.delete(peer.uuid);
			return;
		}

		const timeout = setTimeout(startOver, PATIENCE[toPhase(connectionState)]);
		// Starting over again does not have to change the state, but it does start a new wait.
		void restartCount;

		return (): void => clearTimeout(timeout);
	});

	function toPhase(state: ConnectionState | undefined): keyof typeof PATIENCE {
		if (state === 'refused') {
			return refusals === 1 ? 'refusedOnce' : 'refused';
		}

		return state === 'failed' || state === 'disconnected' ? state : 'starting';
	}

	function startOver(): void {
		restartCount++;
		connection?.restart(stream);
	}
</script>

<div
	data-testid="watching-monitor-{peer.uuid}"
	class="monitor flex items-center gap-2 bg-yellow-200"
>
	<ConnectionStateIndicator state={connectionState} />

	{#if isRefused}
		<span data-testid="route-refused" role="alert">{m.route_refused()}</span>
	{:else}
		{peer.details ? m.watching({ name: peer.details.name }) : m.connecting()}
	{/if}
</div>

<style>
	@reference 'tailwindcss';

	.monitor {
		@apply rounded-lg px-3 py-1 text-sm;
	}

	@media screen and (orientation: landscape) and (max-height: 768px) {
		.monitor {
			@apply rounded-full py-1 pr-3 pl-2 text-xs;
		}
	}
</style>

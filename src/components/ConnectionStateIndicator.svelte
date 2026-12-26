<script lang="ts">
	import type { ConnectionState } from '$lib/PeerConnectionHandler';

	interface Props {
		state: ConnectionState | undefined;
	}

	let { state }: Props = $props();
</script>

{#if state === 'connected'}
	<div
		data-testid="connection-connected"
		class="size-3 rounded-full bg-green-600"
	></div>
{:else if state === 'failed' || state === 'disconnected' || state === 'closed' || state === 'refused'}
	<div
		data-testid="connection-lost"
		class="size-3 animate-bounce rounded-full bg-red-600"
	></div>
{:else}
	<span data-testid="connection-pending" class="relative flex size-3">
		<span
			class="absolute inline-flex size-3 animate-ping rounded-full bg-blue-600 opacity-75"
		></span>
		<span class="relative inline-flex size-3 rounded-full bg-blue-500"></span>
	</span>
{/if}

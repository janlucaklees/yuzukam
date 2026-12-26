<script lang="ts">
	import { getContext } from 'svelte';
	import type { SvelteMap } from 'svelte/reactivity';
	import { m } from '$paraglide/messages';
	import type { Peer } from '$types/Peer';
	import pickLine from '$lib/pickLine';
	import filterPeersByType from '$lib/filterPeersByType';
	import Message from '$components/Message.svelte';

	const { children } = $props();

	const peers: SvelteMap<string, Peer> = getContext('peers');
	const cameras = $derived(filterPeersByType(peers, 'camera'));
</script>

{#if cameras.length > 0}
	{@render children()}
{:else}
	<Message
		testId="message-no-camera"
		imageSource="yuzu_searching.png"
		message={pickLine(m.no_camera())}
		hint={m.no_camera_hint({ button: m.family_add() })}
	/>
{/if}

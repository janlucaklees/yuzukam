<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '$paraglide/messages';
	import Message from '$components/Message.svelte';
	import pickLine from '$lib/pickLine';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
	let isOnline: boolean = $state(window.navigator.onLine);

	window.addEventListener('online', () => {
		isOnline = true;
	});

	window.addEventListener('offline', () => {
		isOnline = false;
	});
</script>

{#if isOnline}
	{@render children()}
{:else}
	<Message
		testId="message-offline"
		imageSource="yuzu_disconnected.png"
		message={pickLine(m.offline())}
		hint={m.offline_hint()}
	/>
{/if}

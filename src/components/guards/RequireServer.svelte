<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import { m } from '$paraglide/messages';

	import { reachServer, server } from '$stores/server';

	import pickLine from '$lib/pickLine';

	import Message from '$components/Message.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	const RETRY_INTERVAL = 5000;

	onMount(() => {
		void reachServer();
	});

	// Nobody can do anything about this on this device, so go on by itself once it is over.
	$effect(() => {
		if ($server !== 'unreachable') {
			return;
		}

		const interval = setInterval(() => void reachServer(), RETRY_INTERVAL);
		return (): void => clearInterval(interval);
	});
</script>

{#if $server === 'reached'}
	{@render children()}
{:else if $server === 'unreachable'}
	<Message
		testId="message-server-unreachable"
		imageSource="yuzu_searching.png"
		message={pickLine(m.server_unreachable())}
		hint={m.server_unreachable_hint()}
	/>
{/if}

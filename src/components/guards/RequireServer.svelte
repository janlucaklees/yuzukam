<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import { reachServer, server } from '$stores/server';

	import pickOne from '$lib/pickOne';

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
		message={pickOne([
			'Knock, knock! Is the server home?',
			'Hellooo, server? Where are you?',
			'Hmm... the server is hiding from me!'
		])}
		hint="Yuzukam’s server does not answer. Please check your internet connection. I keep trying."
	/>
{/if}

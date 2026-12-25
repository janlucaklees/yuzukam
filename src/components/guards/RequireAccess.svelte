<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import { access, checkAccess } from '$stores/access';

	import pickOne from '$lib/pickOne';

	import Message from '$components/Message.svelte';
	import PinEntry from '$components/PinEntry.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	const RETRY_INTERVAL = 5000;

	onMount(() => {
		void checkAccess();
	});

	// Nobody can do anything about this on this device, so go on by itself once it is over.
	$effect(() => {
		if ($access !== 'unreachable') {
			return;
		}

		const interval = setInterval(() => void checkAccess(), RETRY_INTERVAL);
		return (): void => clearInterval(interval);
	});
</script>

{#if $access === 'granted'}
	{@render children()}
{:else if $access === 'pin-required'}
	<PinEntry />
{:else if $access === 'unreachable'}
	<Message
		testId="message-server-unreachable"
		imageSource="yuzu_searching.png"
		message={pickOne([
			'Knock, knock! Is the server home?',
			'Hellooo, server? Where are you?',
			'Hmm... the server is hiding from me!'
		])}
		hint="Yuzukam’s server does not answer. Please check that it is running. I keep trying."
	/>
{/if}

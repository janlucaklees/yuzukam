<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import { access, checkAccess } from '$stores/access';
	import { MIN_PIN_LENGTH } from '$types/Access';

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

	// Nobody can do anything about these on this device, so go on by itself once they are over.
	$effect(() => {
		if ($access !== 'unreachable' && $access !== 'pin-not-set') {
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
{:else if $access === 'pin-not-set'}
	<Message
		testId="message-pin-not-set"
		imageSource="yuzu_confused.png"
		message={pickOne([
			'Hmm... nobody told me the secret PIN yet!',
			'Uhm... what is our secret PIN?',
			'I can’t let anyone in without a secret PIN!'
		])}
		hint="Set YUZUKAM_PIN to at least {MIN_PIN_LENGTH} characters in the environment of your Yuzukam server and restart it. This page then goes on by itself."
	/>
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

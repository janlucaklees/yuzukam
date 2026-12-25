<script lang="ts">
	import type { Snippet } from 'svelte';

	import pickOne from '$lib/pickOne';

	import Message from '$components/Message.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

{#if window.isSecureContext}
	{@render children()}
{:else}
	<!-- Without it, browsers give a page neither the camera nor any means to encrypt. -->
	<Message
		testId="message-insecure"
		imageSource="yuzu_covering_eyes.png"
		message={pickOne([
			'Eek! Anyone could peek in here!',
			'Psst... this way is not safe for me!',
			'I only come in through the safe door!'
		])}
		hint="Please open Yuzukam with https:// at the beginning of the address."
	/>
{/if}

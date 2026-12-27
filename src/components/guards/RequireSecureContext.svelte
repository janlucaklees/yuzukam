<script lang="ts">
	import type { Snippet } from 'svelte';

	import { m } from '$paraglide/messages';

	import pickLine from '$lib/pickLine';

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
		message={pickLine(m.insecure())}
		hint={m.insecure_hint()}
	/>
{/if}

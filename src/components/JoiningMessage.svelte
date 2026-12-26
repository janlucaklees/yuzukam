<script lang="ts">
	import { m } from '$paraglide/messages';

	import Message from '$components/Message.svelte';
	import PairingSign from '$components/PairingSign.svelte';

	interface Props {
		/** Known once the other device has answered. */
		sign: string | undefined;
	}

	let { sign }: Props = $props();
</script>

<Message
	testId="family-joining"
	imageSource="yuzu_searching.png"
	message={m.family_joining()}
	hint={sign ? m.family_joining_compare() : m.family_joining_hint()}
>
	{#if sign}
		<div class="mb-6">
			<PairingSign {sign} />
		</div>
	{/if}
</Message>

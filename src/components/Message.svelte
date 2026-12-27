<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		imageSource?: string;
		message: string;
		hint: string;
		testId?: string;
		/** Shown between the message and the hint. */
		children?: Snippet;
	}

	let { imageSource, message, hint, testId, children }: Props = $props();
</script>

<div
	data-testid={testId}
	class="mx-auto flex h-svh max-w-3xl flex-col items-center justify-center px-4 pt-4 pb-10"
>
	{#if imageSource}
		<img src="/{imageSource}" alt="" class="-mb-4 max-h-56 min-h-0" />
	{/if}
	<div data-testid="message-text" class="mb-6 text-center text-2xl">
		{message}
	</div>
	{@render children?.()}
	<div
		data-testid="message-hint"
		class="rounded-xl bg-yellow-200 px-4 py-3 text-center"
	>
		{hint}
	</div>
</div>

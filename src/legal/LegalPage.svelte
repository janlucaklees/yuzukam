<script lang="ts">
	import type { Snippet } from 'svelte';

	import { m } from '$paraglide/messages';

	import LegalLinks from './LegalLinks.svelte';

	interface Props {
		title: string;
		testId: string;
		children: Snippet;
	}

	let { title, testId, children }: Props = $props();

	// Opened from the settings, the page has a tab of its own, and there is nothing to go back to. A link to
	// the app would start it a second time on this device, and take over from the one that films.
	const canGoBack = history.length > 1;
</script>

<svelte:head>
	<title>{title} – Yuzukam</title>
</svelte:head>

<main data-testid={testId} class="legal mx-auto max-w-2xl px-4 py-6">
	{#if canGoBack}
		<button
			type="button"
			data-testid="legal-back"
			onclick={() => history.back()}
			class="mb-4 cursor-pointer underline outline-gray-800 focus-visible:outline-4"
		>
			{m.back()}
		</button>
	{/if}

	<h1>{title}</h1>
	{@render children()}

	<div class="mt-10"><LegalLinks /></div>
</main>

<style>
	@reference 'tailwindcss';

	/* Long texts to be read, so not in the playful font of the app. */
	.legal {
		@apply leading-relaxed;
		font-family: system-ui, sans-serif;
	}

	.legal :global(h1) {
		@apply mb-4 text-3xl font-bold;
	}

	.legal :global(h2) {
		@apply mt-8 mb-2 text-xl font-bold;
	}

	.legal :global(p) {
		@apply my-3;
	}

	.legal :global(ul) {
		@apply my-3 list-disc pl-6;
	}

	.legal :global(li) {
		@apply my-1;
	}

	.legal :global(a) {
		@apply underline;
	}

	.legal :global(.notice) {
		@apply my-4 rounded-xl bg-yellow-200 px-4 py-3;
	}
</style>

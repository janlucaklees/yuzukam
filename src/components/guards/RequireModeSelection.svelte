<script lang="ts">
	import type { Snippet } from 'svelte';

	import { type } from '$stores/type';

	import ModeSelection from '$components/ModeSelection.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

{#if $type === null}
	<ModeSelection onSelect={(mode) => type.set(mode)} />
{:else}
	{@render children()}
{/if}

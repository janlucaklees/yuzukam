<script lang="ts">
	import type { Snippet } from 'svelte';

	import { getDevice, type Device } from '$lib/family/device';

	interface Props {
		children: Snippet<[device: Device]>;
	}

	let { children }: Props = $props();
</script>

<!-- Takes a blink. -->
{#await getDevice() then device}
	{@render children(device)}
{/await}

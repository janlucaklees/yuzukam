<script lang="ts">
	import type { Component } from 'svelte';

	interface Props {
		iconEnabled: Component;
		iconDisabled: Component;
		isEnabled: boolean;
		onToggle: (isEnabled: boolean) => void;
		size?: number;
		class?: string;
		testId?: string;
	}

	let {
		class: clazz = '',
		iconEnabled,
		iconDisabled,
		isEnabled,
		onToggle,
		size = 24,
		testId,
	}: Props = $props();

	const SvelteComponent = $derived(isEnabled ? iconEnabled : iconDisabled);
</script>

<button
	type="button"
	data-testid={testId}
	aria-pressed={isEnabled}
	onclick={() => onToggle(!isEnabled)}
	class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-yellow-200 {clazz}"
>
	<SvelteComponent {size} />
</button>

<style>
</style>

<script lang="ts">
	interface Props {
		testId: string;
		label: string;
		description?: string;
		onclick: () => void;
	}

	let { testId, label, description, onclick }: Props = $props();
</script>

<button
	type="button"
	data-testid={testId}
	{onclick}
	class="flex cursor-pointer flex-col items-center justify-center rounded-xl bg-yellow-300 px-4 py-3 text-center outline-offset-2 outline-gray-800 hover:bg-yellow-400 focus-visible:outline-4"
>
	<span class="text-2xl text-balance">{label}</span>
	{#if description}
		<span class="text-balance">{description}</span>
	{/if}
</button>

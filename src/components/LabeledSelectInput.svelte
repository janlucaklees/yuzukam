<script lang="ts">
	interface Props {
		value: string | null;
		label: string;
		/** Shown as long as the value is `null`. */
		placeholder?: string;
		options: { value: string; label: string }[];

		labelClass: string | undefined;
		testId?: string;
	}

	let {
		value = $bindable(),
		label,
		placeholder,
		options,
		labelClass,
		testId,
	}: Props = $props();
</script>

<label
	class="flex min-w-0 overflow-clip max-[400px]:flex-col rounded-lg bg-white outline-yellow-400 focus-within:outline-4"
>
	<div class="shrink-0 bg-yellow-200 py-2 pr-2 pl-4 {labelClass}">{label}</div>
	<select
		data-testid={testId}
		class="mr-4 min-w-0 grow cursor-pointer px-4 py-2 focus:outline-none"
		bind:value
	>
		{#if value === null}
			<option value={null} disabled hidden>{placeholder}</option>
		{/if}
		{#each options as option (option.value)}
			<option value={option.value}>
				{option.label}
			</option>
		{/each}
	</select>
</label>

<script lang="ts">
	interface Props {
		value: string;
		label: string;

		labelClass: string | undefined;
		testId?: string;
		maxLength?: number;
	}

	let {
		value = $bindable(),
		label,
		labelClass,
		testId,
		maxLength,
	}: Props = $props();
</script>

<label
	class="flex min-w-0 overflow-clip max-[400px]:flex-col rounded-lg bg-white outline-yellow-400 focus-within:outline-4"
>
	<div class="shrink-0 bg-yellow-200 py-2 pr-2 pl-4 {labelClass}">{label}</div>
	<input
		data-testid={testId}
		type="text"
		class="min-w-0 shrink px-4 py-2 focus:outline-none"
		maxlength={maxLength}
		bind:value
	/>
</label>

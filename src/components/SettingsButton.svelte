<script lang="ts">
	interface Props {
		testId: string;
		label: string;
		onclick: () => void;
	}

	let { testId, label, onclick }: Props = $props();
</script>

<button
	type="button"
	data-testid={testId}
	{onclick}
	class="cursor-pointer rounded-lg bg-yellow-200 px-4 py-2 outline-yellow-400 hover:bg-yellow-300 focus-visible:outline-4"
>
	{label}
</button>

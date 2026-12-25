<script lang="ts">
	import type { ClientType } from '$types/ClientMetadata';

	import pickOne from '$lib/pickOne';

	import Message from '$components/Message.svelte';

	interface Props {
		onSelect: (mode: ClientType) => void;
	}

	let { onSelect }: Props = $props();

	const options: { mode: ClientType; label: string; description: string }[] = [
		{
			mode: 'camera',
			label: 'With the baby',
			description: 'I film and listen.'
		},
		{
			mode: 'monitor',
			label: 'With me',
			description: 'I show you your little one.'
		}
	];
</script>

<Message
	testId="mode-selection"
	imageSource="yuzu_confused.png"
	message={pickOne([
		'Where do I stay? With your little one, or with you?',
		'Hmm... do I stay with the baby, or with you?',
		'Ooh, a new friend! Who do I stay with?'
	])}
	hint="You can always change this in the settings."
>
	<div class="mb-6 grid w-full max-w-lg shrink-0 grid-cols-2 gap-4">
		{#each options as { mode, label, description } (mode)}
			<button
				type="button"
				data-testid="mode-selection-{mode}"
				onclick={() => onSelect(mode)}
				class="flex cursor-pointer flex-col items-center rounded-xl bg-yellow-300 px-4 py-3 outline-offset-2 outline-gray-800 hover:bg-yellow-400 focus-visible:outline-4"
			>
				<span class="text-2xl">{label}</span>
				<span class="text-balance">{description}</span>
			</button>
		{/each}
	</div>
</Message>

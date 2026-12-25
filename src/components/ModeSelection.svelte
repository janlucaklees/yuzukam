<script lang="ts">
	import { m } from '$paraglide/messages';

	import type { ClientType } from '$types/ClientMetadata';

	import pickLine from '$lib/pickLine';

	import Message from '$components/Message.svelte';

	interface Props {
		onSelect: (mode: ClientType) => void;
	}

	let { onSelect }: Props = $props();

	const options: { mode: ClientType; label: string; description: string }[] = $derived([
		{
			mode: 'camera',
			label: m.mode_camera(),
			description: m.mode_camera_description()
		},
		{
			mode: 'monitor',
			label: m.mode_monitor(),
			description: m.mode_monitor_description()
		}
	]);
</script>

<Message
	testId="mode-selection"
	imageSource="yuzu_confused.png"
	message={pickLine(m.mode_question())}
	hint={m.mode_hint()}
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

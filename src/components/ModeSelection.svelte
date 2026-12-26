<script lang="ts">
	import { m } from '$paraglide/messages';

	import type { ClientType } from '$types/ClientType';

	import pickLine from '$lib/pickLine';

	import Message from '$components/Message.svelte';
	import MessageButton from '$components/MessageButton.svelte';

	interface Props {
		onSelect: (mode: ClientType) => void;
	}

	let { onSelect }: Props = $props();

	const options: { mode: ClientType; label: string; description: string }[] =
		$derived([
			{
				mode: 'camera',
				label: m.mode_camera(),
				description: m.mode_camera_description(),
			},
			{
				mode: 'monitor',
				label: m.mode_monitor(),
				description: m.mode_monitor_description(),
			},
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
			<MessageButton
				testId="mode-selection-{mode}"
				{label}
				{description}
				onclick={() => onSelect(mode)}
			/>
		{/each}
	</div>
</Message>

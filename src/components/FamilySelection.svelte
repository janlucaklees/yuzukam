<script lang="ts">
	import pickOne from '$lib/pickOne';

	import Message from '$components/Message.svelte';
	import MessageButton from '$components/MessageButton.svelte';

	interface Props {
		onStart: () => void;
		onJoin: () => void;
	}

	let { onStart, onJoin }: Props = $props();
</script>

<Message
	testId="family-selection"
	imageSource="yuzu_confused.png"
	message={pickOne([
		'Hi! Am I your first Yuzukam?',
		'Hello there! Are there others like me?',
		'Ooh, a new home! Is somebody here already?'
	])}
	hint="Only devices of the same family see each other. You pair each device once."
>
	<div class="mb-6 grid w-full max-w-lg shrink-0 grid-cols-2 gap-4">
		<MessageButton
			testId="family-start"
			label="I’m the first"
			description="I start a new family."
			onclick={onStart}
		/>
		<MessageButton
			testId="family-join"
			label="There are others"
			description="I join them with a code."
			onclick={onJoin}
		/>
	</div>
</Message>

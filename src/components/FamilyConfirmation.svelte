<script lang="ts">
	import pickOne from '$lib/pickOne';

	import Message from '$components/Message.svelte';
	import MessageButton from '$components/MessageButton.svelte';

	interface Props {
		/** Whether the device would leave another family for this one. */
		isInFamily: boolean;
		onAccept: () => void;
		onDecline: () => void;
	}

	let { isInFamily, onAccept, onDecline }: Props = $props();
</script>

<Message
	testId="family-confirmation"
	imageSource="yuzu_confused.png"
	message={isInFamily
		? 'Huh? Do I move to another family?'
		: pickOne(['Ooh! Is this my new family?', 'Do I belong to you now?'])}
	hint={isInFamily
		? 'I would leave my family for the one of this link. Only say yes if the link is yours: they can see and hear what I film.'
		: 'Only say yes if the link is yours: everyone in the family can see and hear what I film.'}
>
	<div class="mb-6 grid w-full max-w-lg shrink-0 grid-cols-2 gap-4">
		<MessageButton testId="family-accept" label="Yes, join" onclick={onAccept} />
		<MessageButton testId="family-decline" label="No" onclick={onDecline} />
	</div>
</Message>

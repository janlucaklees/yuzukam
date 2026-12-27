<script lang="ts">
	import { m } from '$paraglide/messages';

	import pickLine from '$lib/pickLine';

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
	message={pickLine(isInFamily ? m.family_move() : m.family_confirm())}
	hint={isInFamily ? m.family_move_hint() : m.family_confirm_hint()}
>
	<div class="mb-6 grid w-full max-w-lg shrink-0 grid-cols-2 gap-4">
		<MessageButton
			testId="family-accept"
			label={m.family_accept()}
			onclick={onAccept}
		/>
		<MessageButton
			testId="family-decline"
			label={m.family_decline()}
			onclick={onDecline}
		/>
	</div>
</Message>

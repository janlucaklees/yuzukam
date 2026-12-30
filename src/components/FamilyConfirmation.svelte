<script lang="ts">
	import { onMount } from 'svelte';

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

	/** Milliseconds the question has to be in front of someone before a yes counts. */
	const TIME_TO_READ = 1_000;

	// Any page can bring up this question, and time it so that a click meant for something else lands here.
	let isReady = $state(false);
	let timeout: ReturnType<typeof setTimeout> | undefined;

	onMount(() => {
		startOver();
		return stop;
	});

	function stop(): void {
		clearTimeout(timeout);
		timeout = undefined;
		isReady = false;
	}

	function start(): void {
		timeout ??= setTimeout(() => (isReady = true), TIME_TO_READ);
	}

	function startOver(): void {
		stop();
		if (document.visibilityState === 'visible' && document.hasFocus()) {
			start();
		}
	}

	function accept(): void {
		if (isReady) {
			onAccept();
		} else {
			// Someone is there, even if the browser never says that the page has the focus.
			start();
		}
	}

	/** A key that is held down presses the button again and again. */
	function ignoreHeldKey(event: KeyboardEvent): void {
		if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
			event.preventDefault();
		}
	}
</script>

<svelte:window onfocus={startOver} onblur={stop} onkeydown={ignoreHeldKey} />
<svelte:document onvisibilitychange={startOver} />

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
			{isReady}
			onclick={accept}
		/>
		<MessageButton
			testId="family-decline"
			label={m.family_decline()}
			onclick={onDecline}
		/>
	</div>
</Message>

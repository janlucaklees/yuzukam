<script lang="ts">
	import pickOne from '$lib/pickOne';

	import { signIn } from '$stores/access';

	import Message from '$components/Message.svelte';

	// Far more than anyone types, and still within what the server reads.
	const MAX_LENGTH = 1000;

	let pin = $state('');
	let problem: string | undefined = $state();
	let isChecking = $state(false);
	let secondsLeft = $state(0);
	let input: HTMLInputElement | undefined = $state();

	$effect(() => {
		if (secondsLeft === 0) {
			return;
		}

		const timeout = setTimeout(() => secondsLeft--, 1000);
		return (): void => clearTimeout(timeout);
	});

	async function onsubmit(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (isChecking || secondsLeft > 0) {
			return;
		}

		isChecking = true;
		problem = undefined;
		const answer = await signIn(pin);
		isChecking = false;

		if (answer === 'granted') {
			return;
		}

		if (answer === 'unreachable') {
			problem = 'The server does not answer. Please try again.';
			return;
		}

		secondsLeft = answer.waitSeconds;
		if (answer.reason === 'wrong-pin') {
			pin = '';
			input?.focus();
		}
		problem =
			answer.reason === 'wrong-pin'
				? 'That’s not the PIN.'
				: 'Too many wrong PINs. I need a break.';
	}
</script>

<Message
	testId="pin-entry"
	imageSource="yuzu_covering_eyes.png"
	message={pickOne([
		'Psst... what’s the secret PIN?',
		'Who’s there? Tell me the secret PIN!',
		'I’m not peeking! What’s the PIN?'
	])}
	hint="It’s the PIN you set on your Yuzukam server. I’ll remember this device."
>
	<form {onsubmit} class="mb-6 flex w-full max-w-sm shrink-0 flex-col gap-3">
		<!-- Password managers store a password under a name. -->
		<input type="text" name="username" autocomplete="username" value="Yuzukam" readonly hidden />
		<div class="flex gap-3">
			<input
				bind:this={input}
				bind:value={pin}
				data-testid="pin-input"
				type="password"
				name="password"
				autocomplete="current-password"
				aria-label="PIN"
				aria-describedby="pin-problem"
				placeholder="PIN"
				maxlength={MAX_LENGTH}
				required
				class="min-w-0 grow rounded-xl border-2 border-yellow-300 bg-white px-4 py-3 text-xl outline-yellow-400 focus:outline-4"
			/>
			<button
				type="submit"
				data-testid="pin-submit"
				disabled={isChecking || secondsLeft > 0}
				class="shrink-0 cursor-pointer rounded-xl bg-yellow-300 px-4 py-3 text-xl outline-offset-2 outline-gray-800 hover:bg-yellow-400 focus-visible:outline-4 disabled:cursor-default disabled:opacity-50"
			>
				Let me in
			</button>
		</div>
		<div class="text-center text-red-800">
			<span id="pin-problem" data-testid="pin-problem" role="alert">{problem ?? ''}</span>
			{#if secondsLeft > 0}
				<!-- Not part of the alert, or a screen reader would read out every second. -->
				<span data-testid="pin-wait">Next try in {secondsLeft} seconds.</span>
			{/if}
		</div>
	</form>
</Message>

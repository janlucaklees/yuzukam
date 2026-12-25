<script lang="ts">
	import pickLine from '$lib/pickLine';

	import { m } from '$paraglide/messages';

	import { signIn } from '$stores/access';

	import Message from '$components/Message.svelte';

	// Far more than anyone types, and still within what the server reads.
	const MAX_LENGTH = 1000;

	let pin = $state('');
	let problem: (() => string) | undefined = $state();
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
			problem = m.pin_no_answer;
			return;
		}

		secondsLeft = answer.waitSeconds;
		if (answer.reason === 'wrong-pin') {
			pin = '';
			input?.focus();
		}
		problem = answer.reason === 'wrong-pin' ? m.pin_wrong : m.pin_too_many_attempts;
	}
</script>

<Message
	testId="pin-entry"
	imageSource="yuzu_covering_eyes.png"
	message={pickLine(m.pin_question())}
	hint={m.pin_hint()}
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
				aria-label={m.pin_label()}
				aria-describedby="pin-problem"
				placeholder={m.pin_label()}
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
				{m.pin_submit()}
			</button>
		</div>
		<div class="text-center text-red-800">
			<span id="pin-problem" data-testid="pin-problem" role="alert">{problem?.()}</span>
			{#if secondsLeft > 0}
				<!-- Not part of the alert, or a screen reader would read out every second. -->
				<span data-testid="pin-wait">{m.pin_wait({ seconds: secondsLeft })}</span>
			{/if}
		</div>
	</form>
</Message>

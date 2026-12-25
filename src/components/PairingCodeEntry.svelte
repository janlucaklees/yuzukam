<script lang="ts">
	import { formatPairingCode, parsePairingCode } from '$lib/family/pairingCode';
	import pickOne from '$lib/pickOne';

	import Message from '$components/Message.svelte';

	interface Props {
		/** Whether nobody answered to the last code. */
		hasFailed: boolean;
		onSubmit: (code: string) => void;
		onBack: () => void;
	}

	let { hasFailed, onSubmit, onBack }: Props = $props();

	// More than a code has, for the ways people write it.
	const MAX_LENGTH = 40;
	const EXAMPLE = formatPairingCode('ABCDEFGH');

	let input = $state('');
	// svelte-ignore state_referenced_locally
	let problem = $state(
		hasFailed ? 'Nobody answers to this code. Is it still open on the other device?' : ''
	);

	function onsubmit(event: SubmitEvent): void {
		event.preventDefault();

		const code = parsePairingCode(input);
		if (code === null) {
			problem = 'That’s not a code. It has eight letters and digits.';
			return;
		}

		onSubmit(code);
	}

	function focus(node: HTMLElement): void {
		node.focus();
	}
</script>

<Message
	testId="pairing-entry"
	imageSource="yuzu_covering_eyes.png"
	message={pickOne([
		'Psst... what’s the secret code?',
		'Who’s there? Tell me the secret code!',
		'I’m not peeking! What’s the code?'
	])}
	hint="On a device of the family, open the settings and press “Add a device”. Then type its code here."
>
	<form {onsubmit} class="mb-6 flex w-full max-w-sm shrink-0 flex-col gap-3">
		<div class="flex gap-3">
			<input
				bind:value={input}
				oninput={() => (problem = '')}
				use:focus
				data-testid="pairing-code-input"
				type="text"
				autocomplete="off"
				autocapitalize="characters"
				spellcheck="false"
				aria-label="Code"
				aria-describedby="pairing-code-problem"
				placeholder={EXAMPLE}
				maxlength={MAX_LENGTH}
				required
				class="min-w-0 grow rounded-xl border-2 border-yellow-300 bg-white px-4 py-3 text-xl uppercase outline-yellow-400 focus:outline-4"
			/>
			<button
				type="submit"
				data-testid="pairing-code-submit"
				class="shrink-0 cursor-pointer rounded-xl bg-yellow-300 px-4 py-3 text-xl outline-offset-2 outline-gray-800 hover:bg-yellow-400 focus-visible:outline-4"
			>
				Let me in
			</button>
		</div>
		<div
			id="pairing-code-problem"
			data-testid="pairing-code-problem"
			role="alert"
			class="text-center text-red-800"
		>
			{problem}
		</div>
		<button
			type="button"
			data-testid="pairing-back"
			onclick={onBack}
			class="cursor-pointer self-center px-4 py-1 underline outline-gray-800 focus-visible:outline-4"
		>
			Back
		</button>
	</form>
</Message>

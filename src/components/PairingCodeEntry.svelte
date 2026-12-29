<script lang="ts">
	import { m } from '$paraglide/messages';

	import { formatPairingCode, parsePairingCode } from '$lib/family/pairingCode';
	import pickLine from '$lib/pickLine';

	import Message from '$components/Message.svelte';

	interface Props {
		/** What came of the last code. */
		lastProblem: 'none' | 'no-answer' | 'declined';
		onSubmit: (code: string) => void;
		onBack: () => void;
	}

	let { lastProblem, onSubmit, onBack }: Props = $props();

	// More than a code has, for the ways people write it.
	const MAX_LENGTH = 40;
	const EXAMPLE = formatPairingCode('ABCDEFGHJKMN');

	let input = $state('');
	// svelte-ignore state_referenced_locally
	let problem: 'none' | 'no-answer' | 'declined' | 'no-code' =
		$state(lastProblem);

	function onsubmit(event: SubmitEvent): void {
		event.preventDefault();

		const code = parsePairingCode(input);
		if (code === null) {
			problem = 'no-code';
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
	message={pickLine(m.code_question())}
	hint={m.code_hint({ button: m.family_add() })}
>
	<form {onsubmit} class="mb-6 flex w-full max-w-sm shrink-0 flex-col gap-3">
		<div class="flex gap-3">
			<input
				bind:value={input}
				oninput={() => (problem = 'none')}
				use:focus
				data-testid="pairing-code-input"
				type="text"
				autocomplete="off"
				autocapitalize="characters"
				spellcheck="false"
				aria-label={m.code_label()}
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
				{m.code_submit()}
			</button>
		</div>
		<div
			id="pairing-code-problem"
			data-testid="pairing-code-problem"
			role="alert"
			class="text-center text-red-800"
		>
			{#if problem === 'no-answer'}
				{m.code_no_answer()}
			{:else if problem === 'declined'}
				{m.code_declined()}
			{:else if problem === 'no-code'}
				{m.code_wrong()}
			{/if}
		</div>
		<button
			type="button"
			data-testid="pairing-back"
			onclick={onBack}
			class="cursor-pointer self-center px-4 py-1 underline outline-gray-800 focus-visible:outline-4"
		>
			{m.back()}
		</button>
	</form>
</Message>

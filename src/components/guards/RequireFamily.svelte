<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import { m } from '$paraglide/messages';

	import {
		family,
		joinFamily,
		recallFamily,
		startFamily,
	} from '$stores/family';

	import { acceptInvitation } from '$lib/family/pairing';
	import { takeCodeFromAddress } from '$lib/family/pairingLink';

	import FamilyConfirmation from '$components/FamilyConfirmation.svelte';
	import FamilyInvitation from '$components/FamilyInvitation.svelte';
	import FamilySelection from '$components/FamilySelection.svelte';
	import JoiningMessage from '$components/JoiningMessage.svelte';
	import Message from '$components/Message.svelte';
	import MessageButton from '$components/MessageButton.svelte';
	import PairingCodeEntry from '$components/PairingCodeEntry.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	/** Where the device is on its way into a family. */
	type Step =
		| { name: 'none' }
		/** With a code from a link. Anybody can make one, so it counts only once someone has agreed. */
		| { name: 'confirmation'; code: string }
		| { name: 'entry'; lastProblem: 'none' | 'no-answer' | 'declined' }
		/** With a sign as soon as the other device has answered. */
		| { name: 'joining'; sign?: string }
		/** For the first device: brings in the second. */
		| { name: 'invitation' };

	let step: Step = $state({ name: 'none' });

	onMount(() => {
		takeOffer();
		void recallFamily();
	});

	function leaveSteps(): void {
		step = { name: 'none' };
	}

	function takeOffer(): void {
		const code = takeCodeFromAddress();
		if (code !== null) {
			step = { name: 'confirmation', code };
		}
	}

	async function start(): Promise<void> {
		step = { name: 'invitation' };
		await startFamily();
	}

	async function join(code: string): Promise<void> {
		step = { name: 'joining' };

		const result = await acceptInvitation(
			code,
			(sign) => (step = { name: 'joining', sign }),
		);
		if (result.outcome !== 'accepted') {
			step = { name: 'entry', lastProblem: result.outcome };
			return;
		}

		await joinFamily(result.secret);
		leaveSteps();
	}
</script>

<svelte:window onhashchange={takeOffer} />

{#if $family === undefined}
	<!-- Takes a blink. -->
{:else if step.name === 'confirmation'}
	{@const { code } = step}
	<!-- Another code is another question, which takes its own time to read. -->
	{#key step}
		<FamilyConfirmation
			isInFamily={$family !== null}
			onAccept={() => void join(code)}
			onDecline={leaveSteps}
		/>
	{/key}
{:else if step.name === 'joining'}
	<JoiningMessage sign={step.sign} />
{:else if step.name === 'entry'}
	<PairingCodeEntry
		lastProblem={step.lastProblem}
		onSubmit={(code) => void join(code)}
		onBack={leaveSteps}
	/>
{:else if $family === null}
	<FamilySelection
		onStart={() => void start()}
		onJoin={() => (step = { name: 'entry', lastProblem: 'none' })}
	/>
{:else if step.name === 'invitation'}
	<Message
		testId="family-welcome"
		message={m.family_welcome()}
		hint={m.family_welcome_hint()}
	>
		<div class="mb-4 flex min-h-0 flex-col items-center gap-4">
			<FamilyInvitation secret={$family.secret} />
			<MessageButton
				testId="family-continue"
				label={m.go_on()}
				onclick={leaveSteps}
			/>
		</div>
	</Message>
{:else}
	<!-- Another family means other secrets, and nothing of the old one may live on. -->
	{#key $family}
		{@render children()}
	{/key}
{/if}

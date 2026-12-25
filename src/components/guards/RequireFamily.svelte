<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import { family, joinFamily, recallFamily, startFamily } from '$stores/family';

	import { acceptInvitation } from '$lib/family/pairing';
	import { takeCodeFromAddress } from '$lib/family/pairingLink';

	import FamilyConfirmation from '$components/FamilyConfirmation.svelte';
	import FamilyInvitation from '$components/FamilyInvitation.svelte';
	import FamilySelection from '$components/FamilySelection.svelte';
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
		| { name: 'entry'; hasFailed: boolean }
		| { name: 'joining' }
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

		const secret = await acceptInvitation(code);
		if (secret === null) {
			step = { name: 'entry', hasFailed: true };
			return;
		}

		await joinFamily(secret);
		leaveSteps();
	}
</script>

<svelte:window onhashchange={takeOffer} />

{#if $family === undefined}
	<!-- Takes a blink. -->
{:else if step.name === 'confirmation'}
	{@const { code } = step}
	<FamilyConfirmation
		isInFamily={$family !== null}
		onAccept={() => void join(code)}
		onDecline={leaveSteps}
	/>
{:else if step.name === 'joining'}
	<Message
		testId="family-joining"
		imageSource="yuzu_searching.png"
		message="Knock, knock! I’m coming in..."
		hint="Please leave the code open on the other device until I’m in."
	/>
{:else if step.name === 'entry'}
	<PairingCodeEntry
		hasFailed={step.hasFailed}
		onSubmit={(code) => void join(code)}
		onBack={leaveSteps}
	/>
{:else if $family === null}
	<FamilySelection
		onStart={() => void start()}
		onJoin={() => (step = { name: 'entry', hasFailed: false })}
	/>
{:else if step.name === 'invitation'}
	<Message
		testId="family-welcome"
		message="Yay, a family! Who else is in it?"
		hint="You can also do this later, in the settings of any device in the family."
	>
		<div class="mb-4 flex min-h-0 flex-col items-center gap-4">
			<FamilyInvitation secret={$family.secret} />
			<MessageButton testId="family-continue" label="Go on" onclick={leaveSteps} />
		</div>
	</Message>
{:else}
	<!-- Another family means other secrets, and nothing of the old one may live on. -->
	{#key $family}
		{@render children()}
	{/key}
{/if}

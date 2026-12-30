<script lang="ts">
	import { m } from '$paraglide/messages';

	import encodeQR from 'qr';

	import {
		type AdmissionResult,
		CODE_LIFETIME,
		Invitation,
	} from '$lib/family/pairing';
	import { formatPairingCode } from '$lib/family/pairingCode';
	import { createPairingLink } from '$lib/family/pairingLink';

	import MessageButton from '$components/MessageButton.svelte';
	import PairingSign from '$components/PairingSign.svelte';

	interface Props {
		/** What the new device gets. */
		secret: Uint8Array;
	}

	let { secret }: Props = $props();

	// Scanners need some empty space around the pattern. In dots.
	const BORDER = 3;

	/**
	 * `asking`: a device has used the code, and someone has to decide about it. `answering`: someone has let
	 * it in, and it has not confirmed that yet.
	 */
	let progress: 'open' | 'asking' | 'answering' | AdmissionResult | 'expired' =
		$state('open');
	let sign = $state('');
	let invitationCount = $state(0);
	let invitation: Invitation | undefined;
	let code = $state('');

	const rows = $derived(
		encodeQR(createPairingLink(code), 'raw', { border: BORDER }),
	);
	const path = $derived(
		rows
			.flatMap((row, y) =>
				row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : '')),
			)
			.join(''),
	);

	// A code is good for one device, so every invitation has its own.
	$effect(() => {
		void invitationCount;

		const current = new Invitation(
			secret,
			(newSign) => {
				sign = newSign;
				progress = 'asking';
			},
			() => (progress = 'declined'),
		);
		invitation = current;
		({ code } = current);
		progress = 'open';
		void current.open();
		const timeout = setTimeout(() => {
			if (progress === 'open' || progress === 'asking') {
				current.close();
				progress = 'expired';
			}
		}, CODE_LIFETIME);

		return (): void => {
			clearTimeout(timeout);
			current.close();
		};
	});

	async function accept(): Promise<void> {
		if (invitation) {
			progress = 'answering';
			progress = await invitation.accept();
		}
	}

	function decline(): void {
		invitation?.close();
		progress = 'declined';
	}

	let container: HTMLElement;

	// The question may be further down than the screen reaches, and someone has to answer it.
	$effect(() => {
		if (progress === 'asking') {
			container.scrollIntoView({ block: 'nearest' });
		}
	});

	const RESULTS = {
		accepted: m.invitation_accepted,
		declined: m.invitation_declined,
		unconfirmed: m.invitation_unconfirmed,
		expired: m.invitation_expired,
	};
</script>

<div
	bind:this={container}
	data-testid="family-invitation"
	class="flex min-h-0 w-full max-w-md flex-col items-center gap-2 rounded-xl bg-white p-3 text-center"
>
	{#if progress === 'open'}
		<div>{m.invitation_scan()}</div>
		<svg
			data-testid="pairing-qr-code"
			viewBox="0 0 {rows.length} {rows.length}"
			role="img"
			aria-label={m.invitation_qr_code()}
			shape-rendering="crispEdges"
			class="aspect-square min-h-24 w-44 max-w-full shrink"
		>
			<path d={path} />
		</svg>
		<div>{m.invitation_type({ address: location.host })}</div>
		<div data-testid="pairing-code" class="text-2xl select-all">
			{formatPairingCode(code)}
		</div>
	{:else if progress === 'asking'}
		<div role="alert" class="text-xl">{m.invitation_compare()}</div>
		<PairingSign {sign} />
		<div class="grid w-full grid-cols-2 gap-4">
			<MessageButton
				testId="family-let-in"
				label={m.invitation_let_in()}
				onclick={() => void accept()}
			/>
			<MessageButton
				testId="family-keep-out"
				label={m.family_decline()}
				onclick={decline}
			/>
		</div>
	{:else if progress === 'answering'}
		<div
			data-testid="family-invitation-answering"
			role="status"
			class="text-xl"
		>
			{m.invitation_letting_in()}
		</div>
	{:else}
		<div
			data-testid="family-invitation-{progress}"
			role="status"
			class="text-xl"
		>
			{RESULTS[progress]()}
		</div>
		<button
			type="button"
			data-testid="family-invite-again"
			onclick={() => (invitationCount += 1)}
			class="cursor-pointer underline outline-gray-800 focus-visible:outline-4"
		>
			{progress === 'accepted' ? m.invitation_another() : m.invitation_renew()}
		</button>
	{/if}
</div>

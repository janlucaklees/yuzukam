<script lang="ts">
	import { m } from '$paraglide/messages';

	import encodeQR from 'qr';

	import { Invitation } from '$lib/family/pairing';
	import { formatPairingCode } from '$lib/family/pairingCode';
	import { createPairingLink } from '$lib/family/pairingLink';

	interface Props {
		/** What the new device gets. */
		secret: Uint8Array;
	}

	let { secret }: Props = $props();

	/** How long a code can be used, in milliseconds. */
	const LIFETIME = 10 * 60 * 1000;
	// Scanners need some empty space around the pattern. In dots.
	const BORDER = 3;

	let progress: 'open' | 'accepted' | 'expired' = $state('open');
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
		if (progress !== 'open') {
			return;
		}

		const invitation = new Invitation(secret, () => (progress = 'accepted'));
		({ code } = invitation);
		void invitation.open();
		const timeout = setTimeout(() => (progress = 'expired'), LIFETIME);

		return (): void => {
			clearTimeout(timeout);
			invitation.close();
		};
	});
</script>

<div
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
	{:else}
		<div
			data-testid="family-invitation-{progress}"
			role="status"
			class="text-xl"
		>
			{progress === 'accepted'
				? m.invitation_accepted()
				: m.invitation_expired()}
		</div>
		<button
			type="button"
			data-testid="family-invite-again"
			onclick={() => (progress = 'open')}
			class="cursor-pointer underline outline-gray-800 focus-visible:outline-4"
		>
			{progress === 'accepted' ? m.invitation_another() : m.invitation_renew()}
		</button>
	{/if}
</div>

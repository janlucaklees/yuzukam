import type { JSX } from '@solidjs/web';
import {
	createEffect,
	createMemo,
	createSignal,
	Match,
	Switch,
} from 'solid-js';

import { m } from '$paraglide/messages';

import encodeQR from 'qr';

import {
	type AdmissionResult,
	CODE_LIFETIME,
	Invitation,
} from '$lib/family/pairing';
import { formatPairingCode } from '$lib/family/pairingCode';
import { createPairingLink } from '$lib/family/pairingLink';

import MessageButton from '$components/MessageButton';
import PairingSign from '$components/PairingSign';

interface Props {
	/** What the new device gets. */
	secret: Uint8Array;
}

type Result = AdmissionResult | 'expired';

/**
 * `asking`: a device has used the code, and someone has to decide about it. `answering`: someone has let
 * it in, and it has not confirmed that yet.
 */
type Progress = 'open' | 'asking' | 'answering' | Result;

// Scanners need some empty space around the pattern. In dots.
const BORDER = 3;

const RESULTS: Record<Result, () => string> = {
	accepted: m.invitation_accepted,
	declined: m.invitation_declined,
	unconfirmed: m.invitation_unconfirmed,
	expired: m.invitation_expired,
};

function isResult(progress: Progress): progress is Result {
	return progress in RESULTS;
}

export default function FamilyInvitation(props: Props): JSX.Element {
	const [progress, setProgress] = createSignal<Progress>('open');
	const [sign, setSign] = createSignal('');
	const [invitationCount, setInvitationCount] = createSignal(0);
	const [code, setCode] = createSignal('');
	let invitation: Invitation | undefined;
	let container!: HTMLDivElement;

	const rows = createMemo(() =>
		encodeQR(createPairingLink(code()), 'raw', { border: BORDER }),
	);
	const path = createMemo(() =>
		rows()
			.flatMap((row, y) =>
				row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : '')),
			)
			.join(''),
	);
	const result = createMemo(() => {
		const current = progress();
		return isResult(current) ? current : undefined;
	});

	// A code is good for one device, so every invitation has its own.
	createEffect(
		() => ({ secret: props.secret, count: invitationCount() }),
		({ secret }) => {
			const current = new Invitation(
				secret,
				(newSign) => {
					setSign(newSign);
					setProgress('asking');
				},
				() => setProgress('declined'),
			);
			invitation = current;
			setCode(current.code);
			setProgress('open');
			void current.open();
			const timeout = setTimeout(() => {
				if (progress() === 'open' || progress() === 'asking') {
					current.close();
					setProgress('expired');
				}
			}, CODE_LIFETIME);

			return () => {
				clearTimeout(timeout);
				current.close();
			};
		},
	);

	async function accept(): Promise<void> {
		if (invitation) {
			setProgress('answering');
			setProgress(await invitation.accept());
		}
	}

	function decline(): void {
		invitation?.close();
		setProgress('declined');
	}

	// The question may be further down than the screen reaches, and someone has to answer it.
	createEffect(progress, (progress) => {
		if (progress === 'asking') {
			container.scrollIntoView({ block: 'nearest' });
		}
	});

	return (
		<div
			ref={container}
			data-testid="family-invitation"
			class="flex min-h-0 w-full max-w-md flex-col items-center gap-2 rounded-xl bg-white p-3 text-center"
		>
			<Switch>
				<Match when={progress() === 'open'}>
					<div>{m.invitation_scan()}</div>
					<svg
						data-testid="pairing-qr-code"
						viewBox={`0 0 ${rows().length} ${rows().length}`}
						role="img"
						aria-label={m.invitation_qr_code()}
						shape-rendering="crispEdges"
						class="aspect-square min-h-24 w-44 max-w-full shrink"
					>
						<path d={path()} />
					</svg>
					<div>{m.invitation_type({ address: location.host })}</div>
					<div data-testid="pairing-code" class="text-2xl select-all">
						{formatPairingCode(code())}
					</div>
				</Match>
				<Match when={progress() === 'asking'}>
					<div role="alert" class="text-xl">
						{m.invitation_compare()}
					</div>
					<PairingSign sign={sign()} />
					<div class="grid w-full grid-cols-2 gap-4">
						<MessageButton
							testId="family-let-in"
							label={m.invitation_let_in()}
							onClick={() => void accept()}
						/>
						<MessageButton
							testId="family-keep-out"
							label={m.family_decline()}
							onClick={decline}
						/>
					</div>
				</Match>
				<Match when={progress() === 'answering'}>
					<div
						data-testid="family-invitation-answering"
						role="status"
						class="text-xl"
					>
						{m.invitation_letting_in()}
					</div>
				</Match>
				<Match when={result()}>
					{(result) => (
						<>
							<div
								data-testid={`family-invitation-${result()}`}
								role="status"
								class="text-xl"
							>
								{RESULTS[result()]()}
							</div>
							<button
								type="button"
								data-testid="family-invite-again"
								onClick={() => setInvitationCount((count) => count + 1)}
								class="cursor-pointer underline outline-gray-800 focus-visible:outline-4"
							>
								{result() === 'accepted'
									? m.invitation_another()
									: m.invitation_renew()}
							</button>
						</>
					)}
				</Match>
			</Switch>
		</div>
	);
}

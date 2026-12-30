import type { JSX } from '@solidjs/web';
import {
	createMemo,
	createSignal,
	Match,
	onSettled,
	Show,
	Switch,
} from 'solid-js';

import { m } from '$paraglide/messages';

import { family, joinFamily, recallFamily, startFamily } from '$stores/family';

import createListener from '$lib/createListener';
import { acceptInvitation } from '$lib/family/pairing';
import { takeCodeFromAddress } from '$lib/family/pairingLink';

import FamilyConfirmation from '$components/FamilyConfirmation';
import FamilyInvitation from '$components/FamilyInvitation';
import FamilySelection from '$components/FamilySelection';
import JoiningMessage from '$components/JoiningMessage';
import Message from '$components/Message';
import MessageButton from '$components/MessageButton';
import PairingCodeEntry from '$components/PairingCodeEntry';

interface Props {
	children: JSX.Element;
}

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

export default function RequireFamily(props: Props): JSX.Element {
	const [step, setStep] = createSignal<Step>({ name: 'none' });

	/** The step, if it is the one with this name. */
	function at<Name extends Step['name']>(
		name: Name,
	): Extract<Step, { name: Name }> | undefined {
		const current = step();
		return current.name === name
			? (current as Extract<Step, { name: Name }>)
			: undefined;
	}

	const isKnown = createMemo(() => family() !== undefined);

	onSettled(() => {
		takeOffer();
		void recallFamily();
	});
	createListener(window, 'hashchange', takeOffer);

	function leaveSteps(): void {
		setStep({ name: 'none' });
	}

	function takeOffer(): void {
		const code = takeCodeFromAddress();
		if (code !== null) {
			setStep({ name: 'confirmation', code });
		}
	}

	async function start(): Promise<void> {
		setStep({ name: 'invitation' });
		await startFamily();
	}

	async function join(code: string): Promise<void> {
		setStep({ name: 'joining' });

		const result = await acceptInvitation(code, (sign) =>
			setStep({ name: 'joining', sign }),
		);
		if (result.outcome !== 'accepted') {
			setStep({ name: 'entry', lastProblem: result.outcome });
			return;
		}

		await joinFamily(result.secret);
		leaveSteps();
	}

	return (
		// Takes a blink.
		<Show when={isKnown()}>
			<Switch
				fallback={
					// Another family means other secrets, and nothing of the old one may live on.
					<Show when={family()} keyed>
						{props.children}
					</Show>
				}
			>
				{/* Another code is another question, which takes its own time to read. */}
				<Match when={at('confirmation')} keyed>
					{({ code }) => (
						<FamilyConfirmation
							isInFamily={family() !== null}
							onAccept={() => void join(code)}
							onDecline={leaveSteps}
						/>
					)}
				</Match>
				<Match when={at('joining')}>
					{(step) => <JoiningMessage sign={step().sign} />}
				</Match>
				<Match when={at('entry')}>
					{(step) => (
						<PairingCodeEntry
							lastProblem={step().lastProblem}
							onSubmit={(code) => void join(code)}
							onBack={leaveSteps}
						/>
					)}
				</Match>
				<Match when={family() === null}>
					<FamilySelection
						onStart={() => void start()}
						onJoin={() => setStep({ name: 'entry', lastProblem: 'none' })}
					/>
				</Match>
				<Match when={at('invitation') && family()}>
					{(family) => (
						<Message
							testId="family-welcome"
							message={m.family_welcome()}
							hint={m.family_welcome_hint()}
						>
							<div class="mb-4 flex min-h-0 flex-col items-center gap-4">
								<FamilyInvitation secret={family().secret} />
								<MessageButton
									testId="family-continue"
									label={m.go_on()}
									onClick={leaveSteps}
								/>
							</div>
						</Message>
					)}
				</Match>
			</Switch>
		</Show>
	);
}

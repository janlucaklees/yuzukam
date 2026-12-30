import type { JSX } from '@solidjs/web';
import { createSignal, onSettled } from 'solid-js';

import { m } from '$paraglide/messages';

import createListener from '$lib/createListener';
import pickLine from '$lib/pickLine';

import Message from '$components/Message';
import MessageButton from '$components/MessageButton';

interface Props {
	/** Whether the device would leave another family for this one. */
	isInFamily: boolean;
	onAccept: () => void;
	onDecline: () => void;
}

/** Milliseconds the question has to be in front of someone before a yes counts. */
const TIME_TO_READ = 1_000;

export default function FamilyConfirmation(props: Props): JSX.Element {
	// Any page can bring up this question, and time it so that a click meant for something else lands here.
	const [isReady, setIsReady] = createSignal(false);
	let timeout: ReturnType<typeof setTimeout> | undefined;

	onSettled(() => {
		startOver();
		return () => clearTimeout(timeout);
	});

	createListener(window, 'focus', startOver);
	createListener(window, 'blur', stop);
	createListener(window, 'keydown', ignoreHeldKey);
	createListener(document, 'visibilitychange', startOver);

	function stop(): void {
		clearTimeout(timeout);
		timeout = undefined;
		setIsReady(false);
	}

	function start(): void {
		timeout ??= setTimeout(() => setIsReady(true), TIME_TO_READ);
	}

	function startOver(): void {
		stop();
		if (document.visibilityState === 'visible' && document.hasFocus()) {
			start();
		}
	}

	function accept(): void {
		if (isReady()) {
			props.onAccept();
		} else {
			// Someone is there, even if the browser never says that the page has the focus.
			start();
		}
	}

	/** A key that is held down presses the button again and again. */
	function ignoreHeldKey(event: KeyboardEvent): void {
		if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
			event.preventDefault();
		}
	}

	return (
		<Message
			testId="family-confirmation"
			imageSource="yuzu_confused.png"
			message={pickLine(
				props.isInFamily ? m.family_move() : m.family_confirm(),
			)}
			hint={props.isInFamily ? m.family_move_hint() : m.family_confirm_hint()}
		>
			<div class="mb-6 grid w-full max-w-lg shrink-0 grid-cols-2 gap-4">
				<MessageButton
					testId="family-accept"
					label={m.family_accept()}
					isReady={isReady()}
					onClick={accept}
				/>
				<MessageButton
					testId="family-decline"
					label={m.family_decline()}
					onClick={() => props.onDecline()}
				/>
			</div>
		</Message>
	);
}

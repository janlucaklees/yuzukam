import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';

import { m } from '$paraglide/messages';

import Message from '$components/Message';
import PairingSign from '$components/PairingSign';

interface Props {
	/** Known once the other device has answered. */
	sign: string | undefined;
}

export default function JoiningMessage(props: Props): JSX.Element {
	return (
		<Message
			testId="family-joining"
			imageSource="yuzu_searching.png"
			message={m.family_joining()}
			hint={props.sign ? m.family_joining_compare() : m.family_joining_hint()}
		>
			<Show when={props.sign}>
				{(sign) => (
					<div class="mb-6">
						<PairingSign sign={sign()} />
					</div>
				)}
			</Show>
		</Message>
	);
}

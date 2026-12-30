import type { JSX } from '@solidjs/web';

import { m } from '$paraglide/messages';

import pickLine from '$lib/pickLine';

import Message from '$components/Message';
import MessageButton from '$components/MessageButton';

interface Props {
	onStart: () => void;
	onJoin: () => void;
}

export default function FamilySelection(props: Props): JSX.Element {
	return (
		<Message
			testId="family-selection"
			imageSource="yuzu_confused.png"
			message={pickLine(m.family_question())}
			hint={m.family_hint()}
		>
			<div class="mb-6 grid w-full max-w-lg shrink-0 grid-cols-2 gap-4">
				<MessageButton
					testId="family-start"
					label={m.family_start()}
					description={m.family_start_description()}
					onClick={() => props.onStart()}
				/>
				<MessageButton
					testId="family-join"
					label={m.family_join()}
					description={m.family_join_description()}
					onClick={() => props.onJoin()}
				/>
			</div>
		</Message>
	);
}

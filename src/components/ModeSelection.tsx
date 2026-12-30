import type { JSX } from '@solidjs/web';

import { m } from '$paraglide/messages';

import type { ClientType } from '$types/ClientType';

import pickLine from '$lib/pickLine';

import Message from '$components/Message';
import MessageButton from '$components/MessageButton';

interface Props {
	onSelect: (mode: ClientType) => void;
}

export default function ModeSelection(props: Props): JSX.Element {
	return (
		<Message
			testId="mode-selection"
			imageSource="yuzu_confused.png"
			message={pickLine(m.mode_question())}
			hint={m.mode_hint()}
		>
			<div class="mb-6 grid w-full max-w-lg shrink-0 grid-cols-2 gap-4">
				<MessageButton
					testId="mode-selection-camera"
					label={m.mode_camera()}
					description={m.mode_camera_description()}
					onClick={() => props.onSelect('camera')}
				/>
				<MessageButton
					testId="mode-selection-monitor"
					label={m.mode_monitor()}
					description={m.mode_monitor_description()}
					onClick={() => props.onSelect('monitor')}
				/>
			</div>
		</Message>
	);
}

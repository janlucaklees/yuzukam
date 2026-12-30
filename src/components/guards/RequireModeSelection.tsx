import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';

import { setType, type } from '$stores/type';

import ModeSelection from '$components/ModeSelection';

interface Props {
	children: JSX.Element;
}

export default function RequireModeSelection(props: Props): JSX.Element {
	return (
		<Show
			when={type() !== null}
			fallback={<ModeSelection onSelect={setType} />}
		>
			{props.children}
		</Show>
	);
}

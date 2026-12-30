import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';

interface Props {
	testId: string;
	label: string;
	description?: string;
	/** Whether a press counts yet. The button only shows it, and can be reached all the same. */
	isReady?: boolean;
	onClick: () => void;
}

export default function MessageButton(props: Props): JSX.Element {
	return (
		<button
			type="button"
			data-testid={props.testId}
			aria-disabled={props.isReady === false ? 'true' : 'false'}
			onClick={() => props.onClick()}
			class="flex cursor-pointer flex-col items-center justify-center rounded-xl bg-yellow-300 px-4 py-3 text-center outline-offset-2 outline-gray-800 hover:bg-yellow-400 focus-visible:outline-4 aria-disabled:cursor-default aria-disabled:opacity-40"
		>
			<span class="text-2xl text-balance">{props.label}</span>
			<Show when={props.description}>
				<span class="text-balance">{props.description}</span>
			</Show>
		</button>
	);
}

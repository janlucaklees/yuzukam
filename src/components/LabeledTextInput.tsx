import type { JSX } from '@solidjs/web';

interface Props {
	value: string;
	label: string;
	onInput: (value: string) => void;

	labelClass: string | undefined;
	testId?: string;
	maxLength?: number;
}

export default function LabeledTextInput(props: Props): JSX.Element {
	return (
		<label class="flex min-w-0 overflow-clip rounded-lg bg-white outline-yellow-400 focus-within:outline-4 max-[400px]:flex-col">
			<div class={['shrink-0 bg-yellow-200 py-2 pr-2 pl-4', props.labelClass]}>
				{props.label}
			</div>
			<input
				data-testid={props.testId}
				type="text"
				class="min-w-0 shrink px-4 py-2 focus:outline-none"
				maxlength={props.maxLength}
				value={props.value}
				onInput={(event) => props.onInput(event.currentTarget.value)}
			/>
		</label>
	);
}

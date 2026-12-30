import type { JSX } from '@solidjs/web';

import Select, { type Option } from './Select';

interface Props {
	value: string | null;
	label: string;
	/** Shown as long as the value is `null`. */
	placeholder?: string;
	options: Option[];
	onChange: (value: string) => void;

	labelClass: string | undefined;
	testId?: string;
}

export default function LabeledSelectInput(props: Props): JSX.Element {
	return (
		<label class="flex min-w-0 overflow-clip rounded-lg bg-white outline-yellow-400 focus-within:outline-4 max-[400px]:flex-col">
			<div class={['shrink-0 bg-yellow-200 py-2 pr-2 pl-4', props.labelClass]}>
				{props.label}
			</div>
			<Select
				testId={props.testId}
				value={props.value}
				placeholder={props.placeholder}
				options={props.options}
				onChange={(value) => props.onChange(value)}
			/>
		</label>
	);
}

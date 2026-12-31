import type { JSX } from '@solidjs/web';
import { createEffect, For, Show } from 'solid-js';

export interface Option {
	value: string;
	label: string;
}

interface Props {
	value: string | null;
	/** Shown as long as the value is `null`. */
	placeholder?: string;
	options: Option[];
	onChange: (value: string) => void;
	testId?: string;
}

export default function Select(props: Props): JSX.Element {
	let select!: HTMLSelectElement;

	// Afterwards, because only an option that is there can be chosen. For a value without an option it stays empty.
	createEffect(
		() => ({ value: props.value ?? '', options: props.options }),
		({ value }) => {
			select.value = value;
		},
	);

	return (
		<select
			ref={select}
			data-testid={props.testId}
			class="mr-4 min-w-0 grow cursor-pointer px-4 py-2 focus:outline-none"
			onChange={(event) => props.onChange(event.currentTarget.value)}
		>
			<Show when={props.value === null}>
				<option value="" disabled hidden>
					{props.placeholder}
				</option>
			</Show>
			<For each={props.options} keyed={(option) => option.value}>
				{(option) => <option value={option().value}>{option().label}</option>}
			</For>
		</select>
	);
}

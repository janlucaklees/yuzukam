import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';

interface Props {
	imageSource?: string;
	message: string;
	hint: string;
	testId?: string;
	/** Shown between the message and the hint. */
	children?: JSX.Element;
}

export default function Message(props: Props): JSX.Element {
	return (
		<div
			data-testid={props.testId}
			class="mx-auto flex h-svh max-w-3xl flex-col items-center justify-center px-4 pt-4 pb-10"
		>
			<Show when={props.imageSource}>
				<img
					src={`/${props.imageSource}`}
					alt=""
					class="-mb-4 max-h-56 min-h-0"
				/>
			</Show>
			<div data-testid="message-text" class="mb-6 text-center text-2xl">
				{props.message}
			</div>
			{props.children}
			<div
				data-testid="message-hint"
				class="rounded-xl bg-yellow-200 px-4 py-3 text-center"
			>
				{props.hint}
			</div>
		</div>
	);
}

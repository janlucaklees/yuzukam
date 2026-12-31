import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';

import { OPERATOR } from './operator';

export default function Contact(): JSX.Element {
	return (
		<address class="my-3 not-italic">
			{OPERATOR.name}
			<br />
			<For each={OPERATOR.address}>
				{(line) => (
					<>
						{line}
						<br />
					</>
				)}
			</For>
			<a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
			<Show when={OPERATOR.phone}>
				<br />
				<a href={`tel:${OPERATOR.phone.replaceAll(' ', '')}`}>
					{OPERATOR.phone}
				</a>
			</Show>
		</address>
	);
}

import { isServer, type JSX } from '@solidjs/web';
import { createEffect, Show } from 'solid-js';

import { m } from '$paraglide/messages';

import LegalLinks from './LegalLinks';

interface Props {
	title: string;
	testId: string;
	children: JSX.Element;
}

export function toDocumentTitle(title: string): string {
	return `${title} – Yuzukam`;
}

export default function LegalPage(props: Props): JSX.Element {
	// Opened from the settings, the page has a tab of its own, and there is nothing to go back to. A link to
	// the app would start it a second time on this device, and take over from the one that films.
	const canGoBack = !isServer && history.length > 1;

	createEffect(
		() => props.title,
		(title) => {
			document.title = toDocumentTitle(title);
		},
	);

	return (
		<main data-testid={props.testId} class="legal mx-auto max-w-2xl px-4 py-6">
			<Show when={canGoBack}>
				<button
					type="button"
					data-testid="legal-back"
					onClick={() => history.back()}
					class="mb-4 cursor-pointer underline outline-gray-800 focus-visible:outline-4"
				>
					{m.back()}
				</button>
			</Show>

			<h1>{props.title}</h1>
			{props.children}

			<div class="mt-10">
				<LegalLinks />
			</div>
		</main>
	);
}

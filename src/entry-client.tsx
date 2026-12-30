import { render } from '@solidjs/web';
import type { Component } from 'solid-js';

import './app.css';

import '$stores/locale';

import ReloadOnError from '$components/ReloadOnError';

// Whoever uses the app needs none of the long texts, and the other way round.
const PAGES: Record<string, () => Promise<{ default: Component }>> = {
	'/privacy': () => import('./pages/Privacy'),
	'/imprint': () => import('./pages/Imprint'),
};

const { default: Page } = await (
	PAGES[location.pathname] ??
	((): Promise<{ default: Component }> => import('./pages/App'))
)();

// The page starts anew instead of taking over what the server has rendered: the server can't know the language
// chosen on this device, nor whether there is a page to go back to.
const root = document.getElementById('app')!;
root.textContent = '';
render(
	() => (
		<ReloadOnError>
			<Page />
		</ReloadOnError>
	),
	root,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
	void navigator.serviceWorker.register('/service-worker.js');
}

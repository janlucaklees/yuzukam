import type { StartServerRenderContext } from '@solidjs/vite-plugin';
import { renderToString } from '@solidjs/web';
import { NoHydration, type Component } from 'solid-js';
import manifest from 'virtual:solid-manifest';

import { m } from '$paraglide/messages';
import {
	baseLocale,
	extractLocaleFromHeader,
	overwriteGetLocale,
	type Locale,
} from '$paraglide/runtime';

import { toDocumentTitle } from '$legal/LegalPage';

import Imprint from './pages/Imprint';
import Privacy from './pages/Privacy';

// Everything here is shared by all visitors. What belongs to one device (`src/stores`) exists only in its browser.

const LEGAL_PAGES: Record<string, { title: () => string; page: Component }> = {
	'/privacy': { title: m.legal_privacy, page: Privacy },
	'/imprint': { title: m.legal_imprint, page: Imprint },
};

// Rendering waits for nothing, so no other request can come in between and change the language.
let locale: Locale = baseLocale;
overwriteGetLocale(() => locale);

/** The built styles. During development the plugin adds them. */
function linkStyles(): string {
	if ('resolve' in manifest) {
		return '';
	}

	return Object.values(manifest)
		.flatMap((chunk) =>
			typeof chunk === 'object' && chunk.isEntry ? (chunk.css ?? []) : [],
		)
		.map((file) => `<link rel="stylesheet" href="/${file}" />`)
		.join('');
}

function renderFrame(
	{ clientEntry }: StartServerRenderContext,
	{ title = 'Yuzukam', body = '' } = {},
): string {
	return `<html lang="${locale}">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />
		<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
		<link rel="shortcut icon" href="/favicon.ico" />
		<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
		<meta name="apple-mobile-web-app-title" content="Yuzukam" />
		<link rel="manifest" href="/manifest.json" />
		<title>${title}</title>
		${linkStyles()}
		<script type="module" src="${clientEntry}"></script>
	</head>
	<body>
		<div id="app" class="contents">${body}</div>
	</body>
</html>
`;
}

export function render(
	request: Request,
	context: StartServerRenderContext,
): string {
	const legalPage = LEGAL_PAGES[new URL(request.url).pathname];

	// The same for everybody: what the app shows depends on what is stored on the device.
	if (!legalPage) {
		locale = baseLocale;
		return renderFrame(context);
	}

	locale = extractLocaleFromHeader(request) ?? baseLocale;
	const Page = legalPage.page;
	return renderFrame(context, {
		title: toDocumentTitle(legalPage.title()),
		body: renderToString(
			() => (
				<NoHydration>
					<Page />
				</NoHydration>
			),
			{ noScripts: true },
		),
	});
}

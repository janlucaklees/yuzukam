import { Dynamic, type JSX } from '@solidjs/web';
import type { Component } from 'solid-js';

import { m } from '$paraglide/messages';
import { getLocale, type Locale } from '$paraglide/runtime';

import LegalPage from '$legal/LegalPage';
import PrivacyDe from '$legal/PrivacyDe';
import PrivacyEn from '$legal/PrivacyEn';
import PrivacyJa from '$legal/PrivacyJa';

// Whole pages and no messages: each language has its own sentences, and a law's words to keep to.
const TEXTS: Record<Locale, Component> = {
	de: PrivacyDe,
	en: PrivacyEn,
	ja: PrivacyJa,
};

export default function Privacy(): JSX.Element {
	return (
		<LegalPage title={m.legal_privacy()} testId="privacy">
			<Dynamic component={TEXTS[getLocale()]} />
		</LegalPage>
	);
}

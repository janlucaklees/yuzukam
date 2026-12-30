import { createEffect, createMemo, createRoot } from 'solid-js';

import {
	baseLocale,
	extractLocaleFromNavigator,
	isLocale,
	overwriteGetLocale,
	type Locale,
} from '$paraglide/runtime';

import createPersistentRune from '$stores/persistentStore';

/** `null` as long as this device follows the language of its browser. */
export const [chosenLocale, setChosenLocale] =
	createPersistentRune<Locale | null>('locale', null);

export const locale = createRoot(() => {
	const locale = createMemo(() => {
		const chosen = chosenLocale();
		return isLocale(chosen)
			? chosen
			: (extractLocaleFromNavigator() ?? baseLocale);
	});

	createEffect(locale, (locale) => {
		document.documentElement.lang = locale;
	});

	return locale;
});

// Every text asks for the language when it is shown. Reading it from a signal makes the text follow a
// change by itself. Paraglide would reload the page instead, which interrupts picture and sound.
overwriteGetLocale(locale);

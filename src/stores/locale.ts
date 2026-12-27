import { derived, fromStore } from 'svelte/store';

import {
	baseLocale,
	extractLocaleFromNavigator,
	isLocale,
	overwriteGetLocale,
	type Locale,
} from '$paraglide/runtime';

import createPersistentRune from '$stores/persistentStore';

/** `null` as long as this device follows the language of its browser. */
export const chosenLocale = createPersistentRune<Locale | null>('locale', null);

export const locale = derived(chosenLocale, (chosen) =>
	isLocale(chosen) ? chosen : (extractLocaleFromNavigator() ?? baseLocale),
);

// Every text asks for the language when it is shown. Reading it from a rune makes the text follow a
// change by itself. Paraglide would reload the page instead, which interrupts picture and sound.
const current = fromStore(locale);
overwriteGetLocale(() => current.current);

locale.subscribe((locale) => {
	document.documentElement.lang = locale;
});

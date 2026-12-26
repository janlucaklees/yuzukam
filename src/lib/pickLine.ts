import pickOne from '$lib/pickOne';

/** The message files keep the variants of a text as its lines, so each language can have its own number. */
export default function pickLine(text: string): string {
	return pickOne(text.split('\n'));
}

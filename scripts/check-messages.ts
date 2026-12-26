/**
 * Fails when a language lacks a text or a value in it, when a variant is empty, or when the
 * Japanese font lacks a character. Paraglide itself would silently show the English text for a missing one.
 */
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const { baseLocale, locales } = await Bun.file(
	join(root, 'project.inlang/settings.json'),
).json();

type Messages = Record<string, string>;

function readMessages(locale: string): Promise<Messages> {
	return Bun.file(join(root, `messages/${locale}.json`)).json();
}

/** The names of the values in a text, once each, because a variant may do without. */
function listValues(text: string): string {
	return [...new Set(text.match(/\{\w+\}/g))].sort().join(' ');
}

function compare(locale: string, messages: Messages, base: Messages): string[] {
	const keys = new Set([...Object.keys(base), ...Object.keys(messages)]);

	return [...keys].flatMap((key) => {
		if (!base[key]?.trim()) return [`${baseLocale}: "${key}" is missing`];
		if (!messages[key]?.trim()) return [`${locale}: "${key}" is missing`];
		// Each line is a variant of the text, so this one would be shown as an empty text.
		if (messages[key].split('\n').some((line) => !line.trim())) {
			return [`${locale}: "${key}" has an empty line`];
		}
		if (listValues(messages[key]) !== listValues(base[key])) {
			return [
				`${locale}: "${key}" needs the values ${listValues(base[key]) || '(none)'}`,
			];
		}
		return [];
	});
}

async function findCharactersWithoutFont(
	messages: Messages,
): Promise<string[]> {
	const styles = await Bun.file(join(root, 'src/japanese-font.css')).text();
	const ranges = [...styles.matchAll(/U\+([0-9a-f]+)(?:-([0-9a-f]+))?/g)].map(
		([, first, last = first]) => [parseInt(first, 16), parseInt(last, 16)],
	);
	const isCovered = (code: number): boolean =>
		// Latin comes from the font of the other languages.
		code < 0x80 ||
		ranges.some(([first, last]) => first <= code && code <= last);

	const missing = [...new Set(Object.values(messages).join(''))].filter(
		(character) => !isCovered(character.codePointAt(0)!),
	);

	return missing.length === 0
		? []
		: [`ja: the font lacks ${missing.join(' ')}, run "mise run font:japanese"`];
}

const base = await readMessages(baseLocale);
const problems = await findCharactersWithoutFont(await readMessages('ja'));
for (const locale of locales) {
	problems.push(...compare(locale, await readMessages(locale), base));
}

if (problems.length > 0) {
	console.error(problems.join('\n'));
	process.exit(1);
}

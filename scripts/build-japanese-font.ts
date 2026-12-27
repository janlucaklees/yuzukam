/**
 * Cuts the Japanese font down to the characters of messages/ja.json and all kana, and writes it with the
 * rule that loads it. The full font is 5 MB. `mise run font:japanese` runs it; it needs the internet.
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SOURCE =
	'https://raw.githubusercontent.com/google/fonts/63082b6587710953689e74734d9af6ea1ca649b8/ofl/mochiypopone/MochiyPopOne-Regular.ttf';
const CHECKSUM =
	'9e009430e1316c271a5f34759c6b65fc343c4e806f193042528887e7235a92c6';

const root = join(import.meta.dir, '..');
const FONT = 'mochiy-pop-one-japanese-400.woff2';

// All of hiragana and katakana the font has, so that most new texts need no new font. Latin comes from Chewy.
const KANA = [
	[0x3041, 0x3096],
	[0x3099, 0x309a],
	[0x309d, 0x309e],
	[0x30a1, 0x30fe],
];
// Not in the messages: the name of the language, and what people call their devices. A character that is
// not in the font looks different from its neighbours.
const NAMES =
	'日本語 子供部屋 寝室 居間 台所 書斎 和室 洋室 玄関 一二三階 父母 兄弟姉妹 祖父母 携帯電話 古 新 大小';

async function download(): Promise<ArrayBuffer> {
	const response = await fetch(SOURCE);
	if (!response.ok) throw new Error(`${SOURCE}: ${response.status}`);

	const font = await response.arrayBuffer();
	if (new Bun.CryptoHasher('sha256').update(font).digest('hex') !== CHECKSUM) {
		throw new Error(`${SOURCE} is not the font it used to be.`);
	}
	return font;
}

function toRange([first, last]: number[]): string {
	const start = `U+${first.toString(16)}`;
	return first === last ? start : `${start}-${last.toString(16)}`;
}

const messages = await Bun.file(join(root, 'messages/ja.json')).text();
const characters = new Set(
	[...(messages + NAMES)]
		.map((character) => character.codePointAt(0)!)
		.filter((code) => code > 0x7f),
);
for (const [first, last] of KANA) {
	for (let code = first; code <= last; code++) characters.add(code);
}

const ranges: number[][] = [];
for (const code of [...characters].sort((a, b) => a - b)) {
	const previous = ranges.at(-1);
	if (previous?.[1] === code - 1) previous[1] = code;
	else ranges.push([code, code]);
}

const downloads = await mkdtemp(join(tmpdir(), 'yuzukam-font-'));
try {
	const full = join(downloads, 'full.ttf');
	await Bun.write(full, await download());
	// It fails when the font lacks one of the characters.
	await Bun.$`pyftsubset ${full} --unicodes=${ranges.map(toRange).join(',')} --no-ignore-missing-unicodes ${'--layout-features=*'} --flavor=woff2 --output-file=${join(root, 'static/fonts', FONT)}`;
} finally {
	await rm(downloads, { recursive: true });
}

await Bun.write(
	join(root, 'src/japanese-font.css'),
	`/* Written by scripts/build-japanese-font.ts. */
@font-face {
	font-family: 'Mochiy Pop One';
	font-style: normal;
	font-weight: 400;
	font-display: swap;
	src: url('/fonts/${FONT}') format('woff2');
	unicode-range:
		${ranges.map(toRange).join(',\n\t\t')};
}
`,
);

"""Run by build-japanese-font.sh."""

import sys
from pathlib import Path

from fontTools import subset

FONT = "static/fonts/mochiy-pop-one-japanese-400.woff2"
STYLES = "src/japanese-font.css"

# All of hiragana and katakana, so that most new texts need no new font. Latin comes from Chewy.
KANA = range(0x3041, 0x3100)
# Not in the messages: the name of the language, and what people call their devices. A character that is
# not in the font looks different from its neighbours.
NAMES = "日本語 子供部屋 寝室 居間 台所 書斎 和室 洋室 玄関 一二三階 父母 兄弟姉妹 祖父母 携帯電話 古 新 大小"
MESSAGES = Path("messages/ja.json").read_text(encoding="utf-8")

options = subset.Options(flavor="woff2", layout_features=["*"])
font = subset.load_font(sys.argv[1], options)
wanted = {ord(character) for character in MESSAGES + NAMES if ord(character) > 0x7F} | set(KANA)
characters = sorted(wanted & font.getBestCmap().keys())

subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=characters)
subsetter.subset(font)
subset.save_font(font, FONT, options)

ranges = []
for character in characters:
    if ranges and ranges[-1][1] == character - 1:
        ranges[-1][1] = character
    else:
        ranges.append([character, character])

unicode_range = ",\n\t\t".join(
    f"U+{first:x}" if first == last else f"U+{first:x}-{last:x}" for first, last in ranges
)
Path(STYLES).write_text(
    f"""/* Written by scripts/build-japanese-font.sh. */
@font-face {{
	font-family: 'Mochiy Pop One';
	font-style: normal;
	font-weight: 400;
	font-display: swap;
	src: url('/fonts/{Path(FONT).name}') format('woff2');
	unicode-range:
		{unicode_range};
}}
"""
)

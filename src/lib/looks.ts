/** How an element looks at a point of its way, from 0 (gone) to 1 (as its styles say). */
type Look = (progress: number) => Keyframe;

/** Appears where it is. */
export function fade(element: Element): Look {
	const opacity = Number(getComputedStyle(element).opacity);

	return (progress) => ({ opacity: progress * opacity });
}

/** Grows from the side to its full width. */
export function slide(element: Element): Look {
	const width = parseFloat(getComputedStyle(element).width);

	return (progress) => ({
		overflow: 'hidden',
		// Its shadow would be there from the start otherwise.
		opacity: Math.min(progress * 20, 1),
		width: `${progress * width}px`,
	});
}

export { type Look };

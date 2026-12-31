import type { JSX } from '@solidjs/web';
import { createEffect, createSignal, Show } from 'solid-js';

import type { Look } from '$lib/looks';

/** How finely an animation is described. Enough for looks that don't change evenly. */
const STEPS = 20;

interface Props {
	isOpen: boolean;
	/** In milliseconds. */
	duration: number;
	/** Of a CSS animation. */
	easing: string;
	/** Reads from an element how it looks at each point of the way, from 0 (gone) to 1 (open). */
	look: (element: Element) => Look;
	class: string;
	testId?: string;
	children?: JSX.Element;
}

/**
 * An element that comes and goes with an animation, and is there until the last one has ended. It can turn back halfway.
 */
export default function Transition(props: Props): JSX.Element {
	const [isPresent, setIsPresent] = createSignal<boolean>(
		(wasPresent) => props.isOpen || (wasPresent ?? false),
	);

	return (
		<Show when={isPresent()}>
			<Animated {...props} onGone={() => setIsPresent(false)} />
		</Show>
	);
}

function Animated(props: Props & { onGone: () => void }): JSX.Element {
	let element!: HTMLDivElement;
	let look: Look | undefined;
	let animation: Animation | undefined;
	let start = 0;
	let end = 0;

	/** Where on its way the element is right now. */
	function locate(): number {
		const progress = animation?.effect?.getComputedTiming().progress;
		return typeof progress === 'number'
			? start + (end - start) * progress
			: end;
	}

	createEffect(
		() => props.isOpen,
		(isOpen) => {
			look ??= props.look(element);
			start = locate();
			end = isOpen ? 1 : 0;
			// What disappears must not catch what is meant for the page behind it.
			element.inert = !isOpen;
			animation?.cancel();
			animation = element.animate(
				Array.from({ length: STEPS + 1 }, (_, step) =>
					look!(start + ((end - start) * step) / STEPS),
				),
				{
					duration: props.duration * Math.abs(end - start),
					easing: props.easing,
					// Gone until it is removed.
					fill: isOpen ? 'none' : 'forwards',
				},
			);
			animation.onfinish = () => {
				if (!isOpen) {
					props.onGone();
				}
			};
		},
	);

	return (
		<div ref={element} data-testid={props.testId} class={props.class}>
			{props.children}
		</div>
	);
}

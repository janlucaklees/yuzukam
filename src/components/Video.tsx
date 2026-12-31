import type { JSX } from '@solidjs/web';
import { createEffect } from 'solid-js';

interface Props {
	stream: MediaStream;
	muted: boolean;
	/** The browser refused to play with sound, and so does not play at all. */
	onSoundBlocked?: () => void;
}

/**
 * Not written as `<video>`: Solid copies its elements from a template, and in Safari on iOS 27.0 to 27.2 a copied one
 * stays black with a live picture.
 */
export default function Video(props: Props): JSX.Element {
	const video = document.createElement('video');
	video.setAttribute('data-testid', 'screen-video');
	video.className = 'h-full w-full object-cover';
	video.autoplay = true;

	createEffect(
		() => ({ stream: props.stream, isMuted: props.muted }),
		({ stream, isMuted }) => {
			// First, because browsers may refuse to play sound until someone has touched the page.
			video.muted = isMuted;
			if (video.srcObject !== stream) {
				video.srcObject = stream;
			}

			void play(isMuted);
		},
	);

	async function play(isMuted: boolean): Promise<void> {
		try {
			await video.play();
		} catch (error: unknown) {
			if (
				!isMuted &&
				error instanceof DOMException &&
				error.name === 'NotAllowedError'
			) {
				props.onSoundBlocked?.();
			}
		}
	}

	return video;
}

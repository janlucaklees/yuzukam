import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';

import Video from '$components/Video';

interface Props {
	class?: string;
	ref?: (element: HTMLElement) => void;
	stream: MediaStream | undefined;
	muted?: boolean;
	/** The browser refused to play with sound, and so does not play at all. */
	onSoundBlocked?: () => void;
	info?: JSX.Element;
	/** Shown in the middle of the picture. */
	notice?: JSX.Element;
	controls?: JSX.Element;
	testId?: string;
}

export default function Screen(props: Props): JSX.Element {
	return (
		<div
			class={[
				'relative aspect-4/3 min-h-0 overflow-clip rounded-lg bg-gray-300',
				props.class,
			]}
			ref={(element) => props.ref?.(element)}
			data-testid={props.testId}
		>
			<Show when={props.stream} fallback={<LoadingAnimation />}>
				{(stream) => (
					<Video
						stream={stream()}
						muted={props.muted ?? true}
						onSoundBlocked={() => props.onSoundBlocked?.()}
					/>
				)}
			</Show>

			{/* Asks only whether they are given. Reading one creates it. */}
			<Show when={'info' in props}>
				<div
					data-testid="screen-info"
					class="absolute top-2 left-2 flex items-center gap-2 rounded-full bg-yellow-200 px-3 py-1 text-xs"
				>
					{props.info}
				</div>
			</Show>

			<Show when={'notice' in props}>
				<div class="absolute inset-0 flex items-center justify-center p-4">
					{props.notice}
				</div>
			</Show>

			<Show when={'controls' in props}>
				<div class="absolute right-2 bottom-2 flex gap-2">{props.controls}</div>
			</Show>
		</div>
	);
}

function LoadingAnimation(): JSX.Element {
	return (
		<div class="absolute top-1/2 left-1/2 flex -translate-1/2 gap-1">
			<div class="size-6 animate-bounce rounded-full bg-yellow-200 [animation-delay:-0.3s]" />
			<div class="size-6 animate-bounce rounded-full bg-yellow-200 [animation-delay:-0.15s]" />
			<div class="size-6 animate-bounce rounded-full bg-yellow-200" />
		</div>
	);
}

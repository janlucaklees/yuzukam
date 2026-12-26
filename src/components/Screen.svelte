<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		class?: string;
		root?: HTMLElement;
		stream: MediaStream | undefined;
		muted?: boolean;
		/** The browser refused to play with sound, and so does not play at all. */
		onSoundBlocked?: () => void;
		info?: Snippet;
		/** Shown in the middle of the picture. */
		notice?: Snippet;
		controls?: Snippet;
		testId?: string;
	}

	let {
		class: clazz = '',
		root = $bindable(),
		stream,
		muted = true,
		onSoundBlocked,
		info,
		notice,
		controls,
		testId,
	}: Props = $props();

	let video: HTMLVideoElement | undefined = $state();

	$effect(() => {
		if (!video || !stream) {
			return;
		}

		if (video.srcObject !== stream) {
			video.srcObject = stream;
		}

		void play(video, muted);
	});

	// Browsers may refuse to play sound until someone has touched the page.
	async function play(
		video: HTMLVideoElement,
		isMuted: boolean,
	): Promise<void> {
		try {
			await video.play();
		} catch (error: unknown) {
			if (
				!isMuted &&
				error instanceof DOMException &&
				error.name === 'NotAllowedError'
			) {
				onSoundBlocked?.();
			}
		}
	}
</script>

<div
	class="relative aspect-4/3 min-h-0 overflow-clip rounded-lg bg-gray-300 {clazz}"
	bind:this={root}
	data-testid={testId}
>
	{#if stream}
		<video
			data-testid="screen-video"
			bind:this={video}
			class="h-full w-full object-cover"
			autoplay
			{muted}
		></video>
	{:else}
		<!-- loading animation -->
		<div class="absolute top-1/2 left-1/2 flex -translate-1/2 gap-1">
			<div
				class="size-6 animate-bounce rounded-full bg-yellow-200 [animation-delay:-0.3s]"
			></div>
			<div
				class="size-6 animate-bounce rounded-full bg-yellow-200 [animation-delay:-0.15s]"
			></div>
			<div class="size-6 animate-bounce rounded-full bg-yellow-200"></div>
		</div>
	{/if}

	{#if info}
		<div
			data-testid="screen-info"
			class="absolute top-2 left-2 flex items-center gap-2 rounded-full bg-yellow-200 px-3 py-1 text-xs"
		>
			{@render info?.()}
		</div>
	{/if}

	{#if notice}
		<div class="absolute inset-0 flex items-center justify-center p-4">
			{@render notice()}
		</div>
	{/if}

	{#if controls}
		<div class="absolute right-2 bottom-2 flex gap-2">
			{@render controls?.()}
		</div>
	{/if}
</div>

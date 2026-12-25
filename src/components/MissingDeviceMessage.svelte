<script lang="ts">
	import { type } from '$stores/type';

	import type { MissingDevice } from '$lib/findMissingDevice';
	import pickOne from '$lib/pickOne';

	import Message from '$components/Message.svelte';

	interface Props {
		missingDevice: MissingDevice;
	}

	let { missingDevice }: Props = $props();

	const EXPLANATIONS: Record<MissingDevice, string> = {
		camera: 'This device has no camera.',
		microphone: 'This device has no microphone.',
		'camera-or-microphone': 'This device is missing a camera, a microphone or both.'
	};
</script>

<Message
	testId="message-no-device"
	imageSource="yuzu_searching.png"
	message={pickOne([
		'Uh-oh... I can’t find everything I need!',
		'Hmm... something is missing here!',
		'Huh? I looked everywhere, but something is missing!'
	])}
	hint="{EXPLANATIONS[
		missingDevice
	]} To send from it, please connect what is missing. I’ll go on by myself then."
>
	<button
		type="button"
		data-testid="watch-instead"
		onclick={() => type.set('monitor')}
		class="mb-6 cursor-pointer rounded-xl bg-yellow-300 px-6 py-3 text-2xl outline-offset-2 outline-gray-800 hover:bg-yellow-400 focus-visible:outline-4"
	>
		Watch instead
	</button>
</Message>

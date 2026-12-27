<script lang="ts">
	import { m } from '$paraglide/messages';

	import { type } from '$stores/type';

	import type { MissingDevice } from '$lib/findMissingDevice';
	import pickLine from '$lib/pickLine';

	import Message from '$components/Message.svelte';

	interface Props {
		missingDevice: MissingDevice;
	}

	let { missingDevice }: Props = $props();

	const HINTS: Record<MissingDevice, () => string> = {
		camera: m.missing_device_hint_camera,
		microphone: m.missing_device_hint_microphone,
		'camera-or-microphone': m.missing_device_hint_camera_or_microphone,
	};
</script>

<Message
	testId="message-no-device"
	imageSource="yuzu_searching.png"
	message={pickLine(m.missing_device())}
	hint={HINTS[missingDevice]()}
>
	<button
		type="button"
		data-testid="keep-with-me"
		onclick={() => type.set('monitor')}
		class="mb-6 cursor-pointer rounded-xl bg-yellow-300 px-6 py-3 text-2xl outline-offset-2 outline-gray-800 hover:bg-yellow-400 focus-visible:outline-4"
	>
		{m.keep_with_me()}
	</button>
</Message>

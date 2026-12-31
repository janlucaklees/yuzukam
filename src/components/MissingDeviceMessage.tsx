import type { JSX } from '@solidjs/web';

import { m } from '$paraglide/messages';

import { setType } from '$stores/type';

import type { MissingDevice } from '$lib/findMissingDevice';
import pickLine from '$lib/pickLine';

import Message from '$components/Message';

interface Props {
	missingDevice: MissingDevice;
}

const HINTS: Record<MissingDevice, () => string> = {
	camera: m.missing_device_hint_camera,
	microphone: m.missing_device_hint_microphone,
	'camera-or-microphone': m.missing_device_hint_camera_or_microphone,
};

export default function MissingDeviceMessage(props: Props): JSX.Element {
	return (
		<Message
			testId="message-no-device"
			imageSource="yuzu_searching.png"
			message={pickLine(m.missing_device())}
			hint={HINTS[props.missingDevice]()}
		>
			<button
				type="button"
				data-testid="keep-with-me"
				onClick={() => setType('monitor')}
				class="mb-6 cursor-pointer rounded-xl bg-yellow-300 px-6 py-3 text-2xl outline-offset-2 outline-gray-800 hover:bg-yellow-400 focus-visible:outline-4"
			>
				{m.keep_with_me()}
			</button>
		</Message>
	);
}

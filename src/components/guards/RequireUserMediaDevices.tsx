import type { JSX } from '@solidjs/web';
import { createSignal, onSettled, Show } from 'solid-js';

import createListener from '$lib/createListener';
import {
	findMissingDevice,
	findUnlistedDevice,
	type MissingDevice,
} from '$lib/findMissingDevice';

import MissingDeviceMessage from '$components/MissingDeviceMessage';

interface Props {
	children: JSX.Element;
}

/** Needs the permission to use camera and microphone. */
export default function RequireUserMediaDevices(props: Props): JSX.Element {
	const [isChecked, setIsChecked] = createSignal(false);
	const [missingDevice, setMissingDevice] = createSignal<MissingDevice>();
	let latestCheck = 0;

	onSettled(() => void check());
	createListener(navigator.mediaDevices, 'devicechange', () => void check());

	async function check(): Promise<void> {
		const thisCheck = ++latestCheck;

		// With both listed there is no need to open them.
		const result = (await findUnlistedDevice()) && (await findMissingDevice());

		if (thisCheck === latestCheck) {
			setMissingDevice(result);
			setIsChecked(true);
		}
	}

	return (
		<Show
			when={missingDevice()}
			fallback={<Show when={isChecked()}>{props.children}</Show>}
		>
			{(missingDevice) => (
				<MissingDeviceMessage missingDevice={missingDevice()} />
			)}
		</Show>
	);
}

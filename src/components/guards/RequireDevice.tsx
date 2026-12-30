import type { JSX } from '@solidjs/web';
import { createSignal, onSettled, Show } from 'solid-js';

import { getDevice, type Device } from '$lib/family/device';

interface Props {
	children: (device: Device) => JSX.Element;
}

export default function RequireDevice(props: Props): JSX.Element {
	// Takes a blink.
	const [device, setDevice] = createSignal<Device>();
	onSettled(() => void getDevice().then(setDevice));

	return (
		<Show when={device()} keyed>
			{(device) => props.children(device)}
		</Show>
	);
}

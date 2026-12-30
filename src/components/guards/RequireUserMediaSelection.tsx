import type { JSX } from '@solidjs/web';
import {
	createEffect,
	createMemo,
	createSignal,
	Match,
	onSettled,
	Show,
	Switch,
} from 'solid-js';

import {
	selectedVideoInput,
	setSelectedVideoInput,
} from '$stores/selectedVideoInput';
import {
	selectedAudioInput,
	setSelectedAudioInput,
} from '$stores/selectedAudioInput';
import { loadMediaDevices, mediaDevices } from '$stores/mediaDevices';

import determineMediaDevice from '$lib/determineMediaDevice';

import UserMediaSelect from '$components/UserMediaSelect';

interface Props {
	children: JSX.Element;
}

export default function RequireUserMediaSelection(props: Props): JSX.Element {
	const [isInitializing, setIsInitializing] = createSignal(true);
	onSettled(() => void loadMediaDevices().then(() => setIsInitializing(false)));

	const availableAudioDevices = createMemo(() =>
		mediaDevices().filter(({ kind }) => kind === 'audioinput'),
	);
	const availableVideoDevices = createMemo(() =>
		mediaDevices().filter(({ kind }) => kind === 'videoinput'),
	);

	/** The ids of the devices to be used, unless someone has to choose. */
	const determined = createMemo(() => {
		const audioDevice = determineMediaDevice(
			availableAudioDevices(),
			selectedAudioInput(),
		);
		const videoDevice = determineMediaDevice(
			availableVideoDevices(),
			selectedVideoInput(),
		);

		// A device that is still hidden has no id, and must not replace what was chosen before.
		return (
			audioDevice &&
			videoDevice && {
				audio: audioDevice.deviceId || selectedAudioInput(),
				video: videoDevice.deviceId || selectedVideoInput(),
			}
		);
	});

	createEffect(
		() => (isInitializing() ? undefined : determined()),
		(devices) => {
			if (devices) {
				setSelectedAudioInput(devices.audio);
				setSelectedVideoInput(devices.video);
			}
		},
	);

	/** Only then, or the camera would start with the wrong ones and then once more. */
	const isStored = createMemo(
		() =>
			determined()?.audio === selectedAudioInput() &&
			determined()?.video === selectedVideoInput(),
	);

	return (
		<Show when={!isInitializing()}>
			<Switch>
				<Match when={isStored()}>{props.children}</Match>
				<Match when={!determined()}>
					<UserMediaSelect
						availableAudioDevices={availableAudioDevices()}
						availableVideoDevices={availableVideoDevices()}
						onConfirm={({ selectedAudioInputId, selectedVideoInputId }) => {
							setSelectedAudioInput(selectedAudioInputId);
							setSelectedVideoInput(selectedVideoInputId);
						}}
					/>
				</Match>
			</Switch>
		</Show>
	);
}

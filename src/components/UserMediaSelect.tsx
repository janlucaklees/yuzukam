import type { JSX } from '@solidjs/web';
import { createSignal, For, onCleanup, onSettled } from 'solid-js';

import { m } from '$paraglide/messages';

import destroyStream from '$lib/destroyStream';

import Screen from '$components/Screen';
import Select from '$components/Select';

interface Props {
	availableAudioDevices: MediaDeviceInfo[];
	availableVideoDevices: MediaDeviceInfo[];
	onConfirm: ({
		selectedAudioInputId,
		selectedVideoInputId,
	}: {
		selectedAudioInputId: string;
		selectedVideoInputId: string;
	}) => void;
}

export default function UserMediaSelect(props: Props): JSX.Element {
	const [currentVideoInputId, setCurrentVideoInputId] = createSignal<string>(
		() => props.availableVideoDevices[0].deviceId,
	);
	const [currentAudioInputId, setCurrentAudioInputId] = createSignal<string>(
		() => props.availableAudioDevices[0].deviceId,
	);

	/** By the id of their camera. */
	const [streams, setStreams] = createSignal<ReadonlyMap<string, MediaStream>>(
		new Map(),
	);
	const openedStreams: MediaStream[] = [];
	let isDestroyed = false;

	onSettled(() => {
		props.availableVideoDevices.forEach(async ({ deviceId }) => {
			const stream = await navigator.mediaDevices.getUserMedia({
				video: { deviceId: { exact: deviceId } },
			});

			// The selection can be over before the camera has opened.
			if (isDestroyed) {
				destroyStream(stream);
				return;
			}

			openedStreams.push(stream);
			setStreams((streams) => new Map(streams).set(deviceId, stream));
		});
	});

	onCleanup(() => {
		isDestroyed = true;
		openedStreams.forEach(destroyStream);
	});

	function confirmSelection(): void {
		props.onConfirm({
			selectedAudioInputId: currentAudioInputId(),
			selectedVideoInputId: currentVideoInputId(),
		});
	}

	return (
		<div
			data-testid="device-selection"
			class="relative mx-auto flex h-svh max-w-3xl flex-col px-2 py-2"
		>
			<div class="rounded-lg bg-gray-300 p-4">
				<div class="flex items-center justify-between">
					<div class="text-2xl">{m.device_selection_title()}</div>

					<button
						data-testid="device-selection-confirm-top"
						class="cursor-pointer rounded-lg bg-yellow-200 px-4 py-2"
						onClick={confirmSelection}
					>
						{m.device_selection_confirm()}
					</button>
				</div>

				{m.device_selection_hint()}

				<div class="mt-4 flex min-w-0 overflow-clip rounded-lg bg-white outline-yellow-400 focus-within:outline-4">
					<div class="bg-yellow-200 py-2 pr-2 pl-4">{m.microphone()}</div>
					<Select
						testId="device-selection-microphone"
						value={currentAudioInputId()}
						options={props.availableAudioDevices.map((device) => ({
							value: device.deviceId,
							label: device.label,
						}))}
						onChange={setCurrentAudioInputId}
					/>
				</div>

				<div class="mt-4 flex min-w-0 flex-col overflow-clip rounded-lg bg-white outline-yellow-400 focus-within:outline-4">
					<div class="bg-yellow-200 py-2 pr-2 pl-4">{m.camera()}</div>

					<div class="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
						<For
							each={props.availableVideoDevices}
							keyed={(device) => device.deviceId}
						>
							{(device) => (
								<label
									data-testid="device-selection-camera"
									class="flex cursor-pointer flex-col overflow-clip rounded-lg"
								>
									<Screen
										stream={streams().get(device().deviceId)}
										class="rounded-none"
									/>

									<div class="bg-yellow-200 py-2 pr-2 pl-4">
										<input
											data-testid={`device-selection-camera-choice-${device().label}`}
											type="radio"
											name="camera"
											value={device().deviceId}
											checked={device().deviceId === currentVideoInputId()}
											onChange={() => setCurrentVideoInputId(device().deviceId)}
										/>{' '}
										{device().label}
									</div>
								</label>
							)}
						</For>
					</div>
				</div>

				<div class="mt-4 flex items-center justify-end">
					<button
						data-testid="device-selection-confirm-bottom"
						class="cursor-pointer rounded-lg bg-yellow-200 px-4 py-2"
						onClick={confirmSelection}
					>
						{m.device_selection_confirm()}
					</button>
				</div>
			</div>
		</div>
	);
}

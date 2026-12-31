import type { JSX } from '@solidjs/web';
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	onCleanup,
	Show,
	useContext,
} from 'solid-js';

import { PeersContext } from '../contexts';

import { m } from '$paraglide/messages';

import { selectedVideoInput } from '$stores/selectedVideoInput';
import { selectedAudioInput } from '$stores/selectedAudioInput';

import UserMediaService from '$lib/UserMediaService';
import filterPeersByType from '$lib/filterPeersByType';
import pickLine from '$lib/pickLine';

import Transmitter from '$components/Transmitter';
import LocalScreen from '$components/LocalScreen';
import Message from '$components/Message';
import Recovering from '$components/Recovering';

// Without an id, because the browser hides it, any device will do.
function exactly(deviceId: string): ConstrainDOMString | undefined {
	return deviceId === '' ? undefined : { exact: deviceId };
}

// Not every error a browser gives here is an `Error`, and some come without a message.
function describeError(error: unknown): string {
	const { name, message } = error as Partial<Error>;

	return message || name || String(error);
}

export default function Camera(): JSX.Element {
	const peers = useContext(PeersContext);
	const monitors = createMemo(() => filterPeersByType(peers.all(), 'monitor'));

	const [stream, setStream] = createSignal<MediaStream>();
	const [error, setError] = createSignal<string>();

	const userMediaService = new UserMediaService();
	const [enabledState, setEnabledState] = createSignal(
		userMediaService.getEnabledState(),
	);
	onCleanup(() => userMediaService.destroy());

	userMediaService.on('stream', (newStream) => {
		setStream(newStream);
		setError(undefined);
	});

	userMediaService.on('enabled-state', (newState) => setEnabledState(newState));

	userMediaService.on('error', (newError) => {
		console.error(newError);
		setError(describeError(newError));
	});

	// Starts the stream, and starts it again whenever another device is chosen.
	createEffect(
		() => ({
			audio: { deviceId: exactly(selectedAudioInput()) },
			video: { deviceId: exactly(selectedVideoInput()) },
		}),
		(constraints) => void userMediaService.updateConstraints(constraints),
	);

	return (
		<Show
			when={error()}
			fallback={
				<div class="relative mx-auto flex h-svh max-w-3xl flex-col px-2 py-2">
					<LocalScreen
						mediaStream={stream()}
						name={m.own_picture()}
						testId="local-screen"
						isVideoEnabled={enabledState().video}
						isAudioEnabled={enabledState().audio}
						onToggleVideo={(isEnabled) =>
							userMediaService.setEnabledState({ video: isEnabled })
						}
						onToggleAudio={(isEnabled) =>
							userMediaService.setEnabledState({ audio: isEnabled })
						}
					/>

					<Show when={stream()}>
						{(stream) => (
							<div class="mt-2 flex flex-col gap-2 flat:absolute flat:top-12 flat:left-4 flat:mt-0">
								<For each={monitors()} keyed={(peer) => peer.session}>
									{(peer) => (
										<Recovering>
											<Transmitter peer={peer()} stream={stream()} />
										</Recovering>
									)}
								</For>
							</div>
						)}
					</Show>
				</div>
			}
		>
			{(error) => (
				<Message
					testId="message-camera-error"
					imageSource="yuzu_confused.png"
					message={pickLine(m.camera_error())}
					hint={m.camera_error_hint({ error: error() })}
				/>
			)}
		</Show>
	);
}

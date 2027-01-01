import type { JSX } from '@solidjs/web';
import {
	createEffect,
	createMemo,
	createSignal,
	onCleanup,
	Show,
	untrack,
	useContext,
} from 'solid-js';

import { DetailsContext, PeersContext, SocketContext } from '../contexts';

import { m } from '$paraglide/messages';

import type { Peer } from '$types/Peer';
import type { NetworkComparison } from '$types/transport';

import createListener from '$lib/createListener';
import createPatience from '$lib/createPatience';
import PeerConnectionHandler from '$lib/PeerConnectionHandler';
import { isAudible, setAudible } from '$lib/audibleCameras';

import ContractOutline from '$components/icons/ContractOutline';
import ExpandOutline from '$components/icons/ExpandOutline';
import VolumeHigh from '$components/icons/VolumeHigh';
import VolumeMute from '$components/icons/VolumeMute';
import BatteryIndicator from '$components/BatteryIndicator';
import ToggleButtonIcon from '$components/ToggleButtonIcon';
import ConnectionStateIndicator from '$components/ConnectionStateIndicator';
import NoConnectionNotice from '$components/NoConnectionNotice';
import Screen from './Screen';

interface Props {
	/** Always the same device. */
	peer: Peer;
}

export default function Receiver(props: Props): JSX.Element {
	const socket = useContext(SocketContext);
	const peers = useContext(PeersContext);
	const ownDetails = useContext(DetailsContext);

	const uuid = untrack(() => props.peer.uuid);

	const [connectionState, setConnectionState] =
		createSignal<RTCPeerConnectionState>();
	const patience = createPatience(connectionState);
	const [network, setNetwork] = createSignal<NetworkComparison>();
	const [remoteStream, setRemoteStream] = createSignal<MediaStream>();
	const [isSoundOn, setIsSoundOn] = createSignal(isAudible(uuid));
	const [isSoundBlocked, setIsSoundBlocked] = createSignal(false);
	const isMuted = createMemo(() => !isSoundOn() || isSoundBlocked());

	let screen: HTMLElement | undefined;
	const [isFullscreen, setIsFullscreen] = createSignal(false);
	createListener(document, 'fullscreenchange', () =>
		setIsFullscreen(document.fullscreenElement === screen),
	);

	const channel = socket.createChannel(uuid);
	onCleanup(() => channel.close());
	channel.onMessage('description', ({ network }) =>
		setNetwork(network ?? 'unknown'),
	);
	const connection = new PeerConnectionHandler(channel, untrack(ownDetails));
	onCleanup(() => connection.close());

	connection.on('stream', (stream) => setRemoteStream(stream));
	connection.on('details', (details) => peers.update(uuid, { details }));
	connection.on('connectionstatechange', (newState) => {
		setConnectionState(newState);
		// What was said for this connection does not count for the next one.
		if (newState === 'connected') {
			setNetwork(undefined);
		}
	});
	connection.setToReceive();

	createEffect(ownDetails, (details) => connection.setDetails(details), {
		defer: true,
	});

	// A running connection goes on without the server. Once it is lost too, the camera is gone; it says so
	// itself when it is back.
	const isGone = createMemo(
		() => !props.peer.isReachable && connectionState() !== 'connected',
	);
	createEffect(isGone, (isGone) => {
		if (isGone) {
			peers.delete(uuid);
		}
	});

	function toggleAudio(isEnabled: boolean): void {
		setIsSoundOn(isEnabled);
		setIsSoundBlocked(false);

		setAudible(uuid, isEnabled);
	}

	function toggleFullscreen(isEnabled: boolean): void {
		const change = isEnabled
			? screen?.requestFullscreen()
			: document.exitFullscreen();

		change?.catch((error: unknown) => console.error(error));
	}

	function describe(): string {
		const name = props.peer.details?.name;
		// Once the notice is there, the name tells which camera it is about.
		if (patience() === 'usual' || (patience() === 'over' && name)) {
			return name ?? m.connecting();
		}

		return m.connecting_slowly();
	}

	return (
		<Screen
			testId={`remote-screen-${uuid}`}
			stream={remoteStream()}
			ref={(element) => {
				screen = element;
			}}
			muted={isMuted()}
			onSoundBlocked={() => setIsSoundBlocked(true)}
			info={
				<>
					<ConnectionStateIndicator state={connectionState()} />
					{describe()}
					<Show when={props.peer.details?.batteryStatus}>
						{(batteryStatus) => (
							<BatteryIndicator
								level={batteryStatus().level}
								isCharging={batteryStatus().isCharging}
							/>
						)}
					</Show>
				</>
			}
			controls={
				<>
					<ToggleButtonIcon
						testId="toggle-sound"
						isEnabled={!isMuted()}
						onToggle={toggleAudio}
						iconEnabled={VolumeHigh}
						iconDisabled={VolumeMute}
						size={18}
					/>
					{/* Phones like the iPhone can't show just a part of the page in fullscreen. */}
					<Show when={document.fullscreenEnabled}>
						<ToggleButtonIcon
							testId="toggle-fullscreen"
							isEnabled={isFullscreen()}
							onToggle={toggleFullscreen}
							iconEnabled={ContractOutline}
							iconDisabled={ExpandOutline}
							size={18}
						/>
					</Show>
				</>
			}
			notice={
				<Show
					when={patience() !== 'over' && isSoundBlocked()}
					fallback={
						<Show when={patience() === 'over'}>
							<NoConnectionNotice network={network()} />
						</Show>
					}
				>
					<button
						type="button"
						data-testid="sound-blocked"
						onClick={() => toggleAudio(true)}
						class="flex cursor-pointer items-center gap-3 rounded-xl bg-yellow-200 px-6 py-4 text-2xl"
					>
						<VolumeMute size={32} />
						{m.sound_blocked({
							name: props.peer.details?.name ?? m.unknown_device(),
						})}
					</button>
				</Show>
			}
		/>
	);
}

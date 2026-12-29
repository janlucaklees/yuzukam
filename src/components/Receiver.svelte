<script lang="ts">
	import { onMount, onDestroy, getContext } from 'svelte';
	import type { SvelteMap } from 'svelte/reactivity';
	import type { Readable } from 'svelte/store';
	import {
		ContractOutline,
		ExpandOutline,
		VolumeHigh,
		VolumeMute,
	} from 'svelte-ionicons';

	import { m } from '$paraglide/messages';

	import type { ConnectionState } from '$types/ConnectionState';
	import type { DeviceDetails } from '$types/DeviceDetails';
	import type { Peer } from '$types/Peer';

	import type SignalingSocket from '$lib/SignalingSocket';
	import PeerConnectionHandler from '$lib/PeerConnectionHandler';
	import type SignalingChannel from '$lib/SignalingChannel';
	import { isAudible, setAudible } from '$lib/audibleCameras';

	import BatteryIndicator from '$components/BatteryIndicator.svelte';
	import ToggleButtonIcon from '$components/ToggleButtonIcon.svelte';
	import ConnectionStateIndicator from '$components/ConnectionStateIndicator.svelte';
	import Screen from './Screen.svelte';

	//
	// Props
	interface Props {
		peer: Peer;
	}
	let { peer }: Props = $props();

	//
	// Context
	const socket: SignalingSocket = getContext('socket');
	const peers: SvelteMap<string, Peer> = getContext('peers');
	const ownDetails: Readable<DeviceDetails> = getContext('details');

	//
	// Globals
	let channel: SignalingChannel | undefined;
	let connection: PeerConnectionHandler | undefined;
	let connectionState: ConnectionState | undefined = $state();
	/** Stays until there is a connection that is not refused. */
	let isRefused = $state(false);
	let remoteStream: MediaStream | undefined = $state();
	let isSoundOn = $state(isAudible(peer.uuid));
	let isSoundBlocked = $state(false);
	const isMuted = $derived(!isSoundOn || isSoundBlocked);
	let screen: HTMLElement | undefined = $state();
	let fullscreenElement: Element | null | undefined = $state();
	const isFullscreen = $derived(
		screen !== undefined && fullscreenElement === screen,
	);
	const isReachable = $derived(peer.isReachable);

	onMount(() => {
		channel = socket.createChannel(peer.uuid);
		connection = new PeerConnectionHandler(channel, $ownDetails);
		connection.setToReceive();

		connection.on('stream', (stream) => {
			remoteStream = stream;
		});

		connection.on('details', (details) => {
			const known = peers.get(peer.uuid);
			if (known) {
				peers.set(peer.uuid, { ...known, details });
			}
		});

		connection.on('connectionstatechange', (newState) => {
			connectionState = newState;
			isRefused =
				newState === 'refused' || (isRefused && newState !== 'connected');
		});
	});

	onDestroy(() => {
		connection?.close();
		channel?.close();
	});

	$effect(() => connection?.setDetails($ownDetails));

	// A running connection goes on without the server. Once it is lost too, the camera is gone; it says so
	// itself when it is back.
	$effect(() => {
		if (!isReachable && connectionState !== 'connected') {
			peers.delete(peer.uuid);
		}
	});

	function toggleAudio(isEnabled: boolean): void {
		isSoundOn = isEnabled;
		isSoundBlocked = false;

		setAudible(peer.uuid, isEnabled);
	}

	function toggleFullscreen(isEnabled: boolean): void {
		const change = isEnabled
			? screen?.requestFullscreen()
			: document.exitFullscreen();

		change?.catch((error: unknown) => console.error(error));
	}
</script>

<svelte:document bind:fullscreenElement />

<Screen
	testId="remote-screen-{peer.uuid}"
	stream={remoteStream}
	bind:root={screen}
	muted={isMuted}
	onSoundBlocked={() => (isSoundBlocked = true)}
>
	{#snippet info()}
		<ConnectionStateIndicator state={connectionState} />

		{peer.details?.name ?? m.connecting()}

		{#if peer.details?.batteryStatus}
			<BatteryIndicator
				level={peer.details.batteryStatus.level}
				isCharging={peer.details.batteryStatus.isCharging}
			/>
		{/if}
	{/snippet}
	{#snippet controls()}
		<ToggleButtonIcon
			testId="toggle-sound"
			isEnabled={!isMuted}
			onToggle={(isEnabled: boolean) => toggleAudio(isEnabled)}
			iconEnabled={VolumeHigh}
			iconDisabled={VolumeMute}
			size={18}
		/>
		<!-- Phones like the iPhone can't show just a part of the page in fullscreen. -->
		{#if document.fullscreenEnabled}
			<ToggleButtonIcon
				testId="toggle-fullscreen"
				isEnabled={isFullscreen}
				onToggle={(isEnabled: boolean) => toggleFullscreen(isEnabled)}
				iconEnabled={ContractOutline}
				iconDisabled={ExpandOutline}
				size={18}
			/>
		{/if}
	{/snippet}
	{#snippet notice()}
		{#if isRefused}
			<div
				data-testid="route-refused"
				role="alert"
				class="rounded-xl bg-yellow-200 px-4 py-3 text-center"
			>
				{m.route_refused()}
			</div>
		{:else if isSoundBlocked}
			<button
				type="button"
				data-testid="sound-blocked"
				onclick={() => toggleAudio(true)}
				class="flex cursor-pointer items-center gap-3 rounded-xl bg-yellow-200 px-6 py-4 text-2xl"
			>
				<VolumeMute size="32" />
				{m.sound_blocked({ name: peer.details?.name ?? m.unknown_device() })}
			</button>
		{/if}
	{/snippet}
</Screen>

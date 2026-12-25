<script lang="ts">
	import { onMount, getContext, setContext } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';

	import { uuid } from '$stores/uuid';
	import { type } from '$stores/type';
	import { name } from '$stores/name';

	import { MAX_NAME_LENGTH, type ClientMetadata } from '$types/ClientMetadata';
	import type { Peer } from '$types/Peer';

	import SignalingSocket from '$lib/SignalingSocket';
	import PeerManager from '$lib/PeerManager';
	import BatteryMonitor, { type BatteryMonitorState } from '$lib/BatteryMonitor';

	const { children } = $props();

	const peers = new SvelteMap<string, Peer>();
	setContext('peers', peers);

	const socket: SignalingSocket = getContext('socket');

	let sessionCount = 0;

	let batteryMonitor: BatteryMonitor | undefined;
	let peerManager: PeerManager | undefined;

	onMount(() => {
		batteryMonitor = new BatteryMonitor();

		peerManager = new PeerManager(socket, {
			uuid: $uuid,
			// This is only rendered once a mode is chosen, see RequireModeSelection.
			type: $type!,
			name: announcedName($name),
			batteryStatus: mapBatteryStatus(batteryMonitor.getState())
		});

		//
		// Update peer list
		peerManager.on('peer-started', (peerUuid) => peers.delete(peerUuid));
		peerManager.on('peer-metadata', (peerUuid, metadata) => {
			const session = peers.get(peerUuid)?.session ?? ++sessionCount;
			peers.set(peerUuid, { ...metadata, session, isReachable: true });
		});
		// Whether it is really gone shows the video connection, see Transmitter and Receiver.
		peerManager.on('peer-unreachable', (peerUuid) => {
			const peer = peers.get(peerUuid);
			if (peer) {
				peers.set(peerUuid, { ...peer, isReachable: false });
			}
		});

		peerManager.initialize();

		//
		// Connect to other peers. This comes before any metadata: the others would start a connection on
		// that already, and start over right after.
		peerManager.sendIntroduction();

		//
		// Send metadata updates to all clients
		let unsubscribeType = type.subscribe(() => {
			peerManager!.setMetadata({ type: $type! });
		});
		let unsubscribeName = name.subscribe(() => {
			peerManager!.setMetadata({ name: announcedName($name) });
		});

		batteryMonitor.on('change', () => {
			peerManager!.setMetadata({ batteryStatus: mapBatteryStatus(batteryMonitor!.getState()) });
		});

		//
		// Late initialization of the BatteryMonitor to not block the peer manager from connecting to peers.
		void batteryMonitor.initialize();

		//
		// Return cleanup method
		return (): void => {
			unsubscribeType();

			unsubscribeName();

			void batteryMonitor!.destroy();
			batteryMonitor = undefined;

			peerManager!.destroy();
			peerManager = undefined;
		};
	});

	// A name stored before there was a limit can be longer than the server accepts.
	function announcedName(name: string): string {
		return name.slice(0, MAX_NAME_LENGTH);
	}

	function mapBatteryStatus(
		batteryMonitorState: BatteryMonitorState
	): ClientMetadata['batteryStatus'] {
		if (!batteryMonitorState.isSupported) {
			return undefined;
		}

		return {
			isCharging: batteryMonitorState.isCharging,
			level: batteryMonitorState.level
		};
	}
</script>

{@render children()}

<script lang="ts">
	import { onMount, getContext, setContext } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { derived, writable, type Readable } from 'svelte/store';

	import { type } from '$stores/type';
	import { name } from '$stores/name';

	import { MAX_NAME_LENGTH, type DeviceDetails } from '$types/DeviceDetails';
	import type { Peer } from '$types/Peer';

	import SignalingSocket from '$lib/SignalingSocket';
	import PeerManager from '$lib/PeerManager';
	import BatteryMonitor, {
		type BatteryMonitorState,
	} from '$lib/BatteryMonitor';

	const { children } = $props();

	const peers = new SvelteMap<string, Peer>();
	setContext('peers', peers);

	const batteryStatus = writable<DeviceDetails['batteryStatus']>();

	// What this device tells the others about itself, once it is connected to them.
	const details: Readable<DeviceDetails> = derived(
		[name, batteryStatus],
		([$name, $batteryStatus]) => ({
			// A name stored before there was a limit can be longer than the others accept.
			name: $name.slice(0, MAX_NAME_LENGTH),
			batteryStatus: $batteryStatus,
		}),
	);
	setContext('details', details);

	const socket: SignalingSocket = getContext('socket');

	let sessionCount = 0;

	let batteryMonitor: BatteryMonitor | undefined;
	let peerManager: PeerManager | undefined;

	onMount(() => {
		batteryMonitor = new BatteryMonitor();

		// This is only rendered once a mode is chosen, see RequireModeSelection.
		peerManager = new PeerManager(socket, $type!);

		//
		// Update peer list
		peerManager.on('peer-started', (peerUuid) => peers.delete(peerUuid));
		peerManager.on('peer-present', (uuid, type) => {
			const { session = ++sessionCount, details } = peers.get(uuid) ?? {};
			peers.set(uuid, { uuid, type, details, session, isReachable: true });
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
		// Connect to other peers. This comes before anything else: the others would start a connection on
		// that already, and start over right after.
		peerManager.sendIntroduction();

		let unsubscribeType = type.subscribe(() => {
			peerManager!.setType($type!);
		});

		batteryMonitor.on('change', () => {
			batteryStatus.set(mapBatteryStatus(batteryMonitor!.getState()));
		});

		//
		// Late initialization of the BatteryMonitor to not block the peer manager from connecting to peers.
		void batteryMonitor.initialize();

		//
		// Return cleanup method
		return (): void => {
			unsubscribeType();

			void batteryMonitor!.destroy();
			batteryMonitor = undefined;

			peerManager!.destroy();
			peerManager = undefined;
		};
	});

	function mapBatteryStatus(
		batteryMonitorState: BatteryMonitorState,
	): DeviceDetails['batteryStatus'] {
		if (!batteryMonitorState.isSupported) {
			return undefined;
		}

		return {
			isCharging: batteryMonitorState.isCharging,
			level: batteryMonitorState.level,
		};
	}
</script>

{@render children()}

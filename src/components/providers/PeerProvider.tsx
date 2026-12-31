import type { JSX } from '@solidjs/web';
import {
	createEffect,
	createMemo,
	createSignal,
	onCleanup,
	onSettled,
	untrack,
	useContext,
} from 'solid-js';

import { DetailsContext, PeersContext, SocketContext } from '../../contexts';

import { type } from '$stores/type';
import { name } from '$stores/name';

import { MAX_NAME_LENGTH, type DeviceDetails } from '$types/DeviceDetails';

import createPeerList from '$lib/createPeerList';
import PeerManager from '$lib/PeerManager';
import BatteryMonitor, { type BatteryMonitorState } from '$lib/BatteryMonitor';

interface Props {
	children: JSX.Element;
}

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

export default function PeerProvider(props: Props): JSX.Element {
	const socket = useContext(SocketContext);
	const peers = createPeerList();

	const [batteryStatus, setBatteryStatus] =
		createSignal<DeviceDetails['batteryStatus']>();

	const details = createMemo<DeviceDetails>(() => ({
		// A name stored before there was a limit can be longer than the others accept.
		name: name().slice(0, MAX_NAME_LENGTH),
		batteryStatus: batteryStatus(),
	}));

	let sessionCount = 0;

	const batteryMonitor = new BatteryMonitor();
	// This is only rendered once a mode is chosen, see RequireModeSelection.
	const peerManager = new PeerManager(socket, untrack(type)!);
	onCleanup(() => {
		void batteryMonitor.destroy();
		peerManager.destroy();
	});

	//
	// Update peer list
	peerManager.on('peer-started', (peerUuid) => peers.delete(peerUuid));
	peerManager.on('peer-present', (uuid, type) =>
		peers.set(uuid, (known) => ({
			uuid,
			type,
			details: known?.details,
			session: known?.session ?? ++sessionCount,
			isReachable: true,
		})),
	);
	// Whether it is really gone shows the video connection, see Transmitter and Receiver.
	peerManager.on('peer-unreachable', (peerUuid) =>
		peers.update(peerUuid, { isReachable: false }),
	);

	batteryMonitor.on('change', (state) =>
		setBatteryStatus(mapBatteryStatus(state)),
	);

	createEffect(type, (type) => peerManager.setType(type!), { defer: true });

	onSettled(() => {
		peerManager.initialize();

		// Connect to other peers. This comes before anything else: the others would start a connection on
		// that already, and start over right after.
		peerManager.sendIntroduction();

		// Late initialization of the BatteryMonitor to not block the peer manager from connecting to peers.
		void batteryMonitor.initialize();
	});

	return (
		<PeersContext value={peers}>
			<DetailsContext value={details}>{props.children}</DetailsContext>
		</PeersContext>
	);
}

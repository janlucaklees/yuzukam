import type { JSX } from '@solidjs/web';
import { onCleanup, untrack } from 'solid-js';

import { SocketContext } from '../../contexts';

import createPersistentRune from '$stores/persistentStore';
import { family } from '$stores/family';
import { reachServer } from '$stores/server';

import type { Device } from '$lib/family/device';
import OutdatedReload from '$lib/OutdatedReload';
import SignalingSocket from '$lib/SignalingSocket';
import CloseCodes from '$types/CloseCodes';

interface Props {
	device: Device;
	children: JSX.Element;
}

export default function SignalingSocketProvider(props: Props): JSX.Element {
	//
	// Get values from the local storage.
	const [reloadCount, setReloadCount] = createPersistentRune<number>(
		'reloadCount',
		0,
	);

	// Establish connection to the signaling server and expose it to all children.
	// This is only rendered for a family, and rendered anew for another one, see RequireFamily.
	const socket = untrack(
		() => new SignalingSocket(props.device, family()!.room),
	);
	onCleanup(() => socket.close());

	// Reload the app if a version mismatch is detected.
	const outdatedReload = new OutdatedReload();
	onCleanup(() => outdatedReload.cancel());
	socket.on('close', (code) => {
		if (code === CloseCodes.VERSION_MISMATCH) {
			console.log('version mismatch');

			outdatedReload.schedule();
		}
	});

	// Reload the app once, if the socket gives an error. We only want to reload once, to update the
	// app. If that does not work, then we do not want to spam the server with reloads. While the server
	// can't be reached there is nothing to load the app from, and the video connections run on without it,
	// so just wait.
	socket.on('error', async (error) => {
		console.error(error);

		if (reloadCount() === 0 && (await reachServer())) {
			setReloadCount(reloadCount() + 1);
			location.reload();
		}
	});

	// Listen for confirmation through the server that the connection was established to render child
	// components.
	socket.onMessage('connection-confirmed', () => {
		setReloadCount(0);
		outdatedReload.settle();
	});

	return <SocketContext value={socket}>{props.children}</SocketContext>;
}

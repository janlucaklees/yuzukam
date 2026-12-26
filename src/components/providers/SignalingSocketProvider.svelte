<script lang="ts">
	import { onDestroy, setContext, type Snippet } from 'svelte';

	import createPersistentRune from '$stores/persistentStore';
	import { family } from '$stores/family';
	import { reachServer } from '$stores/server';

	import type { Device } from '$lib/family/device';
	import SignalingSocket from '$lib/SignalingSocket';
	import CloseCodes from '$types/CloseCodes';

	interface Props {
		device: Device;
		children: Snippet;
	}

	let { device, children }: Props = $props();

	//
	// Get values from the local storage.
	let reloadCount = createPersistentRune<number>('reloadCount', 0);

	// Establish connection to the signaling server and expose it to all children.
	// This is only rendered for a family, and rendered anew for another one, see RequireFamily.
	// svelte-ignore state_referenced_locally
	const socket = new SignalingSocket(device, $family!.room);
	setContext('socket', socket);
	onDestroy(() => socket.close());

	// Reload the app if a version mismatch is detected.
	socket.on('close', (code) => {
		if (code === CloseCodes.VERSION_MISMATCH) {
			console.log('version mismatch');

			location.reload();
		}
	});

	// Reload the app once, if the socket gives an error. We only want to reload once, to update the
	// app. If that does not work, then we do not want to spam the server with reloads. While the server
	// can't be reached there is nothing to load the app from, and the video connections run on without it,
	// so just wait.
	socket.on('error', async (error) => {
		console.error(error);

		if ($reloadCount === 0 && (await reachServer())) {
			reloadCount.set($reloadCount + 1);
			location.reload();
		}
	});

	// Listen for confirmation through the server that the connection was established to render child
	// components.
	socket.onMessage('connection-confirmed', () => {
		reloadCount.set(0);
	});
</script>

{@render children()}

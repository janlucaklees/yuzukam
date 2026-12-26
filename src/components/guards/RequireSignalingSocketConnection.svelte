<script lang="ts">
	import { getContext } from 'svelte';

	import { m } from '$paraglide/messages';

	import { reachServer } from '$stores/server';

	import pickLine from '$lib/pickLine';
	import SignalingSocket from '$lib/SignalingSocket';
	import CloseCodes from '$types/CloseCodes';

	import Message from '$components/Message.svelte';

	let { children } = $props();

	let isConnected = $state(false);
	/**
	 * Why the server has not let this device in, as far as that is known: its family has all the devices a
	 * family can have, or the server itself takes no more.
	 */
	let obstacle = $state<'none' | 'full-family' | 'busy-server'>('none');
	/** How often in a row the server answered, but did not take the connection. */
	let refusals = 0;

	const socket: SignalingSocket = getContext('socket');

	socket.onMessage('connection-confirmed', () => {
		isConnected = true;
		obstacle = 'none';
	});

	// Nobody can do anything about a busy server on this device, and the socket tries again by itself.
	// Without a word the page would stay empty until then.
	socket.on('close', (code) => {
		if (isConnected) {
			return;
		}

		if (code === CloseCodes.TOO_MANY_DEVICES) {
			refusals = 0;
			obstacle = 'full-family';
			return;
		}

		// Once is not enough: a server that was gone can be back between the attempt and this question.
		void reachServer().then((isReachable) => {
			refusals = isReachable ? refusals + 1 : 0;
			if (!isConnected) {
				obstacle = refusals >= 2 ? 'busy-server' : 'none';
			}
		});
	});
</script>

{#if isConnected}
	{@render children()}
{:else if obstacle === 'full-family'}
	<Message
		testId="message-family-full"
		imageSource="yuzu_searching.png"
		message={pickLine(m.family_full())}
		hint={m.family_full_hint()}
	/>
{:else if obstacle === 'busy-server'}
	<Message
		testId="message-server-busy"
		imageSource="yuzu_searching.png"
		message={pickLine(m.server_busy())}
		hint={m.server_busy_hint()}
	/>
{/if}
<!-- TODO: Add fade-in loading animation -->

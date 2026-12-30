import type { JSX } from '@solidjs/web';
import { createMemo, For, useContext } from 'solid-js';

import { PeersContext } from '../contexts';

import filterPeersByType from '$lib/filterPeersByType';

import Receiver from '$components/Receiver';
import Recovering from '$components/Recovering';

export default function Monitor(): JSX.Element {
	const peers = useContext(PeersContext);
	const cameras = createMemo(() => filterPeersByType(peers.all(), 'camera'));

	return (
		<div class="relative mx-auto flex h-svh max-w-3xl flex-col px-2 py-2">
			<For each={cameras()} keyed={(peer) => peer.session}>
				{(peer) => (
					<Recovering>
						<Receiver peer={peer()} />
					</Recovering>
				)}
			</For>
		</div>
	);
}

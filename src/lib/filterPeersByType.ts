import type { ClientType } from '$types/ClientMetadata';
import type { Peer } from '$types/Peer';
import type { SvelteMap } from 'svelte/reactivity';

export default function filterPeersByType(
	peers: SvelteMap<string, Peer>,
	type: ClientType
): Peer[] {
	return Array.from(peers.values().filter((peer) => peer.type === type));
}

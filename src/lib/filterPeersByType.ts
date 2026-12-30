import type { ClientType } from '$types/ClientType';
import type { Peer } from '$types/Peer';

export default function filterPeersByType(
	peers: ReadonlyMap<string, Peer>,
	type: ClientType,
): Peer[] {
	return Array.from(peers.values().filter((peer) => peer.type === type));
}

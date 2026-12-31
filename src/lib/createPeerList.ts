import { createSignal, type Accessor } from 'solid-js';

import type { Peer } from '$types/Peer';

/** The other devices of the family by their id, as far as this one knows them. */
type PeerList = {
	all: Accessor<ReadonlyMap<string, Peer>>;
	set: (uuid: string, change: (known: Peer | undefined) => Peer) => void;
	/** Does nothing for a device that is not in the list. */
	update: (uuid: string, change: Partial<Peer>) => void;
	delete: (uuid: string) => void;
};

export default function createPeerList(): PeerList {
	const [all, setAll] = createSignal<ReadonlyMap<string, Peer>>(new Map());

	// Several changes can come before the signal has its new value, so each builds on the one before it.
	return {
		all,
		set: (uuid, change) => {
			setAll((peers) => new Map(peers).set(uuid, change(peers.get(uuid))));
		},
		update: (uuid, change) => {
			setAll((peers) => {
				const known = peers.get(uuid);
				return known
					? new Map(peers).set(uuid, { ...known, ...change })
					: peers;
			});
		},
		delete: (uuid) => {
			setAll((peers) =>
				peers.has(uuid)
					? new Map([...peers].filter(([known]) => known !== uuid))
					: peers,
			);
		},
	};
}

export { type PeerList };

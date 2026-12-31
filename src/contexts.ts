import { createContext, type Accessor } from 'solid-js';

import type { PeerList } from '$lib/createPeerList';
import type SignalingSocket from '$lib/SignalingSocket';
import type { DeviceDetails } from '$types/DeviceDetails';

/** The connection to the server, see SignalingSocketProvider. */
export const SocketContext = createContext<SignalingSocket>();

/** The other devices of the family, see PeerProvider. */
export const PeersContext = createContext<PeerList>();

/** What this device tells the others about itself, once it is connected to them. See PeerProvider. */
export const DetailsContext = createContext<Accessor<DeviceDetails>>();

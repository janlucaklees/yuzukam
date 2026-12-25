import type { ClientType } from './ClientType';
import type { DeviceDetails } from './DeviceDetails';

/** Another device as this one knows it. */
type Peer = {
	uuid: string;
	type: ClientType;
	/** Not known before the two are connected. */
	details?: DeviceDetails;
	/** Changes when the other device opens the app anew. Everything from before is of no use then. */
	session: number;
	/**
	 * Whether messages get through to it at the moment. A running video connection does not need the
	 * server and goes on without.
	 */
	isReachable: boolean;
};

export { type Peer };

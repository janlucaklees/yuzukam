import { type ClientType } from '$types/ClientType';

import createPersistentRune from '$stores/persistentStore';

/** `null` until someone has chosen what this device is for. */
export const [type, setType] = createPersistentRune<ClientType | null>(
	'type',
	null,
);

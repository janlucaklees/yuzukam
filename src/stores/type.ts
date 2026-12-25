import { type ClientType } from '$types/ClientMetadata';

import createPersistentRune from '$stores/persistentStore';

/** `null` until someone has chosen what this device is for. */
export const type = createPersistentRune<ClientType | null>('type', null);

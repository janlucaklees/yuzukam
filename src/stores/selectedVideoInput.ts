import createPersistentRune from '$stores/persistentStore';

export const selectedVideoInput = createPersistentRune(
	'selectedVideoInput',
	'',
);

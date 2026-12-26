import createPersistentRune from '$stores/persistentStore';

export const selectedAudioInput = createPersistentRune(
	'selectedAudioInput',
	'',
);

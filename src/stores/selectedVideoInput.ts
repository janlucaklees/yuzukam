import createPersistentRune from '$stores/persistentStore';

export const [selectedVideoInput, setSelectedVideoInput] =
	createPersistentRune<string>('selectedVideoInput', '');

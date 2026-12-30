import createPersistentRune from '$stores/persistentStore';

export const [selectedAudioInput, setSelectedAudioInput] =
	createPersistentRune<string>('selectedAudioInput', '');

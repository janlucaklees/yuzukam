import createPersistentRune from '$stores/persistentStore';

export const [name, setName] = createPersistentRune<string>('name', 'Yuzukam');

import { recall, remember } from '$lib/sessionMemory';

const AUDIBLE_CAMERAS_KEY = 'audibleCameras';

function loadAudibleCameras(): Set<string> {
	const stored = recall(AUDIBLE_CAMERAS_KEY);

	return new Set(Array.isArray(stored) ? stored : []);
}

// The cameras whose sound is switched on. A camera that comes back has to be heard again: nobody would
// notice that it went silent.
const audibleCameras = loadAudibleCameras();

export function isAudible(cameraUuid: string): boolean {
	return audibleCameras.has(cameraUuid);
}

export function setAudible(cameraUuid: string, isAudible: boolean): void {
	if (isAudible) {
		audibleCameras.add(cameraUuid);
	} else {
		audibleCameras.delete(cameraUuid);
	}

	remember(AUDIBLE_CAMERAS_KEY, [...audibleCameras]);
}

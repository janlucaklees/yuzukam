import { createSignal } from 'solid-js';

import destroyStream from '$lib/destroyStream';

const [mediaDevices, setMediaDevices] = createSignal<MediaDeviceInfo[]>([]);
/** The cameras and microphones of this device, as far as they are known. */
export { mediaDevices };

/** Needs the permission to use camera and microphone. */
export async function loadMediaDevices(): Promise<void> {
	const devices = await navigator.mediaDevices.enumerateDevices();

	setMediaDevices(areHidden(devices) ? await revealDevices(devices) : devices);
}

// Until a page has used camera and microphone once, some browsers (Firefox) only tell that there are
// any, without an id to choose or recognise them by.
function areHidden(devices: MediaDeviceInfo[]): boolean {
	return devices.some(
		({ kind, deviceId }) => kind !== 'audiooutput' && deviceId === '',
	);
}

async function revealDevices(
	hiddenDevices: MediaDeviceInfo[],
): Promise<MediaDeviceInfo[]> {
	try {
		const stream = await navigator.mediaDevices.getUserMedia({
			audio: true,
			video: true,
		});

		try {
			return await navigator.mediaDevices.enumerateDevices();
		} finally {
			destroyStream(stream);
		}
	} catch (error: unknown) {
		// Whoever wants to use the devices next runs into the same error and can show it.
		console.error(error);

		return hiddenDevices;
	}
}

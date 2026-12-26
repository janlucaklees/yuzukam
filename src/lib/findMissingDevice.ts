import destroyStream from '$lib/destroyStream';

/** What a device lacks to send. It is not always known which of the two it is. */
type MissingDevice = 'camera' | 'microphone' | 'camera-or-microphone';

/**
 * Has the browser open camera and microphone, which also asks for the permission, and returns what is
 * missing, if anything. What the browser lists without that proves nothing: some list no devices at all
 * before they were used, others always list one of each.
 */
export async function findMissingDevice(): Promise<MissingDevice | undefined> {
	let stream: MediaStream | undefined;

	try {
		stream = await navigator.mediaDevices.getUserMedia({
			audio: true,
			video: true,
		});

		return await findUnlistedDevice();
	} catch (error: unknown) {
		if (error instanceof DOMException && error.name === 'NotFoundError') {
			return (await findUnlistedDevice()) ?? 'camera-or-microphone';
		}

		// Refused or in use, so there is one. That is explained elsewhere.
		return undefined;
	} finally {
		destroyStream(stream);
	}
}

export async function findUnlistedDevice(): Promise<MissingDevice | undefined> {
	const devices = await navigator.mediaDevices.enumerateDevices();
	const hasCamera = devices.some(({ kind }) => kind === 'videoinput');
	const hasMicrophone = devices.some(({ kind }) => kind === 'audioinput');

	if (hasCamera && hasMicrophone) {
		return undefined;
	}

	if (!hasCamera && !hasMicrophone) {
		return 'camera-or-microphone';
	}

	return hasCamera ? 'microphone' : 'camera';
}

export { type MissingDevice };

import type { BrowserContext } from '@playwright/test';

/**
 * Pass as `prepare`: the permission to use camera and microphone is undecided until the page has opened
 * them, and until then the browser does not list any device. The automated browser itself knows only
 * "granted" and "denied".
 */
export async function leavePermissionUndecided(
	context: BrowserContext,
): Promise<void> {
	await context.addInitScript(() => {
		if (!navigator.mediaDevices) {
			return;
		}

		let isGiven = false;
		const statuses: PermissionStatus[] = [];

		const query = navigator.permissions.query.bind(navigator.permissions);
		navigator.permissions.query = async (
			descriptor,
		): Promise<PermissionStatus> => {
			const status = await query(descriptor);
			Object.defineProperty(status, 'state', {
				get: () => (isGiven ? 'granted' : 'prompt'),
			});
			statuses.push(status);
			return status;
		};

		const enumerate = navigator.mediaDevices.enumerateDevices.bind(
			navigator.mediaDevices,
		);
		navigator.mediaDevices.enumerateDevices = async (): Promise<
			MediaDeviceInfo[]
		> => (isGiven ? enumerate() : []);

		const open = navigator.mediaDevices.getUserMedia.bind(
			navigator.mediaDevices,
		);
		navigator.mediaDevices.getUserMedia = async (
			constraints,
		): Promise<MediaStream> => {
			const stream = await open(constraints);
			if (!isGiven) {
				isGiven = true;
				statuses.forEach((status) => status.dispatchEvent(new Event('change')));
			}
			return stream;
		};
	});
}

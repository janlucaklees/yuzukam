import { MAX_NAME_LENGTH, type DeviceDetails } from '$types/DeviceDetails';
import { isObject, isText } from '$lib/checks';

/** Far more than the details need. */
const MAX_LENGTH = 4096;

function parseBatteryStatus(
	status: unknown,
): DeviceDetails['batteryStatus'] | null {
	if (status === undefined) {
		return undefined;
	}

	if (
		!isObject(status) ||
		typeof status.isCharging !== 'boolean' ||
		typeof status.level !== 'number' ||
		status.level < 0 ||
		status.level > 1
	) {
		return null;
	}

	return { isCharging: status.isCharging, level: status.level };
}

function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

/** Checks what another device tells about itself. Returns null when it does not fit. */
export default function parseDeviceDetails(
	message: unknown,
): DeviceDetails | null {
	if (!isText(message, MAX_LENGTH)) {
		return null;
	}

	const details = parseJson(message);
	if (!isObject(details) || !isText(details.name, MAX_NAME_LENGTH)) {
		return null;
	}

	const batteryStatus = parseBatteryStatus(details.batteryStatus);
	return batteryStatus === null ? null : { name: details.name, batteryStatus };
}

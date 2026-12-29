/**
 * Room and device are named as WebSocket protocols and not in the address, because addresses end up in the
 * logs of proxies.
 */
const PROTOCOL = 'yuzukam';
const ROOM_PREFIX = 'room.';
const DEVICE_PREFIX = 'device.';
/** The device wants to connect only if it is not connected already. */
const ONLY_IF_FREE = 'only-if-free';

/** 256 bits as hexadecimal digits. */
const ROOM_ID_PATTERN = /^[0-9a-f]{64}$/;
/** 128 bits as hexadecimal digits. */
const DEVICE_KEY_PATTERN = /^[0-9a-f]{32}$/;

function toProtocols(
	roomId: string,
	deviceKey: string,
	isOnlyIfFree: boolean,
): string[] {
	return [
		PROTOCOL,
		`${ROOM_PREFIX}${roomId}`,
		`${DEVICE_PREFIX}${deviceKey}`,
		...(isOnlyIfFree ? [ONLY_IF_FREE] : []),
	];
}

/** Reads the entries of the header Sec-WebSocket-Protocol. */
function splitProtocols(protocols: string | null): string[] {
	return protocols?.split(',').map((protocol) => protocol.trim()) ?? [];
}

/** Returns null when the entry is missing or improper. */
function findProtocol(
	protocols: string | null,
	prefix: string,
	pattern: RegExp,
): string | null {
	const value = splitProtocols(protocols)
		.find((protocol) => protocol.startsWith(prefix))
		?.slice(prefix.length);

	return value !== undefined && pattern.test(value) ? value : null;
}

/** Returns null without a proper room. */
function parseRoomId(protocols: string | null): string | null {
	return findProtocol(protocols, ROOM_PREFIX, ROOM_ID_PATTERN);
}

/** Returns null without a proper key. */
function parseDeviceKey(protocols: string | null): string | null {
	return findProtocol(protocols, DEVICE_PREFIX, DEVICE_KEY_PATTERN);
}

function parseIsOnlyIfFree(protocols: string | null): boolean {
	return splitProtocols(protocols).includes(ONLY_IF_FREE);
}

/**
 * The id under which the others know a device, from the SHA-256 of its key. Only the device itself and the
 * server know the key, so no other device can connect under this id. It has the form of a UUID (version 8).
 */
function toDeviceId(hash: Uint8Array): string {
	const bytes = Uint8Array.from(hash.slice(0, 16));
	bytes[6] = (bytes[6] & 0x0f) | 0x80;
	bytes[8] = (bytes[8] & 0x3f) | 0x80;

	return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
		.join('')
		.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

export {
	PROTOCOL,
	parseDeviceKey,
	parseIsOnlyIfFree,
	parseRoomId,
	toDeviceId,
	toProtocols,
};

/**
 * Room and device are named as WebSocket protocols and not in the address, because addresses end up in the
 * logs of proxies.
 */
const PROTOCOL = 'yuzukam';
const ROOM_PREFIX = 'room.';
const DEVICE_PREFIX = 'device.';

/** 256 bits as hexadecimal digits. */
const ROOM_ID_PATTERN = /^[0-9a-f]{64}$/;

function toProtocols(roomId: string, deviceId: string): string[] {
	return [PROTOCOL, `${ROOM_PREFIX}${roomId}`, `${DEVICE_PREFIX}${deviceId}`];
}

/** Reads one entry out of the header Sec-WebSocket-Protocol. Returns null when it is missing. */
function findProtocol(protocols: string | null, prefix: string): string | null {
	return (
		protocols
			?.split(',')
			.map((protocol) => protocol.trim())
			.find((protocol) => protocol.startsWith(prefix))
			?.slice(prefix.length) ?? null
	);
}

/** Returns null without a proper room. */
function parseRoomId(protocols: string | null): string | null {
	const roomId = findProtocol(protocols, ROOM_PREFIX);

	return roomId !== null && ROOM_ID_PATTERN.test(roomId) ? roomId : null;
}

/** Returns null without a device. Whether the id is a proper one is for the caller to check. */
function parseDeviceId(protocols: string | null): string | null {
	return findProtocol(protocols, DEVICE_PREFIX);
}

export { PROTOCOL, parseDeviceId, parseRoomId, toProtocols };

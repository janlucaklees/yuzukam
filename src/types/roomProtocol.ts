/**
 * The room is named as a WebSocket protocol and not in the address, because addresses end up in the logs
 * of proxies.
 */
const PROTOCOL = 'yuzukam';
const ROOM_PREFIX = 'room.';

/** 256 bits as hexadecimal digits. */
const ROOM_ID_PATTERN = /^[0-9a-f]{64}$/;

function toProtocols(roomId: string): string[] {
	return [PROTOCOL, `${ROOM_PREFIX}${roomId}`];
}

/** Reads the room out of the header Sec-WebSocket-Protocol. Returns null without a proper one. */
function parseRoomId(protocols: string | null): string | null {
	const roomId = protocols
		?.split(',')
		.map((protocol) => protocol.trim())
		.find((protocol) => protocol.startsWith(ROOM_PREFIX))
		?.slice(ROOM_PREFIX.length);

	return roomId !== undefined && ROOM_ID_PATTERN.test(roomId) ? roomId : null;
}

export { PROTOCOL, parseRoomId, toProtocols };

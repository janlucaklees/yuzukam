/** Far more than a family has. The server is open to anybody and should not carry crowds. */
const MAX_DEVICES = 20;

/**
 * Which device is connected in which room. The devices of a family share a room, and nobody learns about
 * a device of another one. A room exists only as long as someone is in it.
 */
export default class Rooms<Connection> {
	private readonly rooms = new Map<string, Map<string, Connection>>();

	public find(roomId: string, uuid: string): Connection | undefined {
		return this.rooms.get(roomId)?.get(uuid);
	}

	/** Whether there is space for the device. One that is there already only replaces itself. */
	public hasSpaceFor(roomId: string, uuid: string): boolean {
		const room = this.rooms.get(roomId);

		return room === undefined || room.has(uuid) || room.size < MAX_DEVICES;
	}

	/** Everybody in the room but the device itself, as they are now. */
	public others(roomId: string, uuid: string): Connection[] {
		return [...(this.rooms.get(roomId) ?? [])]
			.filter(([other]) => other !== uuid)
			.map(([, connection]) => connection);
	}

	public enter(roomId: string, uuid: string, connection: Connection): void {
		const room = this.rooms.get(roomId) ?? new Map<string, Connection>();
		room.set(uuid, connection);
		this.rooms.set(roomId, room);
	}

	public leave(roomId: string, uuid: string): void {
		const room = this.rooms.get(roomId);
		room?.delete(uuid);

		if (room?.size === 0) {
			this.rooms.delete(roomId);
		}
	}
}

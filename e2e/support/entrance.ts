import { connect, createServer, type AddressInfo, type Socket } from 'node:net';

/** An address under which one server after the other can be reached, or none. */
export type Entrance = {
	address: string;
	/** Ends all connections, as when a server stops, and leads to another server from now on. */
	leadTo: (host: string | undefined) => void;
	close: () => void;
};

/** Opens an entrance on a port of its own. Pages under localhost may use camera and microphone. */
export async function openEntrance(
	host: string | undefined,
): Promise<Entrance> {
	const sockets = new Set<Socket>();
	let target = host;

	const track = (socket: Socket): Socket => {
		sockets.add(socket);
		return socket
			.on('close', () => sockets.delete(socket))
			.on('error', () => socket.destroy());
	};

	const server = createServer((incoming) => {
		track(incoming);
		if (target === undefined) {
			incoming.destroy();
			return;
		}

		const [hostname, port] = target.split(':');
		const outgoing = track(connect(Number(port), hostname));
		incoming.pipe(outgoing).pipe(incoming);
		incoming.on('close', () => outgoing.destroy());
		outgoing.on('close', () => incoming.destroy());
	});
	await new Promise<void>((resolve) => server.listen(0, resolve));

	const leadTo = (host: string | undefined): void => {
		target = host;
		sockets.forEach((socket) => socket.destroy());
	};

	return {
		address: `http://localhost:${(server.address() as AddressInfo).port}`,
		leadTo,
		close: () => {
			leadTo(undefined);
			server.close();
		},
	};
}

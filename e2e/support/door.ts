// Stands in for the reverse proxy in front of the two servers, without any habits of its own: `/api/` goes to the
// backend, everything else to the frontend, and nothing is changed on the way. See docker-compose.yml.
import {
	createServer,
	request as sendRequest,
	type IncomingMessage,
} from 'node:http';
import { connect, type Socket } from 'node:net';

const BACKEND = { host: '127.0.0.1', port: 3001 };
const FRONTEND = { host: 'pages', port: 3000 };

function chooseServer({ url = '/' }: IncomingMessage): typeof BACKEND {
	return url.startsWith('/api/') ? BACKEND : FRONTEND;
}

/** The headers as they came, with the address of the client added the way every reverse proxy does. */
function listHeaders({ rawHeaders, socket }: IncomingMessage): string[][] {
	const headers = rawHeaders.flatMap((name, index) =>
		index % 2 === 0 ? [[name, rawHeaders[index + 1]]] : [],
	);
	const isForwarded = ([name]: string[]): boolean =>
		name.toLowerCase() === 'x-forwarded-for';
	const addresses = [
		...headers.filter(isForwarded).map(([, value]) => value),
		(socket.remoteAddress ?? '').replace('::ffff:', ''),
	];

	return [
		...headers.filter((header) => !isForwarded(header)),
		['X-Forwarded-For', addresses.join(', ')],
	];
}

const door = createServer((incoming, response) => {
	const outgoing = sendRequest(
		{
			...chooseServer(incoming),
			method: incoming.method,
			path: incoming.url,
			headers: listHeaders(incoming).flat(),
			setHost: false,
		},
		(answer) => {
			response.writeHead(
				answer.statusCode!,
				answer.statusMessage,
				answer.rawHeaders,
			);
			answer.pipe(response);
		},
	);
	outgoing.on('error', () => {
		if (!response.headersSent) {
			response.writeHead(502);
		}
		response.end();
	});
	incoming.pipe(outgoing);
});

door.on('upgrade', (incoming: IncomingMessage, client: Socket, head) => {
	const server = connect(chooseServer(incoming), () => {
		const lines = [
			`${incoming.method} ${incoming.url} HTTP/1.1`,
			...listHeaders(incoming).map(([name, value]) => `${name}: ${value}`),
		];
		server.write(`${lines.join('\r\n')}\r\n\r\n`);
		server.write(head);
		client.pipe(server).pipe(client);
	});
	client.on('error', () => server.destroy());
	client.on('close', () => server.destroy());
	server.on('error', () => client.end());
});

door.listen(3000, '0.0.0.0');

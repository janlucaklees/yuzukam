import { networkInterfaces } from 'node:os';

import {
	createDeviceKey,
	FAMILY,
	Family,
	OTHER_FAMILY,
	toDeviceId,
} from '../../support/family';
import {
	APP_VERSION,
	connectWithoutReading,
	createAddress,
	expect,
	requestConnection,
	requestRaw,
	test,
	toProtocols,
} from '../../support/server';

const KEY = '3f0f0f6e7b1c4c8e9a510c6c1d1f7a10';
const UUID = '3f0f0f6e-7b1c-4c8e-9a51-0c6c1d1f7a10';

test.describe('Pages and files', () => {
	test(
		'I-1 the start page is served',
		{ tag: '@smoke' },
		async ({ request }) => {
			const response = await request.get('/');

			expect(response.status()).toBe(200);
			expect(response.headers()['content-type']).toContain('text/html');
			expect(await response.text()).toContain('<title>Yuzukam</title>');
		},
	);

	test('I-2 a file of the app is served', async ({ request }) => {
		const response = await request.get('/manifest.json');

		expect(response.status()).toBe(200);
		expect((await response.json()).name).toBe('Yuzukam');
	});

	test(
		'I-3 an unknown file is answered with 404',
		{ tag: '@smoke' },
		async ({ request }) => {
			const response = await request.get('/no-such-file.html');

			expect(response.status()).toBe(404);
			expect(await response.text()).toBe('Not found');
		},
	);

	for (const path of [
		'/../server.js',
		'/%2e%2e/server.js',
		'/..%2fserver.js',
		'/..%2f..%2f..%2f..%2fetc/passwd',
		'//etc/passwd',
	]) {
		test(`I-4 a file outside the app is not served: ${path}`, async () => {
			expect(await requestRaw(path)).toEqual({
				status: 404,
				body: 'Not found',
			});
		});
	}
});

test.describe('Connecting', () => {
	for (const { id, missing, query, protocols, answer } of [
		{
			id: 'I-5',
			missing: 'no version',
			query: '',
			protocols: `yuzukam, device.${KEY}`,
			answer: 'No version given.',
		},
		{
			id: 'I-6',
			missing: 'no device',
			query: `version=${APP_VERSION}`,
			protocols: 'yuzukam',
			answer: 'No device given.',
		},
		{
			id: 'I-7',
			missing: 'an improper device',
			query: `version=${APP_VERSION}`,
			protocols: 'yuzukam, device.nursery',
			answer: 'No device given.',
		},
	]) {
		test(
			`${id} connecting with ${missing} is refused`,
			{ tag: '@smoke' },
			async ({ request }) => {
				const response = await request.get(`/api/connect?${query}`, {
					headers: { 'Sec-WebSocket-Protocol': protocols },
				});

				expect(response.status()).toBe(400);
				expect(await response.text()).toBe(answer);
			},
		);
	}

	test('I-8 a plain request instead of a WebSocket is refused', async ({
		request,
	}) => {
		const response = await request.get(`/api/connect?version=${APP_VERSION}`, {
			headers: {
				'Sec-WebSocket-Protocol': toProtocols(KEY).join(', '),
			},
		});

		expect(response.status()).toBe(426);
		expect(response.headers()['upgrade']).toBe('websocket');
		expect(await response.text()).toBe('Expected a WebSocket connection.');
	});

	test('I-9 a client is confirmed and announced to the others', async ({
		connect,
	}) => {
		const first = await connect();
		const second = await connect();

		await second.expectMessage({
			sender: 'server',
			recipient: second.uuid,
			subject: 'connection-confirmed',
		});
		await first.expectMessage({
			sender: 'server',
			subject: 'client-connected',
			payload: { uuid: second.uuid },
		});
	});

	test('I-10 a client that leaves is announced to the others', async ({
		connect,
	}) => {
		const staying = await connect();
		const leaving = await connect();

		await leaving.close();

		await staying.expectMessage({
			sender: 'server',
			subject: 'client-disconnected',
			payload: { uuid: leaving.uuid },
		});
	});

	test('I-11 a client of another version is closed and not announced', async ({
		connect,
	}) => {
		const observer = await connect();

		const stale = await connect({ version: '0.0.1' });
		expect(await stale.closed).toBe(4464);

		// Whatever the server had to say about the stale client came before this.
		const next = await connect();
		await observer.expectMessage({
			subject: 'client-connected',
			payload: { uuid: next.uuid },
		});
		expect(JSON.stringify(observer.received)).not.toContain(stale.uuid);
		expect(stale.received).toEqual([]);
	});

	for (const { title, headers } of [
		{ title: 'another host', headers: { Origin: 'http://evil.example' } },
		{
			title: 'another port of the same host',
			headers: { Origin: 'http://localhost:4000' },
		},
		{
			title: 'a host that only starts alike',
			headers: {
				Host: 'yuzukam.example',
				Origin: 'https://yuzukam.example.evil.example',
			},
		},
		{ title: 'a page without an address', headers: { Origin: 'null' } },
		{ title: 'an unreadable address', headers: { Origin: 'http://' } },
	]) {
		test(
			`I-16 a page of ${title} cannot connect`,
			{ tag: '@smoke' },
			async () => {
				expect(await requestConnection(headers)).toBe(403);
			},
		);
	}

	for (const { title, headers } of [
		{ title: 'the own page', headers: { Origin: 'http://localhost:3000' } },
		{
			title: 'the own page behind a proxy that handles HTTPS',
			headers: { Host: 'yuzukam.example', Origin: 'https://yuzukam.example' },
		},
		{
			title: 'the own page behind such a proxy on a port of its own',
			headers: {
				Host: 'yuzukam.example:8443',
				Origin: 'https://yuzukam.example:8443',
			},
		},
		{ title: 'a program that is no page', headers: {} },
	]) {
		test(`I-17 ${title} can connect`, async () => {
			expect(await requestConnection(headers)).toBe(101);
		});
	}

	test('I-18 a client that connects again replaces its old connection', async ({
		connect,
	}) => {
		const observer = await connect();
		const old = await connect();

		const renewed = await connect({ key: old.key });
		expect(await old.closed).toBe(4499);

		// Whatever the server had to say about the old connection came before this.
		const next = await connect();
		await observer.expectMessage({
			subject: 'client-connected',
			payload: { uuid: next.uuid },
		});
		expect(observer.received.map(({ subject }) => subject)).not.toContain(
			'client-disconnected',
		);

		const offer = { type: 'offer', sdp: 'v=0\r\n' };
		observer.send(renewed.uuid, 'description', offer);
		await renewed.expectMessage({
			sender: observer.uuid,
			subject: 'description',
			payload: offer,
		});

		await renewed.close();
		await observer.expectMessage({
			subject: 'client-disconnected',
			payload: { uuid: renewed.uuid },
		});
	});

	test('I-27 a newly opened page on the same device starts afresh for the others', async ({
		connect,
	}) => {
		const observer = await connect();
		const old = await connect();
		const { uuid } = old;

		const renewed = await connect({ key: old.key });
		const payload = { type: 'camera' };
		renewed.send('all', 'introduction', payload);

		await observer.expectMessage({
			sender: uuid,
			subject: 'introduction',
			payload,
		});
		expect(observer.received.slice(-2)).toMatchObject([
			{ sender: 'server', subject: 'client-disconnected', payload: { uuid } },
			{ sender: uuid, subject: 'introduction' },
		]);
	});

	test('I-19 an outdated page does not push out the current one', async ({
		connect,
	}) => {
		const observer = await connect();
		const current = await connect();

		const stale = await connect({ version: '0.0.1', key: current.key });
		expect(await stale.closed).toBe(4464);

		const offer = { type: 'offer', sdp: 'v=0\r\n' };
		observer.send(current.uuid, 'description', offer);
		await current.expectMessage({ subject: 'description', payload: offer });
		expect(observer.received.map(({ subject }) => subject)).not.toContain(
			'client-disconnected',
		);
	});
});

test.describe('Rooms', () => {
	test(
		'I-28 a client only learns about its own room',
		{ tag: '@smoke' },
		async ({ connect }) => {
			const observer = await connect();
			const stranger = await connect({ family: OTHER_FAMILY });

			stranger.sendRaw(
				JSON.stringify({
					recipient: observer.uuid,
					subject: 'description',
					payload: { iv: 'AAAA', data: 'AAAA' },
				}),
			);
			await stranger.expectMessage({ error: 'Invalid Recipient.' });
			stranger.send('all', 'introduction', { type: 'camera' });
			await stranger.close();

			// Whatever the server had to say about the stranger came before this.
			const next = await connect();
			await observer.expectMessage({
				subject: 'client-connected',
				payload: { uuid: next.uuid },
			});
			expect(JSON.stringify(observer.received)).not.toContain(stranger.uuid);
			expect(observer.received).toHaveLength(2);
			expect(JSON.stringify(stranger.received)).not.toContain(observer.uuid);
		},
	);

	test('I-29 the same uuid in two rooms stands for two clients', async ({
		connect,
	}) => {
		const first = await connect();
		const second = await connect({ family: OTHER_FAMILY, key: first.key });
		const other = await connect();

		other.send(first.uuid, 'description', { type: 'offer', sdp: 'v=0\r\n' });

		await first.expectMessage({ subject: 'description' });
		expect(second.received.map(({ subject }) => subject)).toEqual([
			'connection-confirmed',
		]);
	});

	for (const { title, protocols } of [
		{ title: 'no room', protocols: `yuzukam, device.${KEY}` },
		{
			title: 'a room with an improper id',
			protocols: `yuzukam, room.nursery, device.${KEY}`,
		},
	]) {
		test(`I-30 connecting with ${title} is refused`, async () => {
			expect(
				await requestConnection({ 'Sec-WebSocket-Protocol': protocols }),
			).toBe(400);
		});
	}

	test('I-31 a room takes 20 clients, and those can connect again', async ({
		connect,
	}) => {
		const clients = await Promise.all(
			Array.from({ length: 20 }, () => connect({ family: OTHER_FAMILY })),
		);

		const connectAs = (key: string): Promise<number> =>
			requestConnection({
				'Sec-WebSocket-Protocol': toProtocols(key, OTHER_FAMILY).join(', '),
			});
		expect(await connectAs(KEY)).toBe(429);
		expect(await connectAs(clients[0].key)).toBe(101);
	});
});

test.describe('Limits', () => {
	const connectFrom = (address: string): Promise<number> =>
		requestConnection({ 'X-Forwarded-For': address });

	for (const { title, addresses, other } of [
		{
			title: 'an address',
			addresses: ['198.51.100.7'],
			other: '198.51.100.8',
		},
		{
			title: 'the IPv6 addresses of a household',
			addresses: ['2001:db8:1:2::1', '2001:db8:1:2:a:b:c:d'],
			other: '2001:db8:1:3::1',
		},
	]) {
		test(`I-33 ${title} can hold 40 connections`, async ({ connect }) => {
			for (let count = 0; count < 40; count++) {
				await connect({
					family: count < 20 ? FAMILY : OTHER_FAMILY,
					address: addresses[count % addresses.length],
				});
			}

			// A room of its own, as the others are full.
			const protocols = toProtocols(undefined, await Family.create([1]));
			const connectToEmptyRoom = (address: string): Promise<number> =>
				requestConnection({
					'X-Forwarded-For': address,
					'Sec-WebSocket-Protocol': protocols.join(', '),
				});
			for (const address of addresses) {
				expect(await connectToEmptyRoom(address)).toBe(429);
			}
			expect(await connectToEmptyRoom(other)).toBe(101);
		});
	}

	test('I-34 connecting again and again is refused after a while', async () => {
		const address = '198.51.100.20';
		const answers: number[] = [];
		for (let count = 0; count < 70; count++) {
			answers.push(await connectFrom(address));
		}

		expect(answers.slice(0, 60)).toEqual(Array(60).fill(101));
		expect(answers.slice(60)).toContain(429);
		expect(await connectFrom('198.51.100.21')).toBe(101);
	});

	test('I-35 connecting again does not renew what can be passed on', async ({
		connect,
	}) => {
		const address = '198.51.100.30';
		const key = createDeviceKey();
		const reader = await connectWithoutReading(key);
		reader.resume();
		const message = JSON.stringify({
			recipient: toDeviceId(key),
			subject: 'description',
			payload: { iv: 'AAAA', data: 'A'.repeat(20_000) },
		});
		// Together a little less than the 4 MB, each time with a connection of its own.
		for (let round = 0; round < 2; round++) {
			const sender = await connect({ address });
			for (let count = 0; count < 95; count++) {
				sender.sendRaw(message);
			}
			sender.sendRaw('{');
			await sender.expectMessage({ error: 'Invalid JSON.' });
			await sender.close();
		}

		const last = await connect({ address });
		for (let count = 0; count < 95; count++) {
			last.sendRaw(message);
		}
		expect(await last.closed).toBe(4429);
		reader.destroy();
	});

	for (const { title, message, count } of [
		{
			title: 'large ones that do not fit',
			message: JSON.stringify({ subject: 'x'.repeat(20_000) }),
			count: 95,
		},
		{ title: 'signs of life', message: '{"subject":"ping"}', count: 480 },
	]) {
		test(`I-41 connecting again does not renew what can be sent: ${title}`, async ({
			connect,
		}) => {
			const address = createAddress();
			let code: number | undefined;
			// A connection alone never sends enough to be closed for it.
			for (let round = 0; round < 25 && code === undefined; round++) {
				const sender = await connect({ address });
				for (let sent = 0; sent < count; sent++) {
					sender.sendRaw(message);
				}
				sender.sendRaw('{');
				code = await Promise.race([
					sender.closed,
					sender
						.expectMessage({ error: 'Invalid JSON.' })
						.then(() => undefined),
				]);
				await sender.close();
			}

			expect(code).toBe(4429);
			const neighbour = await connect();
			neighbour.sendRaw('{"subject":"ping"}');
			await neighbour.expectMessage({ sender: 'server', subject: 'pong' });
		});
	}

	// Frames of the protocol itself, which no page can send. The server's software answers them on its own.
	for (const { title, opcode } of [
		{ title: 'pings', opcode: 0x9 },
		{ title: 'pongs nobody has asked for', opcode: 0xa },
	]) {
		test(`I-43 a client that floods the server with ${title} is disconnected`, async () => {
			const socket = await connectWithoutReading(createDeviceKey());
			const received: Buffer[] = [];
			socket.on('data', (data: Buffer) => received.push(data));
			const isClosed = new Promise((resolve) => socket.on('close', resolve));
			socket.resume();

			// Final frame, masked, empty.
			const frame = [0x80 | opcode, 0x80, 0, 0, 0, 0];
			socket.write(Buffer.from(Array(1000).fill(frame).flat()));

			await Promise.race([
				isClosed,
				new Promise((resolve) => setTimeout(resolve, 5000)),
			]);
			socket.destroy();
			// The frame that closes the connection names the code first.
			const code = Buffer.alloc(2);
			code.writeUInt16BE(4429);
			expect(Buffer.concat(received).includes(code)).toBe(true);
		});
	}

	test('I-42 two full families at one address can say that they are there', async ({
		connect,
	}) => {
		const address = createAddress();
		const families = await Promise.all(
			[1, 2].map((byte) => Family.create([byte])),
		);
		const devices = await Promise.all(
			Array.from({ length: 40 }, (_, index) =>
				connect({ address, family: families[index % 2] }),
			),
		);

		// As many signs of life at once as they send in eight minutes.
		for (const device of devices) {
			for (let count = 0; count < 100; count++) {
				device.sendRaw('{"subject":"ping"}');
			}
			device.sendRaw('{');
		}
		for (const device of devices) {
			await device.expectMessage({ error: 'Invalid JSON.' });
		}
	});

	for (const { title, isToAll } of [
		{ title: 'to it alone', isToAll: false },
		{ title: 'to all', isToAll: true },
	]) {
		test(`I-36 a client that does not read messages ${title} is disconnected`, async ({
			connect,
		}) => {
			const observer = await connect();
			const key = createDeviceKey();
			const deaf = await connectWithoutReading(key);
			const uuid = toDeviceId(key);
			await observer.expectMessage({
				subject: 'client-connected',
				payload: { uuid },
			});

			// The system itself takes some megabytes before anything waits in the server.
			const large = { type: 'offer', sdp: 'x'.repeat(17_500) };
			for (let round = 0; round < 12; round++) {
				const sender = await connect();
				for (let count = 0; count < 80; count++) {
					sender.send(isToAll ? 'all' : uuid, 'description', large);
				}
				const last = { type: 'offer', sdp: `The last of round ${round}` };
				sender.send(observer.uuid, 'description', last);
				await observer.expectMessage({ payload: last });
				await sender.close();
			}

			await observer.expectMessage({
				subject: 'client-disconnected',
				payload: { uuid },
			});
			deaf.destroy();
		});
	}

	test('I-37 a full server refuses more connections, and still serves the page', async ({
		connect,
		request,
	}) => {
		const families = await Promise.all(
			[1, 2, 3, 4, 5].map((byte) => Family.create([byte])),
		);
		for (let count = 0; count < 100; count++) {
			await connect({ family: families[count % families.length] });
		}

		expect(await requestConnection({})).toBe(503);
		expect((await request.get('/api/status')).status()).toBe(204);
	});

	test('I-38 only a proxy that is named is believed whom it asks for', async () => {
		// From this address of the machine, which is not the named one.
		const { address } = Object.values(networkInterfaces())
			.flat()
			.find((entry) => entry && !entry.internal && entry.family === 'IPv4')!;
		const answers: number[] = [];
		for (let count = 0; count < 70; count++) {
			answers.push(await requestConnection({}, undefined, `${address}:3000`));
		}

		// Each claimed to be somebody else.
		expect(answers).toContain(429);

		// What the client itself wrote stands before what the proxy has added.
		const last: number[] = [];
		for (let count = 0; count < 70; count++) {
			last.push(await connectFrom(`${createAddress()}, 198.51.100.40`));
		}
		expect(last).toContain(429);
	});
});

test.describe('Whose device it is', () => {
	test('I-39 the id of a device is of no use without its key', async ({
		connect,
	}) => {
		const device = await connect();

		expect(
			await requestConnection({
				'Sec-WebSocket-Protocol': `yuzukam, room.${FAMILY.roomId}, device.${device.uuid}`,
			}),
		).toBe(400);

		device.sendRaw('{');
		await device.expectMessage({ error: 'Invalid JSON.' });
	});

	test('I-40 a client that waits for its turn gets it only once the other is gone', async ({
		connect,
	}) => {
		const current = await connect();
		const wait = (): Promise<number> =>
			requestConnection({
				'Sec-WebSocket-Protocol': [
					...toProtocols(current.key),
					'only-if-free',
				].join(', '),
			});

		expect(await wait()).toBe(409);
		await current.close();
		expect(await wait()).toBe(101);
	});
});

test.describe('Passing messages on', () => {
	test('I-32 a client that floods the server is disconnected', async ({
		connect,
	}) => {
		const observer = await connect();
		const flooding = await connect();

		for (let count = 0; count < 1000; count++) {
			flooding.sendRaw('{"subject":"ping"}');
		}

		expect(await flooding.closed).toBe(4429);
		observer.sendRaw('{"subject":"ping"}');
		await observer.expectMessage({ sender: 'server', subject: 'pong' });
	});

	test(
		'I-12 a message to one client reaches only that one',
		{ tag: '@smoke' },
		async ({ connect }) => {
			const sender = await connect();
			const recipient = await connect();
			const bystander = await connect();

			const offer = { type: 'offer', sdp: 'v=0\r\n' };
			sender.send(recipient.uuid, 'description', offer);
			sender.send('all', 'presence', { type: 'camera' });

			await recipient.expectMessage({
				sender: sender.uuid,
				recipient: recipient.uuid,
				subject: 'description',
				payload: offer,
			});
			// Sent later, so the offer would have arrived before it.
			await bystander.expectMessage({ subject: 'presence' });
			expect(bystander.received.map(({ subject }) => subject)).not.toContain(
				'description',
			);
		},
	);

	test('I-13 a message to all reaches everyone but its sender', async ({
		connect,
	}) => {
		const sender = await connect();
		const others = [await connect(), await connect()];

		const payload = { type: 'camera' };
		sender.send('all', 'introduction', payload);

		for (const other of others) {
			await other.expectMessage({
				sender: sender.uuid,
				subject: 'introduction',
				payload,
			});
		}
		// The answer to this comes after anything the message to all could have brought back.
		sender.sendRaw('{');
		await sender.expectMessage({ error: 'Invalid JSON.' });
		expect(sender.received.map(({ subject }) => subject)).not.toContain(
			'introduction',
		);
	});

	for (const { title, addresses, network } of [
		{
			title: 'one IPv4 address',
			addresses: ['198.51.100.50', '198.51.100.50'],
			network: 'same',
		},
		{
			title: 'the IPv6 addresses of one network',
			addresses: ['2001:db8:5:1::1', '2001:db8:5:1:a:b:c:d'],
			network: 'same',
		},
		{
			title: 'two IPv4 addresses',
			addresses: ['198.51.100.51', '203.0.113.51'],
			network: 'different',
		},
		{
			title: 'the home of the server and the internet',
			addresses: ['192.168.5.1', '203.0.113.52'],
			network: 'different',
		},
		{
			title: 'IPv6 addresses far apart',
			addresses: ['2001:db8:6:1::1', '2001:db8:7:1::1'],
			network: 'different',
		},
		{
			title: 'IPv6 addresses that can be of one home',
			addresses: ['2001:db8:8:1::1', '2001:db8:8:2::1'],
			network: 'unknown',
		},
		{
			title: 'IPv4 and IPv6',
			addresses: ['198.51.100.53', '2001:db8:9:1::1'],
			network: 'unknown',
		},
		{
			title: 'two local addresses',
			addresses: ['192.168.5.3', '10.0.5.3'],
			network: 'unknown',
		},
	]) {
		test(`I-44 a description says how the networks compare: ${title}`, async ({
			connect,
		}) => {
			const first = await connect({ address: addresses[0] });
			const second = await connect({ address: addresses[1] });
			first.send(second.uuid, 'description', { type: 'offer', sdp: 'v=0' });
			second.send(first.uuid, 'description', { type: 'answer', sdp: 'v=0' });
			first.send(second.uuid, 'icecandidate', { candidate: '' });

			await second.expectMessage({ subject: 'description', network });
			await first.expectMessage({ subject: 'description', network });
			await second.expectMessage({ subject: 'icecandidate' });
			expect(
				second.received.find(({ subject }) => subject === 'icecandidate'),
			).not.toHaveProperty('network');
		});
	}

	test('I-14 a message to an unknown client is answered with an error', async ({
		connect,
	}) => {
		const sender = await connect();

		sender.send(UUID, 'description', { type: 'offer', sdp: 'v=0\r\n' });

		await sender.expectMessage({ error: 'Invalid Recipient.' });
	});

	test(
		'I-15 malformed JSON is answered with an error, and the client stays connected',
		{
			tag: '@smoke',
		},
		async ({ connect }) => {
			const sender = await connect();
			const recipient = await connect();

			sender.sendRaw('{"recipient":');
			await sender.expectMessage({ error: 'Invalid JSON.' });

			const answer = { type: 'answer', sdp: 'v=0\r\n' };
			sender.send(recipient.uuid, 'description', answer);
			await recipient.expectMessage({
				subject: 'description',
				payload: answer,
			});
		},
	);

	const payload = { iv: 'AAAA', data: 'AAAA' };
	const unfitting: Record<string, () => unknown> = {
		null: () => null,
		'a number': () => 7,
		'a text': () => 'hello',
		'a list': () => [],
		'an empty object': () => ({}),
		'no recipient': () => ({ subject: 'icecandidate', payload }),
		'a recipient that is no text': () => ({
			recipient: ['all'],
			subject: 'icecandidate',
			payload,
		}),
		'an unknown subject': () => ({
			recipient: 'all',
			subject: 'constructor',
			payload,
		}),
		'no payload': () => ({ recipient: 'all', subject: 'description' }),
		'an empty payload': () => ({
			recipient: 'all',
			subject: 'description',
			payload: null,
		}),
		'a content that is not sealed': () => ({
			recipient: 'all',
			subject: 'presence',
			payload: { name: 'Nursery' },
		}),
		'a content that is no text': () => ({
			recipient: 'all',
			subject: 'presence',
			payload: { iv: 'AAAA', data: { toString: 1 } },
		}),
		'an announcement only the server makes': () => ({
			sender: 'server',
			recipient: 'all',
			subject: 'client-disconnected',
			payload,
		}),
	};
	for (const [title, message] of Object.entries(unfitting)) {
		test(
			`I-20 a message that does not fit is refused: ${title}`,
			{ tag: title === 'null' ? '@smoke' : [] },
			async ({ connect }) => {
				const sender = await connect();
				const recipient = await connect();

				sender.sendRaw(JSON.stringify(message()));
				await sender.expectMessage({ error: 'Invalid message.' });

				// The server still serves, and this comes after anything it could have passed on.
				const answer = { type: 'answer', sdp: 'v=0\r\n' };
				sender.send(recipient.uuid, 'description', answer);
				await recipient.expectMessage({
					subject: 'description',
					payload: answer,
				});
				expect(recipient.received.map(({ subject }) => subject)).toEqual([
					'connection-confirmed',
					'description',
				]);
			},
		);
	}

	test('I-21 a message that is not text is refused', async ({ connect }) => {
		const sender = await connect();

		sender.sendRaw(new Uint8Array([0xff, 0x00, 0x7b]));

		await sender.expectMessage({ error: 'Invalid JSON.' });
	});

	test('I-22 deeply nested JSON is refused', async ({ connect }) => {
		const sender = await connect();

		sender.sendRaw('['.repeat(10_000) + ']'.repeat(10_000));

		await sender.expectMessage({ error: 'Invalid message.' });
	});

	test('I-23 a message up to the size limit is passed on', async ({
		connect,
	}) => {
		const sender = await connect();
		const recipient = await connect();

		const offer = { type: 'offer', sdp: 'x'.repeat(17_500) };
		sender.send(recipient.uuid, 'description', offer);

		await recipient.expectMessage({ subject: 'description', payload: offer });
	});

	test(
		'I-24 a message above the size limit ends only the connection of its sender',
		{ tag: '@smoke' },
		async ({ connect }) => {
			const sender = await connect();
			const [first, second] = [await connect(), await connect()];

			sender.send(first.uuid, 'description', {
				type: 'offer',
				sdp: 'x'.repeat(24_576),
			});
			await sender.closed;

			const answer = { type: 'answer', sdp: 'v=0\r\n' };
			second.send(first.uuid, 'description', answer);
			await first.expectMessage({ subject: 'description', payload: answer });
			expect(
				first.received.filter(({ subject }) => subject === 'description'),
			).toHaveLength(1);
		},
	);

	for (const claimed of ['server', UUID]) {
		test(`I-25 a message carries its real sender, not the claimed "${claimed}"`, async ({
			connect,
		}) => {
			const sender = await connect();
			const recipient = await connect();

			const offer = { type: 'offer', sdp: 'v=0\r\n' };
			for (const to of [recipient.uuid, 'all']) {
				const envelope = {
					sender: sender.uuid,
					recipient: to,
					subject: 'description',
				};
				const payload = await FAMILY.seal(envelope, offer);
				sender.sendRaw(
					JSON.stringify({ ...envelope, sender: claimed, payload }),
				);
				await recipient.expectMessage({
					sender: sender.uuid,
					recipient: to,
					subject: 'description',
					payload: offer,
				});
			}
			expect(recipient.received.map(({ sender }) => sender)).toEqual([
				'server',
				sender.uuid,
				sender.uuid,
			]);
		});
	}
});

test.describe('Browser protection', () => {
	for (const path of [
		'/',
		'/service-worker.js',
		'/no-such-file.html',
		'/api/connect',
		'/api/status',
	]) {
		test(`I-26 the answer to ${path} carries the protection rules`, async ({
			request,
		}) => {
			const headers = (await request.get(path)).headers();

			const policy = headers['content-security-policy']?.split('; ') ?? [];
			expect(policy).toContain("default-src 'self'");
			expect(policy).toContain("frame-ancestors 'none'");
			expect(policy).toContain("script-src 'self'");
			expect(headers['permissions-policy']).toBe(
				'camera=(self), microphone=(self)',
			);
			expect(headers['x-content-type-options']).toBe('nosniff');
			expect(headers['referrer-policy']).toBe('no-referrer');
		});
	}
});

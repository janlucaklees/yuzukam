import { FAMILY, OTHER_FAMILY } from '../../support/family';
import {
	APP_VERSION,
	expect,
	requestConnection,
	requestRaw,
	test,
} from '../../support/server';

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
			protocols: `yuzukam, device.${UUID}`,
			answer: 'No version given.',
		},
		{
			id: 'I-6',
			missing: 'no uuid',
			query: `version=${APP_VERSION}`,
			protocols: 'yuzukam',
			answer: 'No uuid given.',
		},
		{
			id: 'I-7',
			missing: 'an invalid uuid',
			query: `version=${APP_VERSION}`,
			protocols: 'yuzukam, device.nursery',
			answer: 'Invalid uuid.',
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
				'Sec-WebSocket-Protocol': `yuzukam, room.${FAMILY.roomId}, device.${UUID}`,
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

		const renewed = await connect({ uuid: old.uuid });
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

		const renewed = await connect({ uuid });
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

		const stale = await connect({ version: '0.0.1', uuid: current.uuid });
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
		const second = await connect({ family: OTHER_FAMILY, uuid: first.uuid });
		const other = await connect();

		other.send(first.uuid, 'description', { type: 'offer', sdp: 'v=0\r\n' });

		await first.expectMessage({ subject: 'description' });
		expect(second.received.map(({ subject }) => subject)).toEqual([
			'connection-confirmed',
		]);
	});

	for (const { title, protocols } of [
		{ title: 'no room', protocols: `yuzukam, device.${UUID}` },
		{
			title: 'a room with an improper id',
			protocols: `yuzukam, room.nursery, device.${UUID}`,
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

		const connectAs = (uuid: string): Promise<number> =>
			requestConnection({
				'Sec-WebSocket-Protocol': `yuzukam, room.${OTHER_FAMILY.roomId}, device.${uuid}`,
			});
		expect(await connectAs(UUID)).toBe(429);
		expect(await connectAs(clients[0].uuid)).toBe(101);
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

		sender.sendRaw('['.repeat(30_000) + ']'.repeat(30_000));

		await sender.expectMessage({ error: 'Invalid message.' });
	});

	test('I-23 a message up to the size limit is passed on', async ({
		connect,
	}) => {
		const sender = await connect();
		const recipient = await connect();

		const offer = { type: 'offer', sdp: 'x'.repeat(48_000) };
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
				sdp: 'x'.repeat(65_536),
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
			const scripts = policy.find((rule) => rule.startsWith('script-src'));
			expect(scripts).toMatch(/^script-src 'self'( 'sha256-[\w+/]+=*')+$/);
			expect(headers['permissions-policy']).toBe(
				'camera=(self), microphone=(self)',
			);
			expect(headers['x-content-type-options']).toBe('nosniff');
			expect(headers['referrer-policy']).toBe('no-referrer');
		});
	}
});

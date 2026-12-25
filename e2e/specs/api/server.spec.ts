import { APP_VERSION, expect, requestRaw, test } from '../../support/server';

const UUID = '3f0f0f6e-7b1c-4c8e-9a51-0c6c1d1f7a10';

test.describe('Pages and files', () => {
	test('I-1 the start page is served', { tag: '@smoke' }, async ({ request }) => {
		const response = await request.get('/');

		expect(response.status()).toBe(200);
		expect(response.headers()['content-type']).toContain('text/html');
		expect(await response.text()).toContain('<title>Yuzukam</title>');
	});

	test('I-2 a file of the app is served', async ({ request }) => {
		const response = await request.get('/manifest.json');

		expect(response.status()).toBe(200);
		expect((await response.json()).name).toBe('Yuzukam');
	});

	test('I-3 an unknown file is answered with 404', { tag: '@smoke' }, async ({ request }) => {
		const response = await request.get('/no-such-file.html');

		expect(response.status()).toBe(404);
		expect(await response.text()).toBe('Not found');
	});

	for (const path of [
		'/../server.js',
		'/%2e%2e/server.js',
		'/..%2fserver.js',
		'/..%2f..%2f..%2f..%2fetc/passwd',
		'//etc/passwd'
	]) {
		test(`I-4 a file outside the app is not served: ${path}`, async () => {
			expect(await requestRaw(path)).toEqual({ status: 404, body: 'Not found' });
		});
	}
});

test.describe('Connecting', () => {
	for (const { id, missing, query, answer } of [
		{ id: 'I-5', missing: 'no version', query: `uuid=${UUID}`, answer: 'No version given.' },
		{ id: 'I-6', missing: 'no uuid', query: `version=${APP_VERSION}`, answer: 'No uuid given.' },
		{
			id: 'I-7',
			missing: 'an invalid uuid',
			query: `version=${APP_VERSION}&uuid=nursery`,
			answer: 'Invalid uuid.'
		}
	]) {
		test(`${id} connecting with ${missing} is refused`, { tag: '@smoke' }, async ({ request }) => {
			const response = await request.get(`/api/connect?${query}`);

			expect(response.status()).toBe(400);
			expect(await response.text()).toBe(answer);
		});
	}

	test('I-8 a plain request instead of a WebSocket is refused', async ({ request }) => {
		const response = await request.get(`/api/connect?version=${APP_VERSION}&uuid=${UUID}`);

		expect(response.status()).toBe(500);
		expect(await response.text()).toBe('Upgrade failed');
	});

	test('I-9 a client is confirmed and announced to the others', async ({ connect }) => {
		const first = await connect();
		const second = await connect();

		await second.expectMessage({
			sender: 'server',
			recipient: second.uuid,
			subject: 'connection-confirmed'
		});
		await first.expectMessage({
			sender: 'server',
			subject: 'client-connected',
			payload: { uuid: second.uuid }
		});
	});

	test('I-10 a client that leaves is announced to the others', async ({ connect }) => {
		const staying = await connect();
		const leaving = await connect();

		await leaving.close();

		await staying.expectMessage({
			sender: 'server',
			subject: 'client-disconnected',
			payload: { uuid: leaving.uuid }
		});
	});

	test('I-11 a client of another version is closed and not announced', async ({ connect }) => {
		const observer = await connect();

		const stale = await connect('0.0.1');
		expect(await stale.closed).toBe(4464);

		// Whatever the server had to say about the stale client came before this.
		const next = await connect();
		await observer.expectMessage({
			subject: 'client-connected',
			payload: { uuid: next.uuid }
		});
		expect(JSON.stringify(observer.received)).not.toContain(stale.uuid);
		expect(stale.received).toEqual([]);
	});
});

test.describe('Passing messages on', () => {
	test(
		'I-12 a message to one client reaches only that one',
		{ tag: '@smoke' },
		async ({ connect }) => {
			const sender = await connect();
			const recipient = await connect();
			const bystander = await connect();

			const offer = { type: 'offer', sdp: 'v=0\r\n' };
			sender.send(recipient.uuid, 'description', offer);
			sender.send('all', 'metadata', { uuid: sender.uuid, type: 'camera', name: 'Nursery' });

			await recipient.expectMessage({
				sender: sender.uuid,
				recipient: recipient.uuid,
				subject: 'description',
				payload: offer
			});
			// Sent later, so the offer would have arrived before it.
			await bystander.expectMessage({ subject: 'metadata' });
			expect(bystander.received.map(({ subject }) => subject)).not.toContain('description');
		}
	);

	test('I-13 a message to all reaches everyone but its sender', async ({ connect }) => {
		const sender = await connect();
		const others = [await connect(), await connect()];

		const payload = { uuid: sender.uuid, type: 'camera', name: 'Nursery' };
		sender.send('all', 'introduction', payload);

		for (const other of others) {
			await other.expectMessage({ sender: sender.uuid, subject: 'introduction', payload });
		}
		// The answer to this comes after anything the message to all could have brought back.
		sender.sendRaw('{');
		await sender.expectMessage({ error: 'Invalid JSON.' });
		expect(sender.received.map(({ subject }) => subject)).not.toContain('introduction');
	});

	test('I-14 a message to an unknown client is answered with an error', async ({ connect }) => {
		const sender = await connect();

		sender.send(UUID, 'description', { type: 'offer', sdp: 'v=0\r\n' });

		await sender.expectMessage({ error: 'Invalid Recipient.' });
	});

	test(
		'I-15 malformed JSON is answered with an error, and the client stays connected',
		{
			tag: '@smoke'
		},
		async ({ connect }) => {
			const sender = await connect();
			const recipient = await connect();

			sender.sendRaw('{"recipient":');
			await sender.expectMessage({ error: 'Invalid JSON.' });

			const answer = { type: 'answer', sdp: 'v=0\r\n' };
			sender.send(recipient.uuid, 'description', answer);
			await recipient.expectMessage({ subject: 'description', payload: answer });
		}
	);
});

import { FAMILY } from '../../support/family';
import { watchServerMemory } from '../../support/outages';
import {
	expect,
	LIMITED_HOST,
	ownAddress,
	test,
	type Client,
} from '../../support/server';

const MEGABYTE = 1024 * 1024;

/** As large as the largest message the app sends, a description from Chromium, once it is sealed. */
const DESCRIPTION = { type: 'offer', sdp: 'x'.repeat(6_000) };
const CANDIDATE = { candidate: 'x'.repeat(200), sdpMid: '0' };
/** Nearly as large as a message may be: 30 kB once it is sealed. */
const LARGE = { type: 'offer', sdp: 'x'.repeat(22_000) };

/** Settles with whether the connection of the client is still there after a moment. */
function isStillConnected(client: Client): Promise<boolean> {
	return Promise.race([
		client.closed.then(() => false),
		new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 100)),
	]);
}

/**
 * Has the sender send 30 kB that many times, the way `send` says. Ten at a time, and then waits until the
 * server has dealt with them: all at once, the server would occupy more for reading them than for keeping
 * them, and the test could not tell the two apart.
 */
async function sendSteadily(
	sender: Client,
	times: number,
	send: () => void,
): Promise<void> {
	for (let count = 1; count <= times; count++) {
		send();
		if (count % 10 === 0) {
			sender.send(sender.uuid, 'presence', { count });
			await sender.expectMessage({ subject: 'presence', payload: { count } });
		}
	}
}

test.describe('Limits of the server', () => {
	test('I-33 a client that does not take its messages is disconnected, and the server keeps little for it', async ({
		connect,
		hold,
	}) => {
		const observer = await connect({ address: '203.0.113.30' });
		const idle = [];
		for (let count = 0; count < 3; count++) {
			idle.push(
				await hold({
					address: '203.0.113.31',
					family: FAMILY,
					isReading: false,
				}),
			);
		}
		const kept = await watchServerMemory();

		// To two of them alone, and to the third as a message to all: both ways through the server.
		for (const [index, { uuid }] of idle.slice(0, 2).entries()) {
			const sender = await connect({ address: `203.0.113.${32 + index}` });
			// 6 MB, far more than the server and the system keep for one that does not take it.
			await sendSteadily(sender, 200, () =>
				sender.send(uuid, 'description', LARGE),
			);
			await observer.expectMessage({
				sender: 'server',
				subject: 'client-disconnected',
				payload: { uuid },
			});
			await sender.close();
		}
		const toAll = await connect({ address: '203.0.113.34' });
		await sendSteadily(toAll, 130, () =>
			toAll.send('all', 'presence', { type: 'camera', filling: LARGE.sdp }),
		);
		await observer.expectMessage({
			sender: 'server',
			subject: 'client-disconnected',
			payload: { uuid: idle[2].uuid },
		});

		// That they are disconnected is what shows the limit: without it, none of them is. The memory is a
		// second look. The server may keep 512 KiB and a message for one of them at a time, which takes
		// about 1.2 MB; with what it needs to pass 16 MB on, it occupied 6.5 MB more when this was written.
		expect(await kept()).toBeLessThan(12 * MEGABYTE);
		expect(await isStillConnected(observer)).toBe(true);
	});

	test('I-34 an address that has had too much sent is not served again by connecting anew', async ({
		connect,
	}) => {
		const host = LIMITED_HOST;
		const address = '203.0.113.40';
		const first = await connect({ host, address });

		// Fewer messages than one connection may send, but more bytes than the address may: 2 MiB there.
		for (let count = 0; count < 80; count++) {
			first.send(first.uuid, 'description', LARGE);
		}
		expect(await first.closed).toBe(4429);

		const second = await connect({ host, address });
		for (let count = 0; count < 3; count++) {
			second.send(second.uuid, 'description', LARGE);
		}
		expect(await second.closed).toBe(4429);

		const other = await connect({ host, address: '203.0.113.41' });
		other.sendRaw('{"subject":"ping"}');
		await other.expectMessage({ sender: 'server', subject: 'pong' });
	});

	test('I-35 the server takes no more than its number of connections', async ({
		hold,
	}) => {
		const host = LIMITED_HOST;
		const held = [];
		for (let count = 0; count < 12; count++) {
			held.push(await hold({ host, address: `203.0.113.${50 + (count % 6)}` }));
		}
		expect(held.map(({ status }) => status)).toEqual(Array(12).fill(101));

		expect((await hold({ host, address: '203.0.113.56' })).status).toBe(429);
		// Whoever watches over the server still gets an answer, or a full server would be taken for a dead one.
		expect((await fetch(`http://${host}/api/status`)).status).toBe(204);

		held[0].end();
		await expect
			.poll(async () => (await hold({ host, address: '203.0.113.56' })).status)
			.toBe(101);
	});

	for (const { title, addresses, same, other } of [
		{
			title: 'IPv4',
			addresses: Array(5).fill('203.0.113.60'),
			same: '::ffff:203.0.113.60',
			other: '203.0.113.61',
		},
		{
			title: 'IPv6, where a household has many',
			addresses: [1, 2, 3, 4, 5].map((host) => `2001:db8:0:1::${host}`),
			same: '2001:db8:0:1:ffff:ffff:ffff:9',
			other: '2001:db8:0:2::1',
		},
	]) {
		test(`I-36 an address gets no more than its number of connections: ${title}`, async ({
			hold,
		}) => {
			const host = LIMITED_HOST;
			for (const address of addresses) {
				expect((await hold({ host, address })).status).toBe(101);
			}

			expect((await hold({ host, address: same })).status).toBe(429);
			expect((await hold({ host, address: other })).status).toBe(101);
		});
	}

	test('I-37 an address cannot connect again and again without end', async ({
		hold,
	}) => {
		const host = LIMITED_HOST;
		const address = '203.0.113.70';
		for (let count = 0; count < 10; count++) {
			const connection = await hold({ host, address });
			expect(connection.status).toBe(101);
			connection.end();
		}

		expect((await hold({ host, address })).status).toBe(429);
		expect((await hold({ host, address: '203.0.113.71' })).status).toBe(101);
	});

	for (const { title, host, claim } of [
		{
			title: 'sent directly, not through the proxy',
			host: (): string => `${ownAddress()}:3001`,
			claim: (count: number): string => `198.51.100.${count}`,
		},
		{
			title: 'put in front of what the proxy says',
			host: (): string => LIMITED_HOST,
			claim: (count: number): string => `198.51.100.${count}, 203.0.113.80`,
		},
	]) {
		test(`I-38 a made-up forwarded address does not get around the limits: ${title}`, async ({
			hold,
		}) => {
			for (let count = 1; count <= 5; count++) {
				expect(
					(await hold({ host: host(), address: claim(count) })).status,
				).toBe(101);
			}

			expect((await hold({ host: host(), address: claim(6) })).status).toBe(
				429,
			);
		});
	}

	test('I-39 a family of 20 that connects all at once, twice, is served', async ({
		connect,
	}) => {
		const address = '203.0.113.90';
		const uuids = Array.from({ length: 20 }, () => crypto.randomUUID());

		for (let round = 0; round < 2; round++) {
			const clients = await Promise.all(
				uuids.map((uuid) => connect({ uuid, address })),
			);
			const cameras = clients.slice(0, 10);
			const monitors = clients.slice(10);

			// What the app sends when cameras and monitors find each other, measured.
			for (const client of clients) {
				client.send('all', 'introduction', { type: 'camera' });
			}
			for (const [from, to] of [
				[cameras, monitors],
				[monitors, cameras],
			]) {
				for (const sender of from) {
					for (const { uuid } of to) {
						sender.send(uuid, 'presence', { type: 'camera' });
						sender.send(uuid, 'description', DESCRIPTION);
						sender.send(uuid, 'icecandidate', CANDIDATE);
						sender.send(uuid, 'icecandidate', CANDIDATE);
					}
				}
			}

			for (const client of clients) {
				await expect
					.poll(
						() =>
							client.received.filter(({ subject }) => subject === 'description')
								.length,
					)
					.toBe(10);
				expect(await isStillConnected(client)).toBe(true);
			}

			await Promise.all(clients.map((client) => client.close()));
		}
	});

	test('I-40 what an address has sent is counted in bytes, not in characters', async ({
		connect,
	}) => {
		const host = LIMITED_HOST;
		const client = await connect({ host, address: '203.0.113.120' });

		// 27 kB each, in 9,000 characters: the 2 MiB of this server are 76 of these, or 226 if characters
		// were counted.
		const message = JSON.stringify({
			recipient: crypto.randomUUID(),
			subject: 'presence',
			payload: { iv: 'AAAA', data: '€'.repeat(9_000) },
		});
		for (let count = 0; count < 100; count++) {
			client.sendRaw(message);
		}

		expect(await client.closed).toBe(4429);
		// It is told each time that nobody has that name, until the address has had its bytes.
		expect(
			client.received.filter(({ error }) => error === 'Invalid Recipient.')
				.length,
		).toBeLessThan(80);
	});

	test('I-41 a slow device is not disconnected for twice what a full family sends it at once', async ({
		connect,
		hold,
	}) => {
		const observer = await connect({ address: '203.0.113.140' });
		const slow = await hold({
			address: '203.0.113.141',
			family: FAMILY,
			isReading: false,
		});
		const sender = await connect({ address: '203.0.113.142' });

		// What 19 other devices send to one that joins them, measured: 210 kB. Twice. This shows that such
		// a device is not disconnected. It does not show where the limit is: the system takes a good part
		// of the 420 kB before any of it waits in the server, so a far smaller limit would pass as well.
		for (let device = 0; device < 2 * 19; device++) {
			sender.send(slow.uuid, 'presence', { type: 'camera' });
			sender.send(slow.uuid, 'description', DESCRIPTION);
			for (let count = 0; count < 5; count++) {
				sender.send(slow.uuid, 'icecandidate', CANDIDATE);
			}
		}
		// The answer to this comes after the server has passed all of it on.
		sender.sendRaw('{');
		await sender.expectMessage({ error: 'Invalid JSON.' });
		expect(slow.isOpen()).toBe(true);

		slow.read();
		await expect.poll(() => slow.taken()).toBeGreaterThan(400_000);
		expect(slow.isOpen()).toBe(true);
		expect(observer.received.map(({ subject }) => subject)).not.toContain(
			'client-disconnected',
		);
	});

	for (const { title, written, plain } of [
		{
			title: 'IPv4 with a port',
			written: (count: number): string => `203.0.113.170:${5000 + count}`,
			plain: '203.0.113.170',
		},
		{
			title: 'IPv6 in brackets with a port',
			written: (count: number): string => `[2001:db8:0:9::${count}]:443`,
			plain: '2001:db8:0:9::9',
		},
	]) {
		test(`I-44 a forwarded address that a proxy wrote with a port is counted as that address: ${title}`, async ({
			hold,
		}) => {
			const host = LIMITED_HOST;
			for (let count = 1; count <= 5; count++) {
				expect((await hold({ host, address: written(count) })).status).toBe(
					101,
				);
			}

			expect((await hold({ host, address: plain })).status).toBe(429);
		});
	}

	test('I-45 a message to all counts once for everybody it goes to, with what the server adds', async ({
		connect,
		hold,
	}) => {
		const host = LIMITED_HOST;
		const others = [];
		for (let count = 0; count < 11; count++) {
			others.push(
				await hold({
					host,
					address: `203.0.113.${180 + (count % 3)}`,
					family: FAMILY,
				}),
			);
		}
		const sender = await connect({ host, address: '203.0.113.183' });

		// 174 bytes as sent, 222 as passed on, and 256 more for each of the 11 it goes to: 5,258 a message,
		// so the 2 MiB of this server are 398 of them. Counted as sent, with the 256 once, they would be
		// 966, and the limit of 500 messages would end it first.
		const message = JSON.stringify({
			recipient: 'all',
			subject: 'presence',
			payload: { iv: 'AAAA', data: 'x'.repeat(100) },
		});
		for (let count = 0; count < 480; count++) {
			sender.sendRaw(message);
		}
		expect(await sender.closed).toBe(4429);

		// Each got the 398 messages, 226 bytes on the line, and a few lines about who came and went.
		const taken = others[0].taken();
		expect(taken).toBeGreaterThan(392 * 226);
		expect(taken).toBeLessThan(412 * 226);
	});

	test('I-43 a connection that the server ends as it begins does not stay counted', async ({
		connect,
		hold,
	}) => {
		const host = LIMITED_HOST;
		const address = '203.0.113.160';
		const outdated = await connect({ host, address, version: '0.0.1' });
		expect(await outdated.closed).toBe(4464);

		// All 5 connections this server gives an address are still there.
		for (let count = 0; count < 5; count++) {
			expect((await hold({ host, address })).status).toBe(101);
		}
		expect((await hold({ host, address })).status).toBe(429);
	});

	test('I-42 a request that asks for a connection but cannot become one costs its address nothing', async ({
		hold,
	}) => {
		const host = LIMITED_HOST;
		const address = '203.0.113.150';
		for (let count = 0; count < 12; count++) {
			expect((await hold({ host, address, hasKey: false })).status).toBe(426);
		}

		// All 10 new connections this server gives an address at once are still there.
		for (let count = 0; count < 10; count++) {
			const connection = await hold({ host, address });
			expect(connection.status).toBe(101);
			connection.end();
		}
	});
});

import { ACCESS_COOKIE, COOKIE_NAME, PIN, sendPin } from '../../support/access';
import { expect, requestConnection, test } from '../../support/server';

const HOST = 'localhost:3000';

const OWN_PAGE = { Origin: `http://${HOST}` };

test.describe('PIN', () => {
	for (const { title, headers } of [
		{ title: 'no cookie, from the own page', headers: { ...OWN_PAGE, Cookie: '' } },
		{ title: 'no cookie, from a program', headers: { Cookie: '' } },
		{ title: 'an empty cookie', headers: { Cookie: `${COOKIE_NAME}=` } },
		{ title: 'an invented cookie', headers: { Cookie: `${COOKIE_NAME}=${'A'.repeat(43)}` } },
		{ title: 'the PIN as the cookie', headers: { Cookie: `${COOKIE_NAME}=${encodeURI(PIN)}` } },
		{ title: 'an unreadable cookie', headers: { Cookie: `${COOKIE_NAME}=%E0%A4%A; =;;` } }
	]) {
		test(`A-1 no connection with ${title}`, { tag: '@smoke' }, async ({ connect }) => {
			const known = await connect();

			expect((await requestConnection(headers, { uuid: known.uuid })).status).toBe(401);

			// The device whose uuid was used has not been pushed out.
			const other = await connect();
			await known.expectMessage({ subject: 'client-connected', payload: { uuid: other.uuid } });
		});
	}

	test('A-2 the right PIN gives a cookie that lets the device in', async () => {
		const { status, setCookie, cookie } = await sendPin(HOST, PIN, OWN_PAGE);

		expect(status).toBe(204);
		const attributes = setCookie!.split('; ').slice(1);
		expect(attributes).toEqual(
			expect.arrayContaining(['HttpOnly', 'SameSite=Strict', 'Path=/', 'Max-Age=34560000'])
		);
		expect(attributes).not.toContain('Secure');
		expect(cookie).not.toContain(encodeURIComponent(PIN));

		const connection = await requestConnection({ ...OWN_PAGE, Cookie: cookie });
		expect(connection.status).toBe(101);
		// Renewed with every connection.
		expect(connection.setCookie).toBe(setCookie);
	});

	test('A-3 behind HTTPS the cookie is only for HTTPS', async () => {
		const headers = { Host: 'yuzukam.example', Origin: 'https://yuzukam.example' };

		const connection = await requestConnection(headers);

		expect(connection.status).toBe(101);
		expect(connection.setCookie).toContain('; Secure');
	});

	test('A-4 a foreign page cannot send a PIN', async () => {
		const answer = await sendPin(HOST, PIN, { Origin: 'http://evil.example' });

		expect(answer.status).toBe(403);
		expect(answer.setCookie).toBeUndefined();
	});

	test('A-5 the same PIN typed with other characters is right', async () => {
		expect(PIN.normalize('NFD')).not.toBe(PIN);

		expect((await sendPin(HOST, PIN.normalize('NFD'))).status).toBe(204);
	});

	test('A-6 a cookie works after a restart, but not with another PIN', async () => {
		// Two servers that never knew each other, with the same PIN: the same as a restart.
		expect((await requestConnection({}, { host: 'app-guessing:3000' })).status).toBe(101);
		expect((await requestConnection({}, { host: 'app-other-pin:3000' })).status).toBe(401);
	});

	test('A-7 guessing is slowed down, also in parallel', { tag: '@smoke' }, async ({ connect }) => {
		const host = 'app-guessing:3000';
		const signedIn = await connect({ host });

		const guesses = Array.from({ length: 100 }, (_, index) => sendPin(host, `guess ${index}`));
		const answers = await Promise.all(guesses);

		expect(answers.filter(({ reason }) => reason === 'wrong-pin')).toHaveLength(5);
		const refused = answers.filter(({ reason }) => reason === 'too-many-attempts');
		expect(refused).toHaveLength(95);
		for (const { status, waitSeconds } of refused) {
			expect(status).toBe(429);
			expect(waitSeconds).toBeGreaterThan(0);
			expect(waitSeconds).toBeLessThanOrEqual(60);
		}
		// Not even the right one, or guessing could go on.
		expect((await sendPin(host, PIN)).status).toBe(429);

		// Devices that are signed in notice nothing.
		const another = await connect({ host });
		await signedIn.expectMessage({
			subject: 'client-connected',
			payload: { uuid: another.uuid }
		});
	});

	test('A-8 an oversized PIN is refused, and the server goes on', async () => {
		expect((await sendPin(HOST, 'x'.repeat(1_000_000))).status).toBe(413);

		expect((await sendPin(HOST, PIN)).status).toBe(204);
	});

	for (const { title, host, pins } of [
		{ title: 'no PIN', host: 'app-no-pin:3000', pins: ['', 'undefined', PIN] },
		{ title: 'a PIN of five characters', host: 'app-short-pin:3000', pins: ['12345', '', PIN] }
	]) {
		test(`A-9 a server with ${title} lets nobody in`, { tag: '@smoke' }, async () => {
			for (const pin of pins) {
				expect(await sendPin(host, pin)).toMatchObject({ status: 401, reason: 'pin-not-set' });
			}
			for (const Cookie of ['', `${COOKIE_NAME}=`, `${COOKIE_NAME}=undefined`, ACCESS_COOKIE]) {
				expect((await requestConnection({ Cookie }, { host })).status).toBe(401);
			}
		});
	}

	test('A-10 an outdated app without a cookie is only told to renew itself', async ({
		connect
	}) => {
		const observer = await connect();

		const stale = await connect({ version: '0.0.1', cookie: '' });
		expect(await stale.closed).toBe(4464);

		const next = await connect();
		await observer.expectMessage({ subject: 'client-connected', payload: { uuid: next.uuid } });
		expect(JSON.stringify(observer.received)).not.toContain(stale.uuid);
		expect(stale.received).toEqual([]);
	});
});

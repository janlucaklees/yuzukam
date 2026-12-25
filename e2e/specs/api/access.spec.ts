import { createHmac, scryptSync } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import {
	ACCESS_COOKIE,
	askAccess,
	COOKIE_NAME,
	OTHER_PIN,
	PIN,
	sendPin
} from '../../support/access';
import { expect, requestConnection, test } from '../../support/server';

const HOST = 'localhost:3000';

/** Everything here is public but the PIN, so anyone could try the cookies of all short PINs. */
function cookieFromPinAlone(): string {
	const options = { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 };
	const token = scryptSync(PIN, COOKIE_NAME, 32, options).toString('base64url');
	return `${COOKIE_NAME}=${token}`;
}

function cookieFromSecret(secret: string): string {
	return `${COOKIE_NAME}=${createHmac('sha256', secret).update(PIN).digest('base64url')}`;
}

const OWN_PAGE = { Origin: `http://${HOST}` };

test.describe('PIN', () => {
	for (const { title, headers } of [
		{ title: 'no cookie, from the own page', headers: { ...OWN_PAGE, Cookie: '' } },
		{ title: 'no cookie, from a program', headers: { Cookie: '' } },
		{ title: 'an empty cookie', headers: { Cookie: `${COOKIE_NAME}=` } },
		{ title: 'an invented cookie', headers: { Cookie: `${COOKIE_NAME}=${'A'.repeat(43)}` } },
		{ title: 'the PIN as the cookie', headers: { Cookie: `${COOKIE_NAME}=${encodeURI(PIN)}` } },
		{ title: 'a cookie made from the right PIN alone', headers: { Cookie: cookieFromPinAlone() } },
		{ title: 'an unreadable cookie', headers: { Cookie: `${COOKIE_NAME}=%E0%A4%A; =;;` } }
	]) {
		test(`K-1 no connection with ${title}`, { tag: '@smoke' }, async ({ connect }) => {
			const known = await connect();

			expect((await requestConnection(headers, { uuid: known.uuid })).status).toBe(401);
			expect(await askAccess(HOST, headers.Cookie)).toBe(401);

			// The device whose uuid was used has not been pushed out.
			const other = await connect();
			await known.expectMessage({ subject: 'client-connected', payload: { uuid: other.uuid } });
		});
	}

	test('K-2 the right PIN gives a cookie that lets the device in', async () => {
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

	test('K-3 behind HTTPS the cookie is only for HTTPS', async () => {
		const headers = { Host: 'yuzukam.example', Origin: 'https://yuzukam.example' };

		const connection = await requestConnection(headers);

		expect(connection.status).toBe(101);
		expect(connection.setCookie).toContain('; Secure');
	});

	test('K-4 a foreign page cannot send a PIN', async () => {
		const answer = await sendPin(HOST, PIN, { Origin: 'http://evil.example' });

		expect(answer.status).toBe(403);
		expect(answer.setCookie).toBeUndefined();
	});

	test('K-5 the same PIN typed with other characters is right', async () => {
		expect(PIN.normalize('NFD')).not.toBe(PIN);

		expect((await sendPin(HOST, PIN.normalize('NFD'))).status).toBe(204);
	});

	for (const { title, host, status } of [
		// Two servers that never knew each other, with the same settings: the same as a restart.
		{ title: 'works after a restart', host: 'app-guessing:3000', status: 101 },
		{ title: 'does not work with another PIN', host: 'app-other-pin:3000', status: 401 },
		{ title: 'does not work with another secret', host: 'app-other-secret:3000', status: 401 },
		{ title: 'does not work without a secret', host: 'app-no-secret:3000', status: 401 }
	]) {
		test(`K-6 a cookie ${title}`, async () => {
			expect((await requestConnection({}, { host })).status).toBe(status);
			expect(await askAccess(host, ACCESS_COOKIE)).toBe(status === 101 ? 204 : 401);
		});
	}

	for (const { title, host, secret } of [
		{ title: 'a missing', host: 'app-no-secret:3000', secret: '' },
		{ title: 'too short a', host: 'app-short-secret:3000', secret: process.env.SHORT_SECRET! }
	]) {
		test(`K-18 ${title} secret is not used for the cookie`, async () => {
			const cookie = cookieFromSecret(secret);
			expect((await requestConnection({ Cookie: cookie }, { host })).status).toBe(401);
			expect(await askAccess(host, cookie)).toBe(401);
			expect(await askAccess(host, cookieFromPinAlone())).toBe(401);

			expect(await askAccess(host, (await sendPin(host, PIN)).cookie)).toBe(204);
		});
	}

	test('K-20 HTTPS and HTTP on the same host do not get in the way of each other', async () => {
		const secure = await sendPin(HOST, PIN, { Origin: `https://${HOST}` });
		const plain = await sendPin(HOST, PIN, OWN_PAGE);

		// A browser refuses to replace a cookie from HTTPS over HTTP, and does not send it there.
		expect(secure.cookie.split('=')[0]).toBe(`__Host-${COOKIE_NAME}`);
		expect(plain.cookie.split('=')[0]).toBe(COOKIE_NAME);
		for (const { cookie } of [secure, plain]) {
			expect(await askAccess(HOST, cookie)).toBe(204);
		}
	});

	test('K-7 guessing is slowed down, also in parallel', { tag: '@smoke' }, async ({ connect }) => {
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

	test('K-8 an oversized PIN is refused, and the server goes on', async () => {
		// Little more than the limit: a longer one may still be on its way when the server hangs up.
		expect((await sendPin(HOST, 'x'.repeat(5000))).status).toBe(413);

		expect((await sendPin(HOST, PIN)).status).toBe(204);
	});

	for (const { title, name } of [
		{ title: 'no PIN', name: 'missing' },
		{ title: 'an empty PIN', name: 'empty' },
		{ title: 'a PIN of five characters', name: 'short' }
	]) {
		test(`K-9 a server with ${title} does not start`, { tag: '@smoke' }, async () => {
			// Written by the service refused-starts, see docker-compose.yml.
			const [code, log] = await Promise.all(
				['code', 'log'].map((type) => readFile(`test-results/starts/${name}.${type}`, 'utf8'))
			);

			expect(code).toBe('1\n');
			expect(log.trim()).toBe(
				"Yuzukam can't start: YUZUKAM_PIN is missing or shorter than 6 characters. Set it, always in quotes, for example YUZUKAM_PIN='your own PIN', and start Yuzukam again."
			);
		});
	}

	test('K-14 a PIN of exactly six characters is enough', async () => {
		expect([...OTHER_PIN]).toHaveLength(6);

		expect((await sendPin('app-other-pin:3000', OTHER_PIN)).status).toBe(204);
	});

	test('K-10 an outdated app without a cookie is only told to renew itself', async ({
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

import { expect, test, type Page } from '@playwright/test';

import { browserCookie } from '../../support/access';

/** Opens a page that is not Yuzukam's. */
async function openForeignPage(page: Page, address: string, body = ''): Promise<void> {
	await page.route(address, (route) => route.fulfill({ contentType: 'text/html', body }));
	await page.goto(address);
}

/** What comes back when the open page asks the server for a connection. */
function connectFrom(page: Page): Promise<string> {
	return page.evaluate(
		(version) =>
			new Promise<string>((resolve) => {
				const uuid = '3f0f0f6e-7b1c-4c8e-9a51-0c6c1d1f7a10';
				const socket = new WebSocket(
					`ws://localhost:3000/api/connect?version=${version}&uuid=${uuid}`
				);
				socket.addEventListener('message', ({ data }) => resolve(JSON.parse(data).subject));
				socket.addEventListener('close', () => resolve('no connection'));
			}),
		process.env.APP_VERSION!
	);
}

test('B-1 a foreign page cannot embed the app', async ({ page }) => {
	const messages: string[] = [];
	page.on('console', (message) => messages.push(message.text()));

	await openForeignPage(
		page,
		'http://localhost:4000/',
		'<iframe src="http://localhost:3000/"></iframe>'
	);

	// Firefox names the rule that made it refuse the frame.
	await expect.poll(() => messages.join('\n')).toContain("frame-ancestors 'none'");
	expect(page.frames().map((frame) => frame.url())).not.toContain('http://localhost:3000/');
});

for (const { id, title, address } of [
	{ id: 'B-3', title: 'a foreign page', address: 'http://evil.example/' },
	{
		id: 'B-4',
		title: 'a page of another service on the same host',
		address: 'http://localhost:4000/'
	}
]) {
	test(`${id} ${title} cannot join, the own page can`, async ({ context, page }) => {
		// The device is signed in, and the browser sends its cookie along for the whole host.
		await context.addCookies([browserCookie]);
		await openForeignPage(page, address);
		expect(await connectFrom(page)).toBe('no connection');

		await page.goto('/');
		expect(await connectFrom(page)).toBe('connection-confirmed');
	});
}

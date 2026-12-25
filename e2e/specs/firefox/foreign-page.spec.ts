import { expect, test } from '@playwright/test';

for (const { id, title, address, result } of [
	{
		id: 'B-3',
		title: 'a foreign page cannot join',
		address: 'http://evil.example/',
		result: 'refused'
	},
	{
		id: 'B-4',
		title: 'a page of another service on the same host cannot join',
		address: 'http://localhost:4000/',
		result: 'refused'
	},
	{ id: 'B-5', title: 'the own page can join', address: '/', result: 'connection-confirmed' }
]) {
	test(`${id} ${title}`, async ({ page }) => {
		if (result === 'refused') {
			await page.route(address, (route) =>
				route.fulfill({ contentType: 'text/html', body: '<title>Foreign</title>' })
			);
		}
		await page.goto(address);

		const outcome = await page.evaluate(
			(version) =>
				new Promise<string>((resolve) => {
					const uuid = crypto
						.getRandomValues(new Uint8Array(6))
						.reduce(
							(text, byte) => text + byte.toString(16).padStart(2, '0'),
							'3f0f0f6e-7b1c-4c8e-9a51-'
						);
					const socket = new WebSocket(
						`ws://localhost:3000/api/connect?version=${version}&uuid=${uuid}`
					);
					socket.addEventListener('message', ({ data }) => resolve(JSON.parse(data).subject));
					socket.addEventListener('close', () => resolve('refused'));
				}),
			process.env.APP_VERSION!
		);

		expect(outcome).toBe(result);
	});
}

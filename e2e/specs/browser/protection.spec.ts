import { expect, test } from '@playwright/test';

test('B-2 the page can neither contact another host nor run an added script', async ({
	page,
}) => {
	const contacted: string[] = [];
	await page.route('http://evil.example/**', (route) => {
		contacted.push(route.request().url());
		return route.fulfill({
			headers: { 'Access-Control-Allow-Origin': '*' },
			body: '',
		});
	});
	await page.goto('/');

	await page.evaluate(async () => {
		const blocked: string[] = [];
		Object.assign(window, { blocked });
		document.addEventListener(
			'securitypolicyviolation',
			({ effectiveDirective }) => {
				blocked.push(effectiveDirective);
			},
		);
		await fetch('http://evil.example/data').catch(() => undefined);
		await new Promise((resolve) => {
			const image = new Image();
			image.onload = image.onerror = resolve;
			image.src = 'http://evil.example/image.png';
		});
		const script = document.createElement('script');
		script.textContent = 'window.added = true';
		document.body.append(script);
	});

	await expect
		.poll(() =>
			page.evaluate(() => (window as unknown as { blocked: string[] }).blocked),
		)
		.toEqual(['connect-src', 'img-src', 'script-src-elem']);
	expect(await page.evaluate(() => 'added' in window)).toBe(false);
	expect(contacted).toEqual([]);
});

import { expect, test } from '@playwright/test';

test('B-1 a foreign page cannot embed the app', async ({ page }) => {
	await page.route('http://localhost:4000/', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: '<iframe src="http://localhost:3000/"></iframe>'
		})
	);

	await page.goto('http://localhost:4000/');

	// The browser puts its own error page in place of the app.
	expect(page.frames().map((frame) => frame.url())).toEqual([
		'http://localhost:4000/',
		'chrome-error://chromewebdata/'
	]);
});

test('B-2 the page can neither contact another host nor run an added script', async ({ page }) => {
	const contacted: string[] = [];
	await page.route('http://evil.example/**', (route) => {
		contacted.push(route.request().url());
		return route.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, body: '' });
	});
	await page.goto('/');

	const blocked = await page.evaluate(async () => {
		const rules: string[] = [];
		document.addEventListener('securitypolicyviolation', ({ effectiveDirective }) => {
			rules.push(effectiveDirective);
		});
		await fetch('http://evil.example/data').catch(() => undefined);
		await new Promise((resolve) => {
			const image = new Image();
			image.onload = image.onerror = resolve;
			image.src = 'http://evil.example/image.png';
		});
		const script = document.createElement('script');
		script.textContent = 'window.added = true';
		document.body.append(script);
		// The browser reports in the order of the attempts, so the last one closes the list.
		while (!rules.includes('script-src-elem')) {
			await new Promise((resolve) => setTimeout(resolve, 10));
		}
		return { rules, scriptRan: 'added' in window };
	});

	expect(blocked).toEqual({
		rules: ['connect-src', 'img-src', 'script-src-elem'],
		scriptRan: false
	});
	expect(contacted).toEqual([]);
});

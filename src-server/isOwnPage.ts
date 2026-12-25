/**
 * Whether a request comes from Yuzukam's own page. A browser names the page's address in the Origin
 * header, and a page cannot change it. The scheme is not compared: behind a proxy that handles HTTPS,
 * this server only sees HTTP.
 */
export default function isOwnPage(request: Request): boolean {
	const origin = request.headers.get('origin');

	// Not a page in a browser.
	if (origin === null) {
		return true;
	}

	const host = request.headers.get('host')?.toLowerCase();
	return URL.canParse(origin) && new URL(origin).host === host;
}

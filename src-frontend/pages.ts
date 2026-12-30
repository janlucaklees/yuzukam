import createSecurityHeaders from '../src-server/securityHeaders';

const PORT = 3000;
const PUBLIC_DIRECTORY = './public';
/** Pages besides the app itself, which have an address without the ending of their file. */
const PAGES = ['/privacy', '/imprint'];
const SECURITY_HEADERS = createSecurityHeaders(PUBLIC_DIRECTORY);

// In bytes. Nothing this server delivers is asked for with a body.
const MAX_REQUEST_SIZE = 1024;

function respond(
	body: string | Bun.BunFile,
	status = 200,
	headers: Record<string, string> = {},
): Response {
	return new Response(body, {
		status,
		headers: { ...SECURITY_HEADERS, ...headers },
	});
}

// Delivers the pages and files of the app. It knows nothing of families and devices, and neither keeps nor logs
// who asks.
Bun.serve({
	port: PORT,
	hostname: '0.0.0.0',
	maxRequestBodySize: MAX_REQUEST_SIZE,
	fetch(req) {
		if (req.method !== 'GET' && req.method !== 'HEAD') {
			return respond('Method not allowed', 405, { Allow: 'GET, HEAD' });
		}

		const { pathname } = new URL(req.url);

		if (pathname === '/') {
			return respond(Bun.file(`${PUBLIC_DIRECTORY}/index.html`));
		}

		if (PAGES.includes(pathname)) {
			return respond(Bun.file(`${PUBLIC_DIRECTORY}${pathname}.html`));
		}

		return respond(Bun.file(`${PUBLIC_DIRECTORY}/${pathname}`));
	},
	error() {
		return respond('Not found', 404);
	},
});

console.log(`Pages served on http://localhost:${PORT}`);

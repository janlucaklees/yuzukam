import SECURITY_HEADERS from '../src-server/securityHeaders';

const PORT = 3000;
const PUBLIC_DIRECTORY = './public';

/** Built from src/entry-server.tsx. */
type Renderer = { fetch: (request: Request) => Promise<Response> };
const RENDERER = new URL('./renderer/server.js', import.meta.url).href;
const { default: renderer } = (await import(RENDERER)) as { default: Renderer };

/** Everything that is rendered, with the headers of its own. */
const PAGES: Record<string, Record<string, string>> = {
	'/': {},
	// In the language the browser asks for.
	'/privacy': { Vary: 'Accept-Language' },
	'/imprint': { Vary: 'Accept-Language' },
};

// In bytes. Nothing this server delivers is asked for with a body.
const MAX_REQUEST_SIZE = 1024;

function respond(
	body: BodyInit | null,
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
	async fetch(req) {
		if (req.method !== 'GET' && req.method !== 'HEAD') {
			return respond('Method not allowed', 405, { Allow: 'GET, HEAD' });
		}

		const { pathname } = new URL(req.url);

		if (Object.hasOwn(PAGES, pathname)) {
			const page = await renderer.fetch(req);
			return respond(page.body, page.status, {
				'Content-Type': 'text/html;charset=utf-8',
				...PAGES[pathname],
			});
		}

		return respond(Bun.file(`${PUBLIC_DIRECTORY}/${pathname}`));
	},
	error() {
		return respond('Not found', 404);
	},
});

console.log(`Pages served on http://localhost:${PORT}`);

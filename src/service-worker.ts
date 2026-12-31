// Its type is the one of all workers, which knows nothing of the events below.
const worker = self as unknown as ServiceWorkerGlobalScope;

// Both are filled in by scripts/build-service-worker.ts.
declare const __BUILD_ID__: string;
/** The paths of the built app and of everything in `static`. */
declare const __ASSETS__: string[];

// Create a unique cache name for this deployment
const CACHE = `cache-${__BUILD_ID__}`;

const ASSETS = __ASSETS__;

worker.addEventListener('install', (event) => {
	// Create a new cache and add all files to it
	async function addFilesToCache(): Promise<void> {
		const cache = await caches.open(CACHE);
		await cache.addAll(ASSETS);
	}

	event.waitUntil(addFilesToCache());
});

worker.addEventListener('activate', (event) => {
	// Remove previous cached data from disk
	async function deleteOldCaches(): Promise<void> {
		for (const key of await caches.keys()) {
			if (key !== CACHE) await caches.delete(key);
		}
	}

	event.waitUntil(deleteOldCaches());
});

function matchCopy(
	cache: Cache,
	request: Request,
): Promise<Response | undefined> {
	// The legal pages differ by the language of the browser. Any will do, as the app shows the right one.
	return cache.match(request, { ignoreVary: true });
}

worker.addEventListener('fetch', (event) => {
	// ignore POST requests etc
	if (event.request.method !== 'GET') return;

	async function respond(): Promise<Response> {
		const url = new URL(event.request.url);
		const cache = await caches.open(CACHE);

		// These can always be served from the cache
		if (ASSETS.includes(url.pathname)) {
			const response = await cache.match(url.pathname);

			if (response) {
				return response;
			}
		}

		// for everything else, try the network first, but
		// fall back to the cache if we're offline
		try {
			const response = await fetch(event.request);

			// if we're offline, fetch can return a value that is not a Response
			// instead of throwing - and we can't pass this non-Response to respondWith
			if (!(response instanceof Response)) {
				throw new Error('invalid response from fetch');
			}

			if (response.status === 200) {
				void cache.put(event.request, response.clone());
			}

			// While the server restarts, a proxy in front of it answers with an error page. Nothing on it would load the
			// app again, so rather open the copy, which keeps trying.
			if (event.request.mode === 'navigate' && response.status >= 500) {
				return (await matchCopy(cache, event.request)) ?? response;
			}

			return response;
		} catch (err) {
			const response = await matchCopy(cache, event.request);

			if (response) {
				return response;
			}

			// if there's no cache, then just error out
			// as there is nothing we can do to respond to this request
			throw err;
		}
	}

	event.respondWith(respond());
});

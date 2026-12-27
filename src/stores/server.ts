import { writable } from 'svelte/store';

const ENDPOINT = '/api/status';
const TIMEOUT = 5000;

/** Whether the server has answered this page. One that is gone later does not take anything away. */
export const server = writable<'unknown' | 'unreachable' | 'reached'>(
	'unknown',
);

/** Asks the server for an answer. */
export async function reachServer(): Promise<boolean> {
	const isReachable = await isServerAnswering();
	server.update((state) =>
		isReachable ? 'reached' : state === 'reached' ? state : 'unreachable',
	);

	return isReachable;
}

async function isServerAnswering(): Promise<boolean> {
	try {
		return (
			(await fetch(ENDPOINT, { signal: AbortSignal.timeout(TIMEOUT) }))
				.status === 204
		);
	} catch {
		return false;
	}
}

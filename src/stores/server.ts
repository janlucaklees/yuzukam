import { createSignal } from 'solid-js';

const ENDPOINT = '/api/status';
const TIMEOUT = 5000;

const [server, setServer] = createSignal<'unknown' | 'unreachable' | 'reached'>(
	'unknown',
);
/** Whether the server has answered this page. One that is gone later does not take anything away. */
export { server };

/** Asks the server for an answer. */
export async function reachServer(): Promise<boolean> {
	const isReachable = await isServerAnswering();
	setServer((state) =>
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

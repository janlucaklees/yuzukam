import { writable } from 'svelte/store';

import type { AccessDenial } from '$types/Access';

type AccessState = 'unknown' | 'unreachable' | 'granted' | 'pin-required' | 'pin-not-set';

type SignInResult = AccessDenial | 'granted' | 'unreachable';

const ENDPOINT = '/api/access';
const TIMEOUT = 5000;

/** Whether the server lets this device in. The proof is a cookie that no script can read. */
export const access = writable<AccessState>('unknown');

async function ask(init?: RequestInit): Promise<SignInResult> {
	try {
		const response = await fetch(ENDPOINT, { ...init, signal: AbortSignal.timeout(TIMEOUT) });
		if (response.status === 204) {
			return 'granted';
		}

		if (response.status === 401 || response.status === 429) {
			return (await response.json()) as AccessDenial;
		}
	} catch {
		// No answer, or one that is not from Yuzukam's server.
	}

	return 'unreachable';
}

function toState(answer: AccessDenial | 'granted'): AccessState {
	if (answer === 'granted') {
		return 'granted';
	}

	return answer.reason === 'pin-not-set' ? 'pin-not-set' : 'pin-required';
}

/** Asks the server again. A server that does not answer does not take the access away. */
export async function checkAccess(): Promise<AccessState> {
	const answer = await ask();

	if (answer === 'unreachable') {
		access.update((state) => (state === 'unknown' ? 'unreachable' : state));
		return 'unreachable';
	}

	const state = toState(answer);
	access.set(state);
	return state;
}

/** Sends the PIN to the server. */
export async function signIn(pin: string): Promise<SignInResult> {
	const answer = await ask({ method: 'POST', body: pin });

	if (answer === 'granted') {
		access.set('granted');
	} else if (answer !== 'unreachable' && answer.reason === 'pin-not-set') {
		access.set('pin-not-set');
	}

	return answer;
}

import { createHash, scryptSync, timingSafeEqual } from 'node:crypto';

import { MIN_PIN_LENGTH, type AccessDenial, type AccessDenialReason } from '../src/types/Access';

import AttemptLimiter from './AttemptLimiter';

const COOKIE_NAME = 'yuzukam-access';
// The longest that browsers keep a cookie. It is renewed with every connection.
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60;

/** Takes the same time wherever the two differ, so the time gives nothing away. */
function isSame(a: string, b: string): boolean {
	const [hashA, hashB] = [a, b].map((text) => createHash('sha256').update(text).digest());
	return timingSafeEqual(hashA, hashB);
}

/** The same letter can be typed as different characters, depending on the device. */
function normalize(pin: string): string {
	return pin.normalize('NFC');
}

/** Decides which devices may talk to the server. */
export default class AccessControl {
	private readonly pin: string | undefined;
	private readonly token: string | undefined;
	private readonly limiter = new AttemptLimiter();

	constructor(pin = '') {
		const normalizedPin = normalize(pin);
		if ([...normalizedPin].length < MIN_PIN_LENGTH) {
			return;
		}

		this.pin = normalizedPin;
		// Made from the PIN, so that devices stay signed in when the server restarts, and have to sign
		// in again when the PIN changes. Slow to compute, so that a stolen cookie is of little use for
		// guessing the PIN.
		this.token = scryptSync(normalizedPin, COOKIE_NAME, 32, {
			N: 2 ** 15,
			r: 8,
			p: 1,
			maxmem: 64 * 1024 * 1024
		}).toString('base64url');
	}

	public isPinSet(): boolean {
		return this.pin !== undefined;
	}

	/** Returns why the device that sent the request may not come in, or null when it may. */
	public check(request: Request): AccessDenial | null {
		if (this.token === undefined) {
			return this.deny('pin-not-set');
		}

		const cookies = new Bun.CookieMap(request.headers.get('cookie') ?? '');
		return isSame(cookies.get(COOKIE_NAME) ?? '', this.token) ? null : this.deny('pin-required');
	}

	/** Returns why the PIN is refused, or null when it is the right one. */
	public checkPin(pin: string): AccessDenial | null {
		if (this.pin === undefined) {
			return this.deny('pin-not-set');
		}

		// Not even the right PIN is let through, or guessing could simply go on.
		if (this.limiter.secondsUntilNext() > 0) {
			return this.deny('too-many-attempts');
		}

		if (!isSame(normalize(pin), this.pin)) {
			this.limiter.countFailure();
			return this.deny('wrong-pin');
		}

		return null;
	}

	/** The header that lets the device in from now on. Only for one that has been checked. */
	public createCookieHeader(request: Request): Record<string, string> {
		// Behind a proxy that handles HTTPS, only the address of the page tells about it.
		const isSecure = request.headers.get('origin')?.startsWith('https://') ?? false;

		return {
			'Set-Cookie': new Bun.Cookie(COOKIE_NAME, this.token!, {
				path: '/',
				maxAge: COOKIE_MAX_AGE,
				httpOnly: true,
				sameSite: 'strict',
				secure: isSecure
			}).toString()
		};
	}

	private deny(reason: AccessDenialReason): AccessDenial {
		return { reason, waitSeconds: this.limiter.secondsUntilNext() };
	}
}

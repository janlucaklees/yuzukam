import type { Cookie } from '@playwright/test';

export const PIN = process.env.YUZUKAM_PIN!;
/** The one of the server app-other-pin. */
export const OTHER_PIN = process.env.OTHER_PIN!;
export const COOKIE_NAME = 'yuzukam-access';

type Answer = {
	status: number;
	/** Why the device may not come in. */
	reason?: string;
	waitSeconds?: number;
	/** The cookie as the server sets it, with all its attributes. */
	setCookie?: string;
	/** The cookie as the browser sends it back. */
	cookie: string;
};

/** Sends a PIN to a server. */
export async function sendPin(
	host: string,
	pin: string,
	headers: Record<string, string> = {}
): Promise<Answer> {
	const response = await fetch(`http://${host}/api/access`, { method: 'POST', body: pin, headers });
	const body = await response.text();
	const [setCookie] = response.headers.getSetCookie();

	return {
		status: response.status,
		...(body.startsWith('{') && JSON.parse(body)),
		setCookie,
		cookie: setCookie?.split(';')[0] ?? ''
	};
}

/** Asks a server whether a device with this cookie may come in. Settles with the status. */
export async function askAccess(host: string, cookie: string): Promise<number> {
	return (await fetch(`http://${host}/api/access`, { headers: { Cookie: cookie } })).status;
}

/** What a device that knows the PIN has. Signing in is only shown where it is what a test is about. */
export const ACCESS_COOKIE = (await sendPin('localhost:3000', PIN)).cookie;

/** The same for a browser. */
export const browserCookie: Cookie = {
	name: COOKIE_NAME,
	value: ACCESS_COOKIE.slice(COOKIE_NAME.length + 1),
	domain: 'localhost',
	path: '/',
	expires: -1,
	httpOnly: true,
	secure: false,
	sameSite: 'Strict'
};

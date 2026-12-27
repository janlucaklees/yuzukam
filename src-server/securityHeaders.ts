import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * SvelteKit starts the app with a script inside the page. A browser only runs it if the rules name
 * its hash, which changes with every build.
 */
function hashInlineScripts(directory: string): string[] {
	// The development server serves the pages itself.
	if (!existsSync(directory)) {
		return [];
	}

	return readdirSync(directory)
		.filter((file) => file.endsWith('.html'))
		.flatMap((file) => [
			...readFileSync(join(directory, file), 'utf8').matchAll(
				/<script>(.*?)<\/script>/gs,
			),
		])
		.map(
			([, script]) =>
				`'sha256-${new Bun.CryptoHasher('sha256').update(script).digest('base64')}'`,
		);
}

/** The rules a browser has to follow with everything this server sends. */
export default function createSecurityHeaders(
	publicDirectory: string,
): Record<string, string> {
	const policy = [
		"default-src 'self'",
		["script-src 'self'", ...hashInlineScripts(publicDirectory)].join(' '),
		// Svelte's transitions and some of the icons set styles on single elements.
		"style-src 'self' 'unsafe-inline'",
		"object-src 'none'",
		"base-uri 'none'",
		"form-action 'none'",
		"frame-ancestors 'none'",
	];

	return {
		'Content-Security-Policy': policy.join('; '),
		'Permissions-Policy': 'camera=(self), microphone=(self)',
		'X-Content-Type-Options': 'nosniff',
		'Referrer-Policy': 'no-referrer',
	};
}

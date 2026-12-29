import ClientAddresses from './ClientAddresses';

const NAMES = ['TRUSTED_PROXIES', 'MAX_CONNECTIONS'] as const;

type Settings = {
	clientAddresses: ClientAddresses;
	/** Of all clients together. */
	maxConnections: number;
};

function toMaxConnections(value: string): number {
	const count = Number(value);
	if (!Number.isInteger(count) || count < 1) {
		throw new Error(`MAX_CONNECTIONS: "${value}" is no number of connections.`);
	}

	return count;
}

/** Nothing is assumed for a missing setting: it fails, and names all that are missing. */
export default function readSettings(
	environment: Record<string, string | undefined>,
): Settings {
	const values = Object.fromEntries(
		NAMES.map((name) => [name, environment[name]?.trim() ?? '']),
	) as Record<(typeof NAMES)[number], string>;

	const missing = NAMES.filter((name) => values[name] === '');
	if (missing.length > 0) {
		throw new Error(`Missing settings: ${missing.join(', ')}. See README.md.`);
	}

	return {
		clientAddresses: new ClientAddresses(values.TRUSTED_PROXIES),
		maxConnections: toMaxConnections(values.MAX_CONNECTIONS),
	};
}

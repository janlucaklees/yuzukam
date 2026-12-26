import { parseRanges, type Range } from './address';

type Settings = {
	port: number;
	/** Whose word about the address of a device is taken, see findCountedName. */
	trustedProxies: Range[];
	/** Connections the server holds at once, in all. */
	maxConnections: number;
	/** Connections it holds at once for one address. */
	maxConnectionsPerAddress: number;
	/** Connections one address may open at once; that many again come back within 100 seconds. */
	maxNewConnectionsPerAddress: number;
	/** Bytes one address may have passed on at once; that many again come back within 256 seconds. */
	maxTrafficPerAddress: number;
};

type Environment = Record<string, string | undefined>;

function readCount(
	environment: Environment,
	name: string,
	fallback: number,
	highest = 999_999_999,
): number {
	const text = environment[name];
	if (text === undefined || text === '') {
		return fallback;
	}

	if (!/^[1-9]\d{0,8}$/.test(text) || Number(text) > highest) {
		throw new Error(`${name} has to be a whole number from 1 to ${highest}.`);
	}

	return Number(text);
}

/**
 * Reads the settings, all of which are optional. A setting that is there but wrong ends the start: the
 * server must not run with other limits than its operator believes. The numbers are explained in
 * docs/superpowers/specs/2026-12-26-server-limits-design.md.
 */
export default function readSettings(environment: Environment): Settings {
	return {
		port: readCount(environment, 'PORT', 3000, 65_535),
		trustedProxies: parseRanges(environment.TRUSTED_PROXIES ?? ''),
		maxConnections: readCount(environment, 'MAX_CONNECTIONS', 400),
		maxConnectionsPerAddress: readCount(
			environment,
			'MAX_CONNECTIONS_PER_ADDRESS',
			50,
		),
		maxNewConnectionsPerAddress: readCount(
			environment,
			'MAX_NEW_CONNECTIONS_PER_ADDRESS',
			200,
		),
		maxTrafficPerAddress: readCount(
			environment,
			'MAX_TRAFFIC_PER_ADDRESS',
			8 * 1024 * 1024,
		),
	};
}

export { type Settings };

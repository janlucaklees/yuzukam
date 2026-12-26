// Yuzukam's video never leaves the home network. The devices tell each other only addresses of it, and once
// they are connected, they check which way the connection really takes. Why both are needed:
// docs/research/local-routes.md.

const HOME_ADDRESSES = [
	// Private networks, and what devices give themselves without a router.
	/^10\.\d+\.\d+\.\d+$/,
	/^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/,
	/^192\.168\.\d+\.\d+$/,
	/^169\.254\.\d+\.\d+$/,
	/^f[cd][0-9a-f]{2}:[0-9a-f:]+$/i,
	/^fe[89ab][0-9a-f]:[0-9a-f:]+$/i,
	// The device itself.
	/^127\.\d+\.\d+\.\d+$/,
	/^::1$/,
	// A name that a browser gives out instead of its address. Only devices in the same network can look it up.
	/^[0-9a-z-]+\.local$/i,
];

/**
 * candidate:<id> <part> <protocol> <priority> <address> <port> typ host, and what else browsers write there.
 * The whole text has to fit, so that no browser can find a second address in it.
 */
const HOST_CANDIDATE =
	/^candidate:[\w+/]+ \d+ (?:udp|tcp) \d+ ([\w.:-]+) \d+ typ host(?: (?:tcptype|generation|ufrag|network-id|network-cost) [\w+/]+)*$/i;

function isHomeAddress(address: string): boolean {
	return HOME_ADDRESSES.some((pattern) => pattern.test(address));
}

/** Whether a candidate, one way to reach a device, stays within the home network. */
export function isHomeCandidate(candidate: string): boolean {
	// Says that there are no more.
	if (candidate === '') {
		return true;
	}

	const address = HOST_CANDIDATE.exec(candidate)?.[1];

	return address !== undefined && isHomeAddress(address);
}

/**
 * Takes every address out of a description. The app sends them one by one, so none belongs there. Browsers
 * differ in what they take for the end of a line, so any of them counts, and the lines are put together anew.
 */
export function removeAddresses(sdp: string): string {
	return sdp
		.split(/[\r\n\0\u2028\u2029]+/)
		.filter((line) => /^[a-z]=\S/.test(line) && !/candidate/i.test(line))
		.map((line) => (line.startsWith('c=') ? 'c=IN IP4 0.0.0.0' : line))
		.map((line) => `${line}\r\n`)
		.join('');
}

type Stats = Record<string, unknown> & { id: string; type: string };

/**
 * Whether these statistics of a connection prove that it stays in the home network: this device sends to a
 * home address it was told, and the other one sees it under its own address, so nothing in between translates
 * it. An address that the browser found by itself or hides proves nothing.
 */
export function isHomeRoute(report: RTCStatsReport): boolean {
	const stats = new Map<string, Stats>();
	report.forEach((entry: Stats) => stats.set(entry.id, entry));
	const entries = [...stats.values()];

	// Firefox marks the pair in use, the others name it in the transport.
	const pairs = entries.filter(
		({ id, type, selected }) =>
			type === 'candidate-pair' &&
			(selected === true ||
				entries.some(
					(entry) =>
						entry.type === 'transport' && entry.selectedCandidatePairId === id,
				)),
	);

	return (
		pairs.length > 0 &&
		pairs.every(({ localCandidateId, remoteCandidateId }) => {
			const local = stats.get(String(localCandidateId));
			const remote = stats.get(String(remoteCandidateId));

			return (
				local?.candidateType === 'host' &&
				remote?.candidateType === 'host' &&
				// Browsers leave out the address behind a `.local` name.
				(!remote.address || isHomeAddress(String(remote.address)))
			);
		})
	);
}

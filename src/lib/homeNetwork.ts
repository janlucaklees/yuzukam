// Yuzukam's video never leaves the home network. Two devices can only connect over addresses they know of
// each other, so none that leads out of it is ever handed out or accepted. And since a browser can still
// find a way that nobody told it, picture and sound wait until the way it has taken is known to be a told one.

// A number up to 255, written the only way that every browser reads as that number.
const BYTE = String.raw`(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)`;

const HOME_ADDRESSES = [
	// Private networks, and what devices give themselves without a router.
	new RegExp(String.raw`^10(\.${BYTE}){3}$`),
	new RegExp(String.raw`^172\.(1[6-9]|2\d|3[01])(\.${BYTE}){2}$`),
	new RegExp(String.raw`^192\.168(\.${BYTE}){2}$`),
	new RegExp(String.raw`^169\.254(\.${BYTE}){2}$`),
	/^f[cd][0-9a-f]{2}:[0-9a-f:]+$/i,
	/^fe[89ab][0-9a-f]:[0-9a-f:]+$/i,
	// The device itself.
	new RegExp(String.raw`^127(\.${BYTE}){3}$`),
	/^::1$/,
	// A name that a browser gives out instead of its address. Only devices in the same network can look it up.
	/^[0-9a-z-]+\.local$/i,
];

// candidate:<id> <part> <protocol> <priority> <address> <port> typ host, and what browsers add to that.
// Written exactly like this and no other way: browsers differ in what else they take for a candidate, and
// one that a browser reads differently than this filter would get past it.
const HOME_CANDIDATE =
	/^candidate:[0-9a-zA-Z+/]+ \d+ (?:udp|tcp|UDP|TCP) \d+ (\S+) \d+ typ host(?: (?:generation|ufrag|network-id|network-cost|tcptype) [0-9a-zA-Z+/]+)*$/;

function isHomeAddress(address: string): boolean {
	return HOME_ADDRESSES.some((pattern) => pattern.test(address));
}

/** Whether a candidate, one way to reach a device, stays within the home network. */
export function isHomeCandidate(candidate: string): boolean {
	// Says that there are no more.
	if (candidate === '') {
		return true;
	}

	const address = HOME_CANDIDATE.exec(candidate)?.[1];

	return address !== undefined && isHomeAddress(address);
}

/** Takes every candidate out of a description that leads out of the home network. */
export function keepHomeCandidates(sdp: string): string {
	return (
		sdp
			// Browsers begin a new line at more than the one line ending that a description should have. Split
			// at all of them and joined again the right way, the browser reads the same lines as this filter.
			.split(/[\r\n]+/)
			.filter(
				(line) =>
					!/candidate/i.test(line) ||
					line === 'a=end-of-candidates' ||
					(line.startsWith('a=') && isHomeCandidate(line.slice(2))),
			)
			.join('\r\n')
	);
}

type Candidate = { candidateType?: string; address?: string | null };

/**
 * Whether the device at the other end of a route is one whose address went through the filter above.
 * A browser tells the address of the other end only if the app itself gave it that address. One it found
 * by itself is of the type "prflx" and has no address; it turns into the told one if that arrives later.
 */
function isToldHome({ candidateType, address }: Candidate = {}): boolean {
	// Some browsers keep back even a told address, so that the type has to do.
	if (!address) {
		return candidateType === 'host';
	}

	return (
		(candidateType === 'host' || candidateType === 'prflx') &&
		isHomeAddress(address)
	);
}

/**
 * Whether a connection provably runs within the home network, by what the browser reports about the routes
 * it has chosen: straight from this device, without a helper server in between, to a told address.
 */
export function isHomeRoute(stats: RTCStatsReport): boolean {
	const entries = new Map<string, Record<string, unknown>>();
	stats.forEach((entry: Record<string, unknown> & { id: string }) =>
		entries.set(entry.id, entry),
	);

	// The route of each part of the connection, and what Firefox marked as one before it named it there.
	const all = [...entries.values()];
	const transports = all.filter(({ type }) => type === 'transport');
	const routes = all.filter(
		({ type, id, selected }) =>
			type === 'candidate-pair' &&
			(selected === true ||
				transports.some(
					(transport) => transport.selectedCandidatePairId === id,
				)),
	);

	return (
		routes.length > 0 &&
		// A part without a route yet could take any.
		transports.every(({ id }) =>
			routes.some(({ transportId }) => transportId === id),
		) &&
		routes.every(({ localCandidateId, remoteCandidateId }) => {
			const local: Candidate = entries.get(String(localCandidateId)) ?? {};

			return (
				local.candidateType === 'host' &&
				isToldHome(entries.get(String(remoteCandidateId)))
			);
		})
	);
}

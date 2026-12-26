// Yuzukam's video never leaves the home network. Two devices can only connect over addresses they know of
// each other, so none that leads out of it is ever handed out or accepted.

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

/** Whether a candidate, one way to reach a device, stays within the home network. */
export function isHomeCandidate(candidate: string): boolean {
	// Says that there are no more.
	if (candidate === '') {
		return true;
	}

	// candidate:<id> <part> <protocol> <priority> <address> <port> typ <type> ...
	const [, , , , address = '', , , type] = candidate.split(' ');

	return (
		type === 'host' && HOME_ADDRESSES.some((pattern) => pattern.test(address))
	);
}

/** Takes every candidate out of a description that leads out of the home network. */
export function keepHomeCandidates(sdp: string): string {
	return sdp
		.split('\r\n')
		.filter(
			(line) =>
				!line.startsWith('a=candidate:') || isHomeCandidate(line.slice(2)),
		)
		.join('\r\n');
}

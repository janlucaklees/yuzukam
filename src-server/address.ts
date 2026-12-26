/** An internet address as its bytes: 4 of them for IPv4, 16 for IPv6. */
type Address = number[];

/** A range of addresses: all that start with the same bits. */
type Range = { start: Address; bits: number };

/** IPv6 hands out at least this much to a single household, so its addresses are counted as one. */
const HOUSEHOLD_BITS = 64;

const IPV4_IN_IPV6 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xff];

function parseIpv4(text: string): Address | null {
	const parts = text.split('.');
	if (parts.length !== 4 || !parts.every((part) => /^\d{1,3}$/.test(part))) {
		return null;
	}

	const bytes = parts.map(Number);

	return bytes.every((byte) => byte <= 255) ? bytes : null;
}

/** The 16-bit groups of one side of a `::`, as bytes. */
function parseGroups(text: string): Address | null {
	if (text === '') {
		return [];
	}

	const bytes: Address = [];
	const groups = text.split(':');
	for (const [index, group] of groups.entries()) {
		// The last four bytes may be written like an IPv4 address.
		if (index === groups.length - 1 && group.includes('.')) {
			const tail = parseIpv4(group);
			if (tail === null) {
				return null;
			}
			bytes.push(...tail);
		} else if (/^[0-9a-f]{1,4}$/i.test(group)) {
			const value = parseInt(group, 16);
			bytes.push(value >> 8, value & 0xff);
		} else {
			return null;
		}
	}

	return bytes;
}

function parseIpv6(text: string): Address | null {
	const sides = text.split('::');
	if (sides.length > 2) {
		return null;
	}

	const head = parseGroups(sides[0]);
	const tail = sides.length === 2 ? parseGroups(sides[1]) : [];
	if (head === null || tail === null) {
		return null;
	}

	const missing = 16 - head.length - tail.length;
	if (sides.length === 2 ? missing < 2 : missing !== 0) {
		return null;
	}

	return [...head, ...new Array<number>(missing).fill(0), ...tail];
}

/**
 * Reads an address. An IPv4 address that is written as an IPv6 one (`::ffff:192.0.2.1`) becomes the IPv4
 * address it stands for, so that the same device is not two. Returns null for anything else.
 */
function parseAddress(text: string): Address | null {
	const address = text.includes(':') ? parseIpv6(text) : parseIpv4(text);
	if (
		address?.length === 16 &&
		IPV4_IN_IPV6.every((byte, index) => address[index] === byte)
	) {
		return address.slice(IPV4_IN_IPV6.length);
	}

	return address;
}

function isWithin(address: Address, { start, bits }: Range): boolean {
	if (address.length !== start.length) {
		return false;
	}

	for (let bit = 0; bit < bits; bit += 8) {
		const mask = bit + 8 <= bits ? 0xff : 0xff & (0xff << (8 - (bits - bit)));
		if ((address[bit >> 3] & mask) !== (start[bit >> 3] & mask)) {
			return false;
		}
	}

	return true;
}

/**
 * Reads a list of addresses and ranges (`192.0.2.7, 10.0.0.0/8, fd00::/8`), separated by commas or
 * spaces. Throws for an entry that is neither: a setting that is wrong must not pass for one that is empty.
 */
function parseRanges(text: string): Range[] {
	return text
		.split(/[\s,]+/)
		.filter((entry) => entry !== '')
		.map((entry) => {
			const [addressText, bitsText, ...rest] = entry.split('/');
			const start = parseAddress(addressText);
			const bits =
				bitsText === undefined ? (start?.length ?? 0) * 8 : Number(bitsText);

			if (
				start === null ||
				rest.length > 0 ||
				(bitsText !== undefined && !/^\d{1,3}$/.test(bitsText)) ||
				bits > start.length * 8
			) {
				throw new Error(`Not an address or a range of addresses: ${entry}`);
			}

			return { start, bits };
		});
}

/** Addresses that exist only within a network of one's own, never on the internet. */
const OWN_NETWORKS = parseRanges(
	'10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 127.0.0.0/8, 169.254.0.0/16, ::1, fc00::/7, fe80::/10',
);

/** Whether the text is an address within one of the ranges. */
function isAddressWithin(text: string | undefined, ranges: Range[]): boolean {
	const address = text === undefined ? null : parseAddress(text);

	return address !== null && ranges.some((range) => isWithin(address, range));
}

/** The name under which an address is counted: itself for IPv4, its first 64 bits for IPv6. */
function toCountedName(address: Address): string {
	return address.length === 4
		? address.join('.')
		: address
				.slice(0, HOUSEHOLD_BITS / 8)
				.map((byte) => byte.toString(16).padStart(2, '0'))
				.join('');
}

/** An entry of `X-Forwarded-For` as some proxies write it: `192.0.2.7:1234`, `[2001:db8::1]:443`. */
function withoutPort(entry: string): string {
	const bracketed = /^\[([^\]]*)\](?::\d+)?$/.exec(entry);
	if (bracketed !== null) {
		return bracketed[1];
	}

	return /^[\d.]+:\d+$/.test(entry)
		? entry.slice(0, entry.indexOf(':'))
		: entry;
}

/**
 * Finds out whom to count a request for.
 *
 * That is the other end of the connection, which nobody can make up. Only when that is one of the
 * trusted proxies, it is what the proxy says in `X-Forwarded-For`: the last entry of that list which is
 * not a trusted proxy itself. Everything before that entry is what the sender claims, and anybody can
 * claim anything. An entry that cannot be read as an address ends the search: the request then counts for
 * whoever passed it on last, in the worst case the proxy itself.
 *
 * Returns null when there is no address to go by.
 */
function findCountedName(
	peer: string | undefined,
	forwardedFor: string | null,
	trustedProxies: Range[],
): string | null {
	const peerAddress = peer === undefined ? null : parseAddress(peer);
	if (peerAddress === null) {
		return null;
	}

	const isTrusted = (address: Address): boolean =>
		trustedProxies.some((range) => isWithin(address, range));

	let counted = peerAddress;
	const claimed = (forwardedFor ?? '').split(',').reverse();
	for (const entry of claimed) {
		if (!isTrusted(counted)) {
			break;
		}

		const address = parseAddress(withoutPort(entry.trim()));
		if (address === null) {
			break;
		}

		counted = address;
	}

	return toCountedName(counted);
}

export {
	findCountedName,
	isAddressWithin,
	OWN_NETWORKS,
	parseAddress,
	parseRanges,
	type Range,
};

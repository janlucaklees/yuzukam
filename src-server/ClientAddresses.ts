import { BlockList, isIP } from 'node:net';

function toFamily(address: string): 'ipv4' | 'ipv6' {
	return isIP(address) === 6 ? 'ipv6' : 'ipv4';
}

/** An IPv4 address can be written as an IPv6 one: `::ffff:192.0.2.1`. */
function unwrap(address: string): string {
	return address.replace(/^::ffff:(?=\d+\.)/i, '');
}

/** One household has a whole /64 of IPv6 addresses, so all of them count as one. */
function toHousehold(address: string): string {
	if (isIP(address) !== 6) {
		return address;
	}

	const [start, end] = address.split('%')[0].split('::');
	const groups = start === '' ? [] : start.split(':');
	if (end !== undefined) {
		const last = end === '' ? [] : end.split(':');
		groups.push(
			...Array<string>(Math.max(0, 8 - groups.length - last.length)).fill('0'),
			...last,
		);
	}

	return groups
		.slice(0, 4)
		.map((group) => parseInt(group, 16).toString(16))
		.join(':');
}

/** Finds out from which internet address a request comes. */
export default class ClientAddresses {
	private readonly trustedProxies = new BlockList();
	private hasWarned = false;

	/**
	 * @param trustedProxies Addresses and networks (`10.89.0.0/24`), separated by commas, or `none`. Only a proxy among
	 * them is believed when it says for whom it asks: anybody can write that header.
	 */
	constructor(trustedProxies: string) {
		// Said in words, as an empty value can also be a forgotten one.
		if (trustedProxies === 'none') {
			return;
		}

		for (const entry of trustedProxies.split(',').map((part) => part.trim())) {
			const [address, prefix] = entry.split('/');
			const bits = isIP(address) === 6 ? 128 : 32;
			const length = prefix === undefined ? bits : Number(prefix);
			if (
				isIP(address) === 0 ||
				prefix === '' ||
				!Number.isInteger(length) ||
				length < 0 ||
				length > bits
			) {
				throw new Error(`TRUSTED_PROXIES: "${entry}" is no address.`);
			}

			this.trustedProxies.addSubnet(address, length, toFamily(address));
		}
	}

	private isTrusted(address: string): boolean {
		return this.trustedProxies.check(address, toFamily(address));
	}

	/** Returns the same text for all addresses of a household. */
	public find(request: Request, sender: string): string {
		// Each proxy adds the address it was asked from at the end. The first one from the end that is no
		// proxy of ours is the client; what stands before it can be made up.
		const hops = (request.headers.get('x-forwarded-for') ?? '')
			.split(',')
			.map((hop) => unwrap(hop.trim()));

		let address = unwrap(sender);
		while (this.isTrusted(address)) {
			const hop = hops.pop();
			if (hop === undefined || isIP(hop) === 0) {
				break;
			}
			address = hop;
		}

		this.warnAbout(request, sender);

		return toHousehold(address);
	}

	/** Behind a proxy that is not trusted, all clients together would count as one. */
	private warnAbout(request: Request, sender: string): void {
		if (
			!this.hasWarned &&
			request.headers.has('x-forwarded-for') &&
			!this.isTrusted(unwrap(sender))
		) {
			this.hasWarned = true;
			console.warn(
				'Ignored an X-Forwarded-For header. Behind a proxy, name it in TRUSTED_PROXIES.',
			);
		}
	}
}

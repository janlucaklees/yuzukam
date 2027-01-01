import { BlockList, isIP } from 'node:net';

import type { NetworkComparison } from '../src/types/transport';

/** Addresses that don't stand for a household on the internet. */
const LOCAL = new BlockList();
LOCAL.addSubnet('10.0.0.0', 8);
LOCAL.addSubnet('100.64.0.0', 10);
LOCAL.addSubnet('127.0.0.0', 8);
LOCAL.addSubnet('169.254.0.0', 16);
LOCAL.addSubnet('172.16.0.0', 12);
LOCAL.addSubnet('192.168.0.0', 16);

function isIPv4(household: string): boolean {
	return isIP(household) === 4;
}

/** The first 48 bits. A household gets that much at most, and mostly less. */
function toLargestHousehold(household: string): string {
	return household.split(':').slice(0, 3).join(':');
}

/**
 * Whether two devices seem to be in the same network, going by where their connections come from, see
 * ClientAddresses. This is a guess, good enough to word an advice: a VPN, or a provider that puts many households
 * behind one address, leads it astray.
 */
export default function compareNetworks(
	household: string,
	other: string,
): NetworkComparison {
	if (household === '' || other === '') {
		return 'unknown';
	}

	if (household === other) {
		return 'same';
	}

	// One device took IPv4 and the other IPv6. Both may well be at home.
	if (isIPv4(household) !== isIPv4(other)) {
		return 'unknown';
	}

	if (isIPv4(household)) {
		// The server is in a local network itself, and sees each device instead of the household.
		return LOCAL.check(household) && LOCAL.check(other)
			? 'unknown'
			: 'different';
	}

	// A household can have several networks, such as one for guests.
	return toLargestHousehold(household) === toLargestHousehold(other)
		? 'unknown'
		: 'different';
}

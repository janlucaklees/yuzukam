/** Why the server lets a device not (or not yet) in. */
type AccessDenialReason = 'pin-required' | 'wrong-pin' | 'too-many-attempts';

type AccessDenial = {
	reason: AccessDenialReason;
	/** How long the server refuses to look at another PIN. */
	waitSeconds: number;
};

export type { AccessDenial, AccessDenialReason };

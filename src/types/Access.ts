/** Why the server lets a device not (or not yet) in. */
type AccessDenialReason = 'pin-required' | 'pin-not-set' | 'wrong-pin' | 'too-many-attempts';

type AccessDenial = {
	reason: AccessDenialReason;
	/** How long the server refuses to look at another PIN. */
	waitSeconds: number;
};

const MIN_PIN_LENGTH = 6;

export { MIN_PIN_LENGTH, type AccessDenial, type AccessDenialReason };

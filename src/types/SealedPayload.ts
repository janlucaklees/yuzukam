/** The content of a message between two devices, readable only with the key of their family. */
type SealedPayload = {
	/** Both in Base64. */
	iv: string;
	data: string;
};

export { type SealedPayload };

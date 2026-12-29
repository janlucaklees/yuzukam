/** `refused`: nobody could prove that the connection stays in the home network, so it was ended. */
type ConnectionState = RTCPeerConnectionState | 'refused';

export { type ConnectionState };

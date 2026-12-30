import { createPassingDevice } from '$lib/family/device';
import RoomSecrets from '$lib/family/RoomSecrets';
import Handover, { commitTo } from '$lib/family/Handover';
import { createPairingCode } from '$lib/family/pairingCode';
import SignalingSocket from '$lib/SignalingSocket';

// In milliseconds.
/** How long a code can be used, and so how long someone has to compare the signs. */
export const CODE_LIFETIME = 10 * 60 * 1000;
/** How long a new device waits until the other one answers at all. */
const PATIENCE = 15_000;
/** How long the other one waits for the new device to confirm that it has the secret. */
const CONFIRMATION_PATIENCE = 10_000;

/** How it went for the new device. */
type JoinResult =
	| { outcome: 'accepted'; secret: Uint8Array<ArrayBuffer> }
	| { outcome: 'declined' }
	| { outcome: 'no-answer' };

/**
 * How it went for the device that lets the new one in. `unconfirmed`: the secret was sent, but whether it arrived
 * is not known.
 */
type AdmissionResult = 'accepted' | 'declined' | 'unconfirmed';

/** The new device, as the one that shows the code knows it. */
type Guest = {
	id: string;
	commitment: string;
	handover: Handover;
	/** Known once it has shown its key, which happens after it has seen the other one. */
	publicKey?: string;
};

// The two meet in a room of their own, under ids that are used for nothing else.
async function openPairingRoom(code: string): Promise<SignalingSocket> {
	return new SignalingSocket(
		await createPassingDevice(),
		await RoomSecrets.fromPairingCode(code),
	);
}

/**
 * Waits for one new device and hands it the family's secret, once someone has compared the signs. After the
 * first device that asks its code is worth nothing.
 */
export class Invitation {
	public readonly code = createPairingCode();

	private socket?: SignalingSocket;
	private isClosed = false;
	private guest?: Guest;

	constructor(
		private readonly secret: Uint8Array,
		/** Someone has to decide about the device that shows this sign, see accept and decline. */
		private readonly onRequest: (sign: string) => void,
		/** The new device is gone, or not to be trusted. */
		private readonly onFailed: () => void,
	) {}

	public async open(): Promise<void> {
		const socket = await openPairingRoom(this.code);
		if (this.isClosed) {
			socket.close();
			return;
		}
		this.socket = socket;

		let isTaken = false;
		socket.onMessage(
			'join-request',
			async ({ sender, payload: { commitment } }) => {
				if (isTaken) {
					return;
				}
				isTaken = true;

				const handover = await Handover.create();
				this.guest = { id: sender, commitment, handover };
				await socket.sendMessage(sender, 'join-offer', {
					publicKey: handover.publicKey,
				});
			},
		);

		socket.onMessage('join-reveal', ({ sender, payload: { publicKey } }) => {
			if (sender === this.guest?.id && !this.guest.publicKey) {
				this.guest.publicKey = publicKey;
				this.meet(this.guest, publicKey).catch(() => this.fail());
			}
		});

		socket.onMessage('client-disconnected', ({ payload: { uuid } }) => {
			if (uuid === this.guest?.id) {
				this.fail();
			}
		});
	}

	private async meet(
		{ commitment, handover }: Guest,
		publicKey: string,
	): Promise<void> {
		if ((await commitTo(publicKey)) !== commitment) {
			throw new Error('This is not the key the device had announced.');
		}

		const sign = await handover.createSign(publicKey, {
			newDevice: publicKey,
			family: handover.publicKey,
		});
		if (!this.isClosed) {
			this.onRequest(sign);
		}
	}

	private fail(): void {
		if (!this.isClosed) {
			this.close();
			this.onFailed();
		}
	}

	/** Lets the device in that shows the sign. Settles once it is known whether it has got the secret. */
	public async accept(): Promise<AdmissionResult> {
		const { guest, socket } = this;
		if (this.isClosed || !socket || !guest?.publicKey) {
			return 'declined';
		}

		this.isClosed = true;
		const secret = await guest.handover.seal(guest.publicKey, this.secret);
		const confirmation = this.waitForConfirmation(socket, guest);
		// Without a connection the new device has given up already, so there is no point in sending it later.
		const isSent = await socket.sendMessageNow(guest.id, 'join-answer', {
			secret,
		});
		const result = isSent ? await confirmation : 'declined';
		socket.close();

		return result;
	}

	private waitForConfirmation(
		socket: SignalingSocket,
		guest: Guest,
	): Promise<AdmissionResult> {
		return new Promise((resolve) => {
			const giveUp = (): void => resolve('unconfirmed');
			setTimeout(giveUp, CONFIRMATION_PATIENCE);

			socket.onMessage('join-received', ({ sender }) => {
				if (sender === guest.id) {
					resolve('accepted');
				}
			});
			// Neither can bring a confirmation any more.
			socket.on('close', giveUp);
			socket.onMessage('client-disconnected', ({ payload: { uuid } }) => {
				if (uuid === guest.id) {
					giveUp();
				}
			});
		});
	}

	/** Ends the invitation. A device that waits for an answer is told that it stays outside. */
	public close(): void {
		const { guest, socket } = this;
		if (this.isClosed) {
			return;
		}

		this.isClosed = true;
		if (guest) {
			void socket
				?.sendMessage(guest.id, 'join-refusal', {})
				.then(() => socket.close());
		} else {
			socket?.close();
		}
	}
}

/**
 * Asks the device that shows the code for the family's secret. The sign is for the person who decides there, to see
 * that it is this device that asks.
 */
export async function acceptInvitation(
	code: string,
	onSign: (sign: string) => void,
): Promise<JoinResult> {
	const handover = await Handover.create();
	const commitment = await commitTo(handover.publicKey);
	const socket = await openPairingRoom(code);

	const result = new Promise<JoinResult>((resolve) => {
		const giveUp = (): void => resolve({ outcome: 'no-answer' });
		let timeout = setTimeout(giveUp, PATIENCE);
		let host: { id: string; publicKey: string } | undefined;
		let isAnswered = false;

		const ask = (): void => {
			if (!host) {
				void socket.sendMessage('all', 'join-request', { commitment });
			}
		};
		// The other device may be there already, or lose its connection for a moment.
		socket.onMessage('connection-confirmed', ask);
		socket.onMessage('client-connected', ask);

		socket.onMessage('join-offer', ({ sender, payload: { publicKey } }) => {
			if (host) {
				return;
			}
			host = { id: sender, publicKey };
			clearTimeout(timeout);
			timeout = setTimeout(giveUp, CODE_LIFETIME);

			handover
				.createSign(publicKey, {
					newDevice: handover.publicKey,
					family: publicKey,
				})
				.then(async (sign) => {
					onSign(sign);
					await socket.sendMessage(sender, 'join-reveal', {
						publicKey: handover.publicKey,
					});
				})
				.catch(giveUp);
		});
		socket.onMessage('join-answer', ({ sender, payload: { secret } }) => {
			if (sender === host?.id) {
				isAnswered = true;
				handover
					.open(host.publicKey, secret)
					.then(async (secret) => {
						// Someone has let this device in, so it joins even if the other one never hears of it.
						await socket.sendMessageNow(sender, 'join-received', {});
						resolve({ outcome: 'accepted', secret });
					})
					.catch(giveUp);
			}
		});
		socket.onMessage('join-refusal', ({ sender }) => {
			if (sender === host?.id) {
				resolve({ outcome: 'declined' });
			}
		});
		socket.onMessage('client-disconnected', ({ payload: { uuid } }) => {
			if (uuid === host?.id && !isAnswered) {
				giveUp();
			}
		});
	});

	try {
		return await result;
	} finally {
		socket.close();
	}
}

export { type AdmissionResult, type JoinResult };

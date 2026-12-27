import RoomSecrets from '$lib/family/RoomSecrets';
import Handover from '$lib/family/Handover';
import { createPairingCode } from '$lib/family/pairingCode';
import SignalingSocket from '$lib/SignalingSocket';

/** How long a new device waits for an answer, in milliseconds. */
const PATIENCE = 15_000;

// The two meet in a room of their own, under ids that are used for nothing else.
async function openPairingRoom(code: string): Promise<SignalingSocket> {
	return new SignalingSocket(
		crypto.randomUUID(),
		await RoomSecrets.fromPairingCode(code),
	);
}

/** Waits for one new device and hands it the family's secret. After that its code is worth nothing. */
export class Invitation {
	public readonly code = createPairingCode();

	private socket?: SignalingSocket;
	private isClosed = false;

	constructor(
		private readonly secret: Uint8Array,
		private readonly onAccepted: () => void,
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
			async ({ sender, payload: { publicKey } }) => {
				if (isTaken) {
					return;
				}
				isTaken = true;

				const handover = await Handover.create();
				await socket.sendMessage(sender, 'join-answer', {
					publicKey: handover.publicKey,
					secret: await handover.seal(publicKey, this.secret),
				});
				this.close();
				this.onAccepted();
			},
		);
	}

	public close(): void {
		this.isClosed = true;
		this.socket?.close();
	}
}

/** Asks the device that shows the code for the family's secret. Settles with null if nobody answers. */
export async function acceptInvitation(
	code: string,
): Promise<Uint8Array<ArrayBuffer> | null> {
	const handover = await Handover.create();
	const socket = await openPairingRoom(code);

	const answer = new Promise<Uint8Array<ArrayBuffer> | null>((resolve) => {
		const ask = (): void => {
			void socket.sendMessage('all', 'join-request', {
				publicKey: handover.publicKey,
			});
		};
		// The other device may be there already, or lose its connection for a moment.
		socket.onMessage('connection-confirmed', ask);
		socket.onMessage('client-connected', ask);
		socket.onMessage('join-answer', ({ payload: { publicKey, secret } }) => {
			handover.open(publicKey, secret).then(resolve, () => resolve(null));
		});

		setTimeout(() => resolve(null), PATIENCE);
	});

	try {
		return await answer;
	} finally {
		socket.close();
	}
}

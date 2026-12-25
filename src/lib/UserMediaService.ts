import { type Callback } from '$types/Callback';
import { EventSystem } from '$lib/event-system';
import destroyStream from '$lib/destroyStream';

interface EnabledState {
	audio: boolean;
	video: boolean;
}

interface UserMediaServiceEventMap extends Record<string, unknown[]> {
	'permission-state': [state: PermissionState];
	stream: [stream: MediaStream];
	'enabled-state': [state: EnabledState];
	error: [error: unknown];
}

const ENABLED_STATE_KEY = 'enabledState';

function isEnabledState(value: unknown): value is EnabledState {
	const { audio, video } = (value ?? {}) as Partial<EnabledState>;

	return typeof audio === 'boolean' && typeof video === 'boolean';
}

function loadEnabledState(): EnabledState {
	try {
		const stored: unknown = JSON.parse(sessionStorage.getItem(ENABLED_STATE_KEY) ?? 'null');
		if (isEnabledState(stored)) {
			return { audio: stored.audio, video: stored.video };
		}
	} catch (error: unknown) {
		console.error(error);
	}

	// As in an app that was just opened.
	return { audio: true, video: true };
}

function storeEnabledState(state: EnabledState): void {
	try {
		sessionStorage.setItem(ENABLED_STATE_KEY, JSON.stringify(state));
	} catch (error: unknown) {
		// It still holds until the page is reloaded.
		console.error(error);
	}
}

// Whether microphone and camera are switched on. Belongs to the device, not to a stream or to one
// service: the camera view is built anew after every loss of the network. Kept for as long as the tab
// lives, because the app also reloads by itself, and what was switched off must not be sent again then.
const enabledState = loadEnabledState();

function isGone(
	constraint: MediaStreamConstraints['audio' | 'video'],
	availableDevices: MediaDeviceInfo[]
): boolean {
	if (typeof constraint !== 'object' || typeof constraint.deviceId !== 'object') {
		return false;
	}

	const { exact } = constraint.deviceId as ConstrainDOMStringParameters;

	return exact !== undefined && !availableDevices.some(({ deviceId }) => deviceId === exact);
}

export default class UserMediaService {
	private eventSystem = new EventSystem<UserMediaServiceEventMap>();

	private constraints: MediaStreamConstraints = {
		audio: {
			echoCancellation: true,
			noiseSuppression: true,
			autoGainControl: true
		},
		video: {
			width: { ideal: 640 },
			height: { ideal: 360 },
			frameRate: { ideal: 12 }
		}
	};

	private stream: MediaStream | undefined;

	private latestRestart = 0;

	public async updateConstraints(constraints: MediaStreamConstraints): Promise<void> {
		this.constraints = Object.assign(this.constraints, constraints);

		await this.restartStream();
	}

	public getEnabledState(): EnabledState {
		return { ...enabledState };
	}

	public setEnabledState(state: Partial<EnabledState>): void {
		Object.assign(enabledState, state);
		this.applyEnabledState(this.stream);

		this.eventSystem.dispatch('enabled-state', [this.getEnabledState()]);

		storeEnabledState(enabledState);
	}

	private applyEnabledState(stream: MediaStream | undefined): void {
		stream?.getAudioTracks().forEach((track) => (track.enabled = enabledState.audio));
		stream?.getVideoTracks().forEach((track) => (track.enabled = enabledState.video));
	}

	private async restartStream(): Promise<void> {
		const restart = ++this.latestRestart;

		this.stopStream();

		try {
			const stream = await this.openStream();

			// Opening a device takes time. If something newer happened meanwhile, nobody waits for this
			// stream any more, and nobody else would stop it.
			if (restart !== this.latestRestart) {
				destroyStream(stream);
				return;
			}

			// Before anyone gets the stream, so that nothing is sent of a device that is switched off.
			this.applyEnabledState(stream);
			this.stream = stream;

			// Register listener to restart stream, if stopped.
			stream.getTracks().forEach((track) =>
				track.addEventListener('ended', () => {
					// Camera and microphone often end together, but one restart replaces both.
					if (stream !== this.stream) {
						return;
					}

					console.log('Restarting local camera feed...');

					void this.restartStream();
				})
			);

			this.eventSystem.dispatch('stream', [stream]);
		} catch (error: unknown) {
			if (restart !== this.latestRestart) {
				return;
			}

			this.eventSystem.dispatch('error', [error]);
		}
	}

	private async openStream(): Promise<MediaStream> {
		const { audio, video } = this.constraints;

		try {
			return await navigator.mediaDevices.getUserMedia({ audio, video });
		} catch (error: unknown) {
			const availableDevices = await navigator.mediaDevices.enumerateDevices();
			const isAudioGone = isGone(audio, availableDevices);
			const isVideoGone = isGone(video, availableDevices);

			if (!isAudioGone && !isVideoGone) {
				throw error;
			}

			// Better any microphone or camera than none, but only in place of the one that is gone.
			return navigator.mediaDevices.getUserMedia({
				audio: isAudioGone ? true : audio,
				video: isVideoGone ? true : video
			});
		}
	}

	private stopStream(): void {
		destroyStream(this.stream);
		this.stream = undefined;
	}

	public on<K extends keyof UserMediaServiceEventMap>(
		type: K,
		callback: Callback<UserMediaServiceEventMap[K]>
	): void {
		this.eventSystem.on(type, callback);
	}

	public destroy(): void {
		// Outdates a restart that is still under way.
		this.latestRestart++;

		this.stopStream();
	}
}

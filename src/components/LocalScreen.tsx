import type { JSX } from '@solidjs/web';

import Mic from '$components/icons/Mic';
import MicOff from '$components/icons/MicOff';
import Videocam from '$components/icons/Videocam';
import VideocamOff from '$components/icons/VideocamOff';

import ToggleButtonIcon from './ToggleButtonIcon';
import Screen from './Screen';

interface Props {
	mediaStream: MediaStream | undefined;
	name: string;
	isVideoEnabled: boolean;
	isAudioEnabled: boolean;
	onToggleVideo: (isEnabled: boolean) => void;
	onToggleAudio: (isEnabled: boolean) => void;
	testId?: string;
}

export default function LocalScreen(props: Props): JSX.Element {
	return (
		<Screen
			stream={props.mediaStream}
			testId={props.testId}
			info={props.name}
			controls={
				<>
					<ToggleButtonIcon
						testId="toggle-camera"
						isEnabled={props.isVideoEnabled}
						onToggle={(isEnabled) => props.onToggleVideo(isEnabled)}
						iconEnabled={Videocam}
						iconDisabled={VideocamOff}
						size={18}
					/>
					<ToggleButtonIcon
						testId="toggle-microphone"
						isEnabled={props.isAudioEnabled}
						onToggle={(isEnabled) => props.onToggleAudio(isEnabled)}
						iconEnabled={Mic}
						iconDisabled={MicOff}
						size={18}
					/>
				</>
			}
		/>
	);
}

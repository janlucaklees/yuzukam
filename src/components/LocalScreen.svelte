<script lang="ts">
	import { Mic, MicOff, Videocam, VideocamOff } from 'svelte-ionicons';
	import ToggleButtonIcon from './ToggleButtonIcon.svelte';
	import Screen from './Screen.svelte';

	interface Props {
		mediaStream: MediaStream | undefined;
		name: string;
		isVideoEnabled: boolean;
		isAudioEnabled: boolean;
		onToggleVideo: (isEnabled: boolean) => void;
		onToggleAudio: (isEnabled: boolean) => void;
		class?: string;
		testId?: string;
	}

	let {
		mediaStream,
		name,
		isVideoEnabled,
		isAudioEnabled,
		onToggleVideo,
		onToggleAudio,
		class: clazz = '',
		testId,
	}: Props = $props();
</script>

<Screen stream={mediaStream} class={clazz} {testId}>
	{#snippet info()}
		{name}
	{/snippet}
	{#snippet controls()}
		<ToggleButtonIcon
			testId="toggle-camera"
			isEnabled={isVideoEnabled}
			onToggle={onToggleVideo}
			iconEnabled={Videocam}
			iconDisabled={VideocamOff}
			size={18}
		/>
		<ToggleButtonIcon
			testId="toggle-microphone"
			isEnabled={isAudioEnabled}
			onToggle={onToggleAudio}
			iconEnabled={Mic}
			iconDisabled={MicOff}
			size={18}
		/>
	{/snippet}
</Screen>

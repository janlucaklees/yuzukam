<script lang="ts">
	import { onMount } from 'svelte';

	import { selectedVideoInput } from '$stores/selectedVideoInput';
	import { selectedAudioInput } from '$stores/selectedAudioInput';
	import { loadMediaDevices, mediaDevices } from '$stores/mediaDevices';

	import determineMediaDevice from '$lib/determineMediaDevice';

	import UserMediaSelect from '$components/UserMediaSelect.svelte';

	let { children } = $props();

	let isInitializing: boolean = $state(true);

	const availableAudioDevices = $derived($mediaDevices.filter(({ kind }) => kind === 'audioinput'));
	const availableVideoDevices = $derived($mediaDevices.filter(({ kind }) => kind === 'videoinput'));

	let isDeviceSelectionRequired: boolean | undefined = $state(undefined);

	// TODO: Check for input devices, if none are found message to offer switching to monitor mode.

	onMount(async () => {
		await loadMediaDevices();
		isInitializing = false;
	});

	$effect(() => {
		if (isInitializing) {
			return;
		}

		const audioDevice = determineMediaDevice(availableAudioDevices, $selectedAudioInput);
		const videoDevice = determineMediaDevice(availableVideoDevices, $selectedVideoInput);

		if (audioDevice && videoDevice) {
			// Persist the devices to be used. One that is still hidden has no id, and must not replace what
			// was chosen before.
			// TODO: make sure this does not trigger re-renders.
			selectedAudioInput.set(audioDevice.deviceId || $selectedAudioInput);
			selectedVideoInput.set(videoDevice.deviceId || $selectedVideoInput);

			// TODO make this a $derived
			isDeviceSelectionRequired = false;
		} else {
			isDeviceSelectionRequired = true;
		}
	});

	function onConfirm({
		selectedAudioInputId,
		selectedVideoInputId
	}: {
		selectedAudioInputId: string;
		selectedVideoInputId: string;
	}): void {
		selectedAudioInput.set(selectedAudioInputId);
		selectedVideoInput.set(selectedVideoInputId);
	}
</script>

{#if isDeviceSelectionRequired === false}
	{@render children()}
{:else if isDeviceSelectionRequired === true}
	<UserMediaSelect {availableAudioDevices} {availableVideoDevices} {onConfirm} />
{/if}

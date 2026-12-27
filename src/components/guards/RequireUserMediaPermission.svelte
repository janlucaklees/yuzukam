<script lang="ts">
	import { m } from '$paraglide/messages';
	import Message from '$components/Message.svelte';
	import MissingDeviceMessage from '$components/MissingDeviceMessage.svelte';
	import {
		findMissingDevice,
		type MissingDevice,
	} from '$lib/findMissingDevice';
	import pickLine from '$lib/pickLine';
	import UserMediaPermissionHelper, {
		type UserMediaPermissionState,
	} from '$lib/UserMediaPermissionHelper';
	import { onMount } from 'svelte';

	let { children } = $props();

	let userMediaPermissionHelper: UserMediaPermissionHelper | undefined;
	let userMediaPermissionState = $state<UserMediaPermissionState>({
		isSupported: undefined,
		state: undefined,
	});
	let missingDevice: MissingDevice | undefined = $state();

	onMount(() => {
		//
		// Setup permissions monitoring.
		userMediaPermissionHelper = new UserMediaPermissionHelper();

		// Listen for changing user permission
		userMediaPermissionHelper.on('change', (state) => {
			userMediaPermissionState.isSupported = state.isSupported;
			userMediaPermissionState.state = state.state;
		});

		// Initialize the helper and prompt for permissions if not already granted
		void userMediaPermissionHelper.initialize().then(promptForPermissions);

		navigator.mediaDevices?.addEventListener('devicechange', promptAgain);

		return (): void => {
			navigator.mediaDevices?.removeEventListener('devicechange', promptAgain);

			void userMediaPermissionHelper!.destroy();
			userMediaPermissionHelper = undefined;
		};
	});

	async function promptForPermissions(): Promise<void> {
		if (userMediaPermissionHelper?.getState().state === 'prompt') {
			// Without a device the browser does not ask for the permission, so it stays undecided.
			missingDevice = await findMissingDevice();
		}
	}

	function promptAgain(): void {
		if (missingDevice) {
			void promptForPermissions();
		}
	}
</script>

{#if userMediaPermissionState.state === 'granted'}
	{@render children()}
{:else if userMediaPermissionState.state === 'prompt' && missingDevice}
	<MissingDeviceMessage {missingDevice} />
{:else if userMediaPermissionState.state === 'prompt'}
	<Message
		testId="message-permission-prompt"
		imageSource="yuzu_covering_eyes.png"
		message={pickLine(m.permission_prompt())}
		hint={m.permission_prompt_hint()}
	/>
{:else if userMediaPermissionState.state === 'denied'}
	<Message
		testId="message-permission-denied"
		imageSource="yuzu_pouting.png"
		message={pickLine(m.permission_denied())}
		hint={m.permission_denied_hint()}
	/>
{/if}

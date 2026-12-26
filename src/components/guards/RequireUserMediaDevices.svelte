<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import {
		findMissingDevice,
		findUnlistedDevice,
		type MissingDevice,
	} from '$lib/findMissingDevice';

	import MissingDeviceMessage from '$components/MissingDeviceMessage.svelte';

	interface Props {
		children: Snippet;
	}

	// Needs the permission to use camera and microphone.
	let { children }: Props = $props();

	let isChecked = $state(false);
	let missingDevice: MissingDevice | undefined = $state();
	let latestCheck = 0;

	onMount(() => {
		void check();

		navigator.mediaDevices.addEventListener('devicechange', check);

		return (): void =>
			navigator.mediaDevices.removeEventListener('devicechange', check);
	});

	async function check(): Promise<void> {
		const thisCheck = ++latestCheck;

		// With both listed there is no need to open them.
		const result = (await findUnlistedDevice()) && (await findMissingDevice());

		if (thisCheck === latestCheck) {
			missingDevice = result;
			isChecked = true;
		}
	}
</script>

{#if missingDevice}
	<MissingDeviceMessage {missingDevice} />
{:else if isChecked}
	{@render children()}
{/if}

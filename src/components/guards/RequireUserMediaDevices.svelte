<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import { type } from '$stores/type';

	import pickOne from '$lib/pickOne';

	import Message from '$components/Message.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let deviceKinds: MediaDeviceKind[] | undefined = $state();
	const hasCamera = $derived(deviceKinds?.includes('videoinput'));
	const hasMicrophone = $derived(deviceKinds?.includes('audioinput'));

	const missing = $derived.by(() => {
		if (!hasCamera && !hasMicrophone) {
			return 'neither a camera nor a microphone';
		}

		return hasCamera ? 'no microphone' : 'no camera';
	});

	onMount(() => {
		void updateDeviceKinds();

		navigator.mediaDevices?.addEventListener('devicechange', updateDeviceKinds);

		return (): void => {
			navigator.mediaDevices?.removeEventListener('devicechange', updateDeviceKinds);
		};
	});

	async function updateDeviceKinds(): Promise<void> {
		// On an insecure page there is nothing to ask. The permission is denied there, which is explained
		// elsewhere.
		if (!navigator.mediaDevices) {
			deviceKinds = ['videoinput', 'audioinput'];
			return;
		}

		// The kinds are known even before any permission is given.
		const devices = await navigator.mediaDevices.enumerateDevices();
		deviceKinds = devices.map(({ kind }) => kind);
	}
</script>

{#if hasCamera && hasMicrophone}
	{@render children()}
{:else if deviceKinds}
	<Message
		testId="message-no-device"
		imageSource="yuzu_searching.png"
		message={pickOne([
			'Uh-oh... I can’t find everything I need!',
			'Hmm... something is missing here!',
			'Huh? I looked everywhere, but something is missing!'
		])}
		hint="This device has {missing}. To send from it, please connect what is missing. I’ll go on by myself then."
	>
		<button
			type="button"
			data-testid="watch-instead"
			onclick={() => type.set('monitor')}
			class="mb-6 cursor-pointer rounded-xl bg-yellow-300 px-6 py-3 text-2xl outline-offset-2 outline-gray-800 hover:bg-yellow-400 focus-visible:outline-4"
		>
			Watch instead
		</button>
	</Message>
{/if}

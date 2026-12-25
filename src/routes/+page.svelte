<script lang="ts">
	import { type } from '$stores/type';

	import RequireAccess from '$components/guards/RequireAccess.svelte';
	import RequireInternetConnection from '$components/guards/RequireInternetConnection.svelte';
	import RequireModeSelection from '$components/guards/RequireModeSelection.svelte';
	import PeerProvider from '$components/providers/PeerProvider.svelte';
	import SignalingSocketProvider from '$components/providers/SignalingSocketProvider.svelte';
	import RequireSignalingSocketConnection from '$components/guards/RequireSignalingSocketConnection.svelte';
	import Camera from '$components/Camera.svelte';
	import RequireCameraPeerPresence from '$components/guards/RequireCameraPeerPresence.svelte';
	import Monitor from '$components/Monitor.svelte';
	import RequireUserMediaDevices from '$components/guards/RequireUserMediaDevices.svelte';
	import RequireUserMediaPermission from '$components/guards/RequireUserMediaPermission.svelte';
	import RequireUserMediaSelection from '$components/guards/RequireUserMediaSelection.svelte';
</script>

<RequireInternetConnection>
	<RequireAccess>
		<RequireModeSelection>
			<SignalingSocketProvider>
				<RequireSignalingSocketConnection>
					<PeerProvider>
						{#if $type === 'camera'}
							<RequireUserMediaPermission>
								<RequireUserMediaDevices>
									<RequireUserMediaSelection>
										<Camera />
									</RequireUserMediaSelection>
								</RequireUserMediaDevices>
							</RequireUserMediaPermission>
						{:else}
							<RequireCameraPeerPresence>
								<Monitor />
							</RequireCameraPeerPresence>
						{/if}
					</PeerProvider>
				</RequireSignalingSocketConnection>
			</SignalingSocketProvider>
		</RequireModeSelection>
	</RequireAccess>
</RequireInternetConnection>

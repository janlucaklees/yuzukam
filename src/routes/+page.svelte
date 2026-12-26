<script lang="ts">
	import { family } from '$stores/family';
	import { type } from '$stores/type';

	import RequireDevice from '$components/guards/RequireDevice.svelte';
	import RequireFamily from '$components/guards/RequireFamily.svelte';
	import RequireInternetConnection from '$components/guards/RequireInternetConnection.svelte';
	import RequireModeSelection from '$components/guards/RequireModeSelection.svelte';
	import PeerProvider from '$components/providers/PeerProvider.svelte';
	import SignalingSocketProvider from '$components/providers/SignalingSocketProvider.svelte';
	import RequireSecureContext from '$components/guards/RequireSecureContext.svelte';
	import RequireServer from '$components/guards/RequireServer.svelte';
	import RequireSignalingSocketConnection from '$components/guards/RequireSignalingSocketConnection.svelte';
	import Camera from '$components/Camera.svelte';
	import RequireCameraPeerPresence from '$components/guards/RequireCameraPeerPresence.svelte';
	import Monitor from '$components/Monitor.svelte';
	import RequireUserMediaDevices from '$components/guards/RequireUserMediaDevices.svelte';
	import RequireUserMediaPermission from '$components/guards/RequireUserMediaPermission.svelte';
	import RequireUserMediaSelection from '$components/guards/RequireUserMediaSelection.svelte';
	import LegalLinks from '$legal/LegalLinks.svelte';
</script>

<RequireInternetConnection>
	<RequireServer>
		<RequireSecureContext>
			<RequireFamily>
				<RequireModeSelection>
					<RequireDevice>
						{#snippet children(device)}
							<SignalingSocketProvider {device}>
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
						{/snippet}
					</RequireDevice>
				</RequireModeSelection>
			</RequireFamily>
		</RequireSecureContext>
	</RequireServer>
</RequireInternetConnection>

<!-- A device in a family has them in its settings. -->
{#if !$family}
	<div class="fixed inset-x-0 bottom-0 bg-[#fcfaf2] py-2">
		<LegalLinks isNewTab />
	</div>
{/if}

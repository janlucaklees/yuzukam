import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';

import { family } from '$stores/family';
import { type } from '$stores/type';

import RequireDevice from '$components/guards/RequireDevice';
import RequireFamily from '$components/guards/RequireFamily';
import RequireInternetConnection from '$components/guards/RequireInternetConnection';
import RequireModeSelection from '$components/guards/RequireModeSelection';
import PeerProvider from '$components/providers/PeerProvider';
import SignalingSocketProvider from '$components/providers/SignalingSocketProvider';
import RequireSecureContext from '$components/guards/RequireSecureContext';
import RequireServer from '$components/guards/RequireServer';
import RequireSignalingSocketConnection from '$components/guards/RequireSignalingSocketConnection';
import Camera from '$components/Camera';
import RequireCameraPeerPresence from '$components/guards/RequireCameraPeerPresence';
import Monitor from '$components/Monitor';
import RequireUserMediaDevices from '$components/guards/RequireUserMediaDevices';
import RequireUserMediaPermission from '$components/guards/RequireUserMediaPermission';
import RequireUserMediaSelection from '$components/guards/RequireUserMediaSelection';
import Settings from '$components/Settings';
import LegalLinks from '$legal/LegalLinks';

export default function App(): JSX.Element {
	return (
		<>
			<RequireInternetConnection>
				<RequireServer>
					<RequireSecureContext>
						<RequireFamily>
							<RequireModeSelection>
								<RequireDevice>
									{(device) => (
										<SignalingSocketProvider device={device}>
											<RequireSignalingSocketConnection>
												<PeerProvider>
													<Show
														when={type() === 'camera'}
														fallback={
															<RequireCameraPeerPresence>
																<Monitor />
															</RequireCameraPeerPresence>
														}
													>
														<RequireUserMediaPermission>
															<RequireUserMediaDevices>
																<RequireUserMediaSelection>
																	<Camera />
																</RequireUserMediaSelection>
															</RequireUserMediaDevices>
														</RequireUserMediaPermission>
													</Show>
												</PeerProvider>
											</RequireSignalingSocketConnection>
										</SignalingSocketProvider>
									)}
								</RequireDevice>
							</RequireModeSelection>
						</RequireFamily>
					</RequireSecureContext>
				</RequireServer>
			</RequireInternetConnection>

			{/* A device in a family has the links to the legal pages in its settings. */}
			<Show
				when={family()}
				fallback={
					<div class="fixed inset-x-0 bottom-0 bg-[#fcfaf2] py-2">
						<LegalLinks isNewTab />
					</div>
				}
			>
				<Settings />
			</Show>
		</>
	);
}

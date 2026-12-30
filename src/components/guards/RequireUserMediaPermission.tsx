import type { JSX } from '@solidjs/web';
import {
	createSignal,
	Match,
	onCleanup,
	onSettled,
	Show,
	Switch,
} from 'solid-js';

import { m } from '$paraglide/messages';

import createListener from '$lib/createListener';
import { findMissingDevice, type MissingDevice } from '$lib/findMissingDevice';
import pickLine from '$lib/pickLine';
import UserMediaPermissionHelper from '$lib/UserMediaPermissionHelper';

import Message from '$components/Message';
import MissingDeviceMessage from '$components/MissingDeviceMessage';

interface Props {
	children: JSX.Element;
}

export default function RequireUserMediaPermission(props: Props): JSX.Element {
	const [permission, setPermission] = createSignal<PermissionState>();
	const [missingDevice, setMissingDevice] = createSignal<MissingDevice>();

	let helper: UserMediaPermissionHelper | undefined =
		new UserMediaPermissionHelper();
	helper.on('change', ({ state }) => setPermission(state));
	onCleanup(() => {
		void helper?.destroy();
		helper = undefined;
	});

	// Prompts for permissions if not already granted.
	onSettled(() => void helper?.initialize().then(promptForPermissions));
	createListener(navigator.mediaDevices, 'devicechange', promptAgain);

	async function promptForPermissions(): Promise<void> {
		if (helper?.getState().state === 'prompt') {
			// Without a device the browser does not ask for the permission, so it stays undecided.
			setMissingDevice(await findMissingDevice());
		}
	}

	function promptAgain(): void {
		if (missingDevice()) {
			void promptForPermissions();
		}
	}

	return (
		<Switch>
			<Match when={permission() === 'granted'}>{props.children}</Match>
			<Match when={permission() === 'prompt'}>
				<Show
					when={missingDevice()}
					fallback={
						<Message
							testId="message-permission-prompt"
							imageSource="yuzu_covering_eyes.png"
							message={pickLine(m.permission_prompt())}
							hint={m.permission_prompt_hint()}
						/>
					}
				>
					{(missingDevice) => (
						<MissingDeviceMessage missingDevice={missingDevice()} />
					)}
				</Show>
			</Match>
			<Match when={permission() === 'denied'}>
				<Message
					testId="message-permission-denied"
					imageSource="yuzu_pouting.png"
					message={pickLine(m.permission_denied())}
					hint={m.permission_denied_hint()}
				/>
			</Match>
		</Switch>
	);
}

import type { JSX } from '@solidjs/web';
import { Show, useContext } from 'solid-js';

import { PeersContext } from '../../contexts';

import { m } from '$paraglide/messages';

import filterPeersByType from '$lib/filterPeersByType';
import pickLine from '$lib/pickLine';

import Message from '$components/Message';

interface Props {
	children: JSX.Element;
}

export default function RequireCameraPeerPresence(props: Props): JSX.Element {
	const peers = useContext(PeersContext);

	return (
		<Show
			when={filterPeersByType(peers.all(), 'camera').length > 0}
			fallback={
				<Message
					testId="message-no-camera"
					imageSource="yuzu_searching.png"
					message={pickLine(m.no_camera())}
					hint={m.no_camera_hint({ button: m.family_add() })}
				/>
			}
		>
			{props.children}
		</Show>
	);
}

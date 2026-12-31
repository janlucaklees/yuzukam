import type { JSX } from '@solidjs/web';
import { createSignal, Show } from 'solid-js';

import { m } from '$paraglide/messages';

import createListener from '$lib/createListener';
import pickLine from '$lib/pickLine';

import Message from '$components/Message';

interface Props {
	children: JSX.Element;
}

export default function RequireInternetConnection(props: Props): JSX.Element {
	const [isOnline, setIsOnline] = createSignal(window.navigator.onLine);

	createListener(window, 'online', () => setIsOnline(true));
	createListener(window, 'offline', () => setIsOnline(false));

	return (
		<Show
			when={isOnline()}
			fallback={
				<Message
					testId="message-offline"
					imageSource="yuzu_disconnected.png"
					message={pickLine(m.offline())}
					hint={m.offline_hint()}
				/>
			}
		>
			{props.children}
		</Show>
	);
}

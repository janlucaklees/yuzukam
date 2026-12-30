import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';

import { m } from '$paraglide/messages';

import pickLine from '$lib/pickLine';

import Message from '$components/Message';

interface Props {
	children: JSX.Element;
}

export default function RequireSecureContext(props: Props): JSX.Element {
	return (
		<Show
			when={window.isSecureContext}
			fallback={
				// Without it, browsers give a page neither the camera nor any means to encrypt.
				<Message
					testId="message-insecure"
					imageSource="yuzu_covering_eyes.png"
					message={pickLine(m.insecure())}
					hint={m.insecure_hint()}
				/>
			}
		>
			{props.children}
		</Show>
	);
}

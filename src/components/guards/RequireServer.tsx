import type { JSX } from '@solidjs/web';
import { createEffect, Match, onSettled, Switch } from 'solid-js';

import { m } from '$paraglide/messages';

import { reachServer, server } from '$stores/server';

import pickLine from '$lib/pickLine';

import Message from '$components/Message';

interface Props {
	children: JSX.Element;
}

const RETRY_INTERVAL = 5000;

export default function RequireServer(props: Props): JSX.Element {
	onSettled(() => void reachServer());

	// Nobody can do anything about this on this device, so go on by itself once it is over.
	createEffect(server, (server) => {
		if (server !== 'unreachable') {
			return;
		}

		const interval = setInterval(() => void reachServer(), RETRY_INTERVAL);
		return () => clearInterval(interval);
	});

	return (
		<Switch>
			<Match when={server() === 'reached'}>{props.children}</Match>
			<Match when={server() === 'unreachable'}>
				<Message
					testId="message-server-unreachable"
					imageSource="yuzu_searching.png"
					message={pickLine(m.server_unreachable())}
					hint={m.server_unreachable_hint()}
				/>
			</Match>
		</Switch>
	);
}

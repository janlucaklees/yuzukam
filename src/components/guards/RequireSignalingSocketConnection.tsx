import type { JSX } from '@solidjs/web';
import { createSignal, Show, useContext } from 'solid-js';

import { SocketContext } from '../../contexts';

interface Props {
	children: JSX.Element;
}

export default function RequireSignalingSocketConnection(
	props: Props,
): JSX.Element {
	const [isConnected, setIsConnected] = createSignal(false);

	useContext(SocketContext).onMessage('connection-confirmed', () => {
		setIsConnected(true);
	});

	// TODO: Add fade-in loading animation
	return <Show when={isConnected()}>{props.children}</Show>;
}

import { Dynamic, type JSX } from '@solidjs/web';
import type { Component } from 'solid-js';

import type { IconProps } from '$components/icons/Icon';

interface Props {
	iconEnabled: Component<IconProps>;
	iconDisabled: Component<IconProps>;
	isEnabled: boolean;
	onToggle: (isEnabled: boolean) => void;
	size?: number;
	testId?: string;
}

export default function ToggleButtonIcon(props: Props): JSX.Element {
	return (
		<button
			type="button"
			data-testid={props.testId}
			aria-pressed={props.isEnabled ? 'true' : 'false'}
			onClick={() => props.onToggle(!props.isEnabled)}
			class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-yellow-200"
		>
			<Dynamic
				component={props.isEnabled ? props.iconEnabled : props.iconDisabled}
				size={props.size}
			/>
		</button>
	);
}

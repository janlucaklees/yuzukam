import type { JSX } from '@solidjs/web';

import Icon, { type IconProps } from './Icon';

export default function CloseOutline(props: IconProps): JSX.Element {
	return (
		<Icon size={props.size}>
			<line
				x1="368"
				y1="368"
				x2="144"
				y2="144"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<line
				x1="368"
				y1="144"
				x2="144"
				y2="368"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
		</Icon>
	);
}

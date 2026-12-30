import type { JSX } from '@solidjs/web';

import Icon, { type IconProps } from './Icon';

export default function ExpandOutline(props: IconProps): JSX.Element {
	return (
		<Icon size={props.size}>
			<polyline
				points="432 320 432 432 320 432"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<line
				x1="421.8"
				y1="421.77"
				x2="304"
				y2="304"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<polyline
				points="80 192 80 80 192 80"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<line
				x1="90.2"
				y1="90.23"
				x2="208"
				y2="208"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<polyline
				points="320 80 432 80 432 192"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<line
				x1="421.77"
				y1="90.2"
				x2="304"
				y2="208"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<polyline
				points="192 432 80 432 80 320"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<line
				x1="90.23"
				y1="421.8"
				x2="208"
				y2="304"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
		</Icon>
	);
}

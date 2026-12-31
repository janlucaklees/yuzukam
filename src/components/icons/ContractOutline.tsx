import type { JSX } from '@solidjs/web';

import Icon, { type IconProps } from './Icon';

export default function ContractOutline(props: IconProps): JSX.Element {
	return (
		<Icon size={props.size}>
			<polyline
				points="304 416 304 304 416 304"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<line
				x1="314.2"
				y1="314.23"
				x2="432"
				y2="432"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<polyline
				points="208 96 208 208 96 208"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<line
				x1="197.8"
				y1="197.77"
				x2="80"
				y2="80"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<polyline
				points="416 208 304 208 304 96"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<line
				x1="314.23"
				y1="197.8"
				x2="432"
				y2="80"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<polyline
				points="96 304 208 304 208 416"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
			<line
				x1="197.77"
				y1="314.2"
				x2="80"
				y2="432"
				fill="none"
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="32"
			/>
		</Icon>
	);
}

import type { JSX } from '@solidjs/web';

export interface IconProps {
	/** Width and height in pixels. */
	size?: number;
}

/** What all icons have in common. Their drawings come from Ionicons, see NOTICE.md. */
export default function Icon(
	props: IconProps & { children: JSX.Element },
): JSX.Element {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			role="img"
			width={props.size ?? 24}
			height={props.size ?? 24}
			fill="currentColor"
			viewBox="0 0 512 512"
		>
			{props.children}
		</svg>
	);
}

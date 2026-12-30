import type { JSX } from '@solidjs/web';

interface Props {
	/** The same on both devices, unless someone is in between. */
	sign: string;
}

export default function PairingSign(props: Props): JSX.Element {
	return (
		<div
			data-testid="pairing-sign"
			class="text-center text-4xl whitespace-nowrap"
		>
			{props.sign}
		</div>
	);
}

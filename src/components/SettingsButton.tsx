import type { JSX } from '@solidjs/web';

interface Props {
	testId: string;
	label: string;
	onClick: () => void;
}

export default function SettingsButton(props: Props): JSX.Element {
	return (
		<button
			type="button"
			data-testid={props.testId}
			onClick={() => props.onClick()}
			class="cursor-pointer rounded-lg bg-yellow-200 px-4 py-2 outline-yellow-400 hover:bg-yellow-300 focus-visible:outline-4"
		>
			{props.label}
		</button>
	);
}

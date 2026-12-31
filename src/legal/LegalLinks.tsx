import type { JSX } from '@solidjs/web';

import { m } from '$paraglide/messages';

interface Props {
	/** For the app itself: leaving it would end picture and sound, or lose the code of a link. */
	isNewTab?: boolean;
}

export default function LegalLinks(props: Props): JSX.Element {
	return (
		<nav class="flex justify-center gap-6 text-sm">
			<a
				href="/privacy"
				target={props.isNewTab ? '_blank' : undefined}
				data-testid="legal-privacy"
				class="underline outline-gray-800 focus-visible:outline-4"
			>
				{m.legal_privacy()}
			</a>
			<a
				href="/imprint"
				target={props.isNewTab ? '_blank' : undefined}
				data-testid="legal-imprint"
				class="underline outline-gray-800 focus-visible:outline-4"
			>
				{m.legal_imprint()}
			</a>
		</nav>
	);
}

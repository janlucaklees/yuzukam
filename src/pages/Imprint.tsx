import type { JSX } from '@solidjs/web';

import { m } from '$paraglide/messages';

import Contact from '$legal/Contact';
import LegalPage from '$legal/LegalPage';

export default function Imprint(): JSX.Element {
	return (
		<LegalPage title={m.legal_imprint()} testId="imprint">
			<Contact />
		</LegalPage>
	);
}

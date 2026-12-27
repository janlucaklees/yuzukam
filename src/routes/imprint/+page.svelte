<script lang="ts">
	import { m } from '$paraglide/messages';

	import Contact from '$legal/Contact.svelte';
	import LegalPage from '$legal/LegalPage.svelte';
</script>

<LegalPage title={m.legal_imprint()} testId="imprint">
	<Contact />
</LegalPage>

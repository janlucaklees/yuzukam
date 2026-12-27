<script lang="ts">
	import type { Component } from 'svelte';

	import { m } from '$paraglide/messages';
	import type { Locale } from '$paraglide/runtime';

	import { locale } from '$stores/locale';

	import LegalPage from '$legal/LegalPage.svelte';
	import PrivacyDe from '$legal/PrivacyDe.svelte';
	import PrivacyEn from '$legal/PrivacyEn.svelte';
	import PrivacyJa from '$legal/PrivacyJa.svelte';

	// Whole pages and no messages: each language has its own sentences, and a law's words to keep to.
	const TEXTS: Record<Locale, Component> = {
		de: PrivacyDe,
		en: PrivacyEn,
		ja: PrivacyJa,
	};

	const Text = $derived(TEXTS[$locale]);
</script>

<LegalPage title={m.legal_privacy()} testId="privacy">
	<Text />
</LegalPage>

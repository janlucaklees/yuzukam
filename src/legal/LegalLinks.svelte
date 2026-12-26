<script lang="ts">
	import { resolve } from '$app/paths';

	import { m } from '$paraglide/messages';

	interface Props {
		/** For the app itself: leaving it would end picture and sound, or lose the code of a link. */
		isNewTab?: boolean;
	}

	let { isNewTab = false }: Props = $props();

	const target = $derived(isNewTab ? '_blank' : undefined);
</script>

<nav class="flex justify-center gap-6 text-sm">
	<a
		href={resolve('/privacy')}
		{target}
		data-testid="legal-privacy"
		class="underline outline-gray-800 focus-visible:outline-4"
	>
		{m.legal_privacy()}
	</a>
	<a
		href={resolve('/imprint')}
		{target}
		data-testid="legal-imprint"
		class="underline outline-gray-800 focus-visible:outline-4"
	>
		{m.legal_imprint()}
	</a>
</nav>

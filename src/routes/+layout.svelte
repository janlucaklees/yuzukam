<script lang="ts">
	import '../app.css';

	import '$stores/locale';
	import { family } from '$stores/family';

	import Settings from '$components/Settings.svelte';

	let { children } = $props();
</script>

{@render children()}

{#if $family}
	<Settings />
{/if}

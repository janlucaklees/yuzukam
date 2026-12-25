<script lang="ts">
	import '../app.css';

	import '$stores/locale';
	import { access } from '$stores/access';

	import Settings from '$components/Settings.svelte';

	let { children } = $props();
</script>

{@render children()}

{#if $access === 'granted'}
	<Settings />
{/if}

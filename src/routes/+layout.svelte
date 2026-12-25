<script lang="ts">
	import '../app.css';

	import { access } from '$stores/access';

	import Settings from '$components/Settings.svelte';

	let { children } = $props();
</script>

{@render children()}

{#if $access === 'granted'}
	<Settings />
{/if}

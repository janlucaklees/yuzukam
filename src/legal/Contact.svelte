<script lang="ts">
	import { OPERATOR } from './operator';
</script>

<address class="my-3 not-italic">
	{OPERATOR.name}<br />
	{#each OPERATOR.address as line (line)}
		{line}<br />
	{/each}
	<a href="mailto:{OPERATOR.email}">{OPERATOR.email}</a>
	{#if OPERATOR.phone}
		<br /><a href="tel:{OPERATOR.phone.replaceAll(' ', '')}">{OPERATOR.phone}</a
		>
	{/if}
</address>

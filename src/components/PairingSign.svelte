<script lang="ts">
	interface Props {
		/** The same on both devices, unless someone is in between. */
		sign: string;
	}

	let { sign }: Props = $props();
</script>

<div data-testid="pairing-sign" class="text-center text-4xl whitespace-nowrap">
	{sign}
</div>

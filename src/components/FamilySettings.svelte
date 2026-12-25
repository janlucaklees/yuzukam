<script lang="ts">
	import { family, leaveFamily } from '$stores/family';

	import FamilyInvitation from './FamilyInvitation.svelte';
	import SettingsButton from './SettingsButton.svelte';

	let view: 'closed' | 'adding' | 'leaving' = $state('closed');
</script>

{#if $family}
	{#if view === 'adding'}
		<div class="flex flex-col items-center gap-3">
			<FamilyInvitation secret={$family.secret} />
			<SettingsButton testId="family-add-close" label="Done" onclick={() => (view = 'closed')} />
		</div>
	{:else if view === 'leaving'}
		<div class="flex flex-col gap-3 rounded-lg bg-white p-4">
			This device then no longer sees the others, and needs a new code from them to come back.
			<div class="flex gap-3">
				<SettingsButton
					testId="family-leave-confirm"
					label="Leave the family"
					onclick={() => void leaveFamily()}
				/>
				<SettingsButton
					testId="family-leave-cancel"
					label="Stay"
					onclick={() => (view = 'closed')}
				/>
			</div>
		</div>
	{:else}
		<div class="flex flex-wrap gap-3">
			<SettingsButton testId="family-add" label="Add a device" onclick={() => (view = 'adding')} />
			<SettingsButton
				testId="family-leave"
				label="Leave the family"
				onclick={() => (view = 'leaving')}
			/>
		</div>
	{/if}
{/if}

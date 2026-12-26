<script lang="ts">
	import { m } from '$paraglide/messages';

	import { family, leaveFamily } from '$stores/family';

	import FamilyInvitation from './FamilyInvitation.svelte';
	import SettingsButton from './SettingsButton.svelte';

	let view: 'closed' | 'adding' | 'leaving' = $state('closed');
</script>

{#if $family}
	{#if view === 'adding'}
		<div class="flex flex-col items-center gap-3">
			<FamilyInvitation secret={$family.secret} />
			<SettingsButton
				testId="family-add-close"
				label={m.done()}
				onclick={() => (view = 'closed')}
			/>
		</div>
	{:else if view === 'leaving'}
		<div class="flex flex-col gap-3 rounded-lg bg-white p-4">
			{m.family_leave_question()}
			<div class="flex gap-3">
				<SettingsButton
					testId="family-leave-confirm"
					label={m.family_leave()}
					onclick={() => void leaveFamily()}
				/>
				<SettingsButton
					testId="family-leave-cancel"
					label={m.family_stay()}
					onclick={() => (view = 'closed')}
				/>
			</div>
		</div>
	{:else}
		<div class="flex flex-wrap gap-3">
			<SettingsButton
				testId="family-add"
				label={m.family_add()}
				onclick={() => (view = 'adding')}
			/>
			<SettingsButton
				testId="family-leave"
				label={m.family_leave()}
				onclick={() => (view = 'leaving')}
			/>
		</div>
	{/if}
{/if}

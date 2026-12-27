<script lang="ts">
	import { fade, slide } from 'svelte/transition';
	import { CloseOutline, SettingsOutline } from 'svelte-ionicons';

	import { m } from '$paraglide/messages';
	import type { Locale } from '$paraglide/runtime';

	import { type } from '$stores/type';
	import { name } from '$stores/name';
	import { chosenLocale, locale } from '$stores/locale';
	import { selectedVideoInput } from '$stores/selectedVideoInput';
	import { selectedAudioInput } from '$stores/selectedAudioInput';
	import { mediaDevices } from '$stores/mediaDevices';

	import { MAX_NAME_LENGTH } from '$types/DeviceDetails';

	import FamilySettings from './FamilySettings.svelte';
	import LabeledTextInput from './LabeledTextInput.svelte';
	import LabeledSelectInput from './LabeledSelectInput.svelte';
	import LegalLinks from '$legal/LegalLinks.svelte';

	// Each in its own language, so that everyone finds theirs.
	const LANGUAGES: { value: Locale; label: string }[] = [
		{ value: 'en', label: 'English' },
		{ value: 'de', label: 'Deutsch' },
		{ value: 'ja', label: '日本語' },
	];

	let isMenuOpen = $state(false);

	const availableAudioDevices = $derived(
		$mediaDevices.filter(({ kind }) => kind === 'audioinput'),
	);
	const availableVideoDevices = $derived(
		$mediaDevices.filter(({ kind }) => kind === 'videoinput'),
	);
</script>

{#if isMenuOpen}
	<div
		transition:fade={{ duration: 750 }}
		class="fixed inset-0 h-screen w-screen bg-yellow-50 opacity-45"
	></div>
{/if}

<div class="fixed top-0 right-0">
	<div
		class="absolute -left-14 z-40 h-14 w-14 rounded-bl-full shadow-2xl shadow-gray-900"
	></div>

	<button
		type="button"
		data-testid="settings-toggle"
		onclick={() => (isMenuOpen = !isMenuOpen)}
		class="absolute -left-14 z-50 flex h-14 w-28 cursor-pointer items-center justify-center rounded-b-full bg-yellow-200 pb-3"
	>
		<div
			class="absolute left-0 flex h-14 w-14 items-center justify-center pl-3"
		>
			<SettingsOutline />
		</div>
		<div
			class="absolute right-0 flex h-14 w-14 items-center justify-center pr-3"
		>
			<CloseOutline />
		</div>
	</button>

	{#if isMenuOpen}
		<div
			data-testid="settings-panel"
			transition:slide={{ duration: 750, axis: 'x' }}
			class="overflow-clip shadow-2xl shadow-gray-900"
		>
			<div
				class="flex h-dvh w-[500px] max-w-screen shrink flex-col gap-3 rounded-bl-lg bg-gray-300 pt-4"
			>
				<div class="mb-2 flex items-center justify-between px-4">
					<div class="pl-14 text-2xl">{m.settings_title()}</div>
				</div>

				<!-- The heading stays, or the fields would scroll under the button. The space at the top is for the
				     outline of a focused field. -->
				<div class="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-1 pb-4">
					<LabeledSelectInput
						label={m.settings_mode()}
						testId="settings-mode"
						labelClass="min-w-38"
						placeholder={m.settings_mode_not_chosen()}
						bind:value={$type}
						options={[
							{
								value: 'camera',
								label: m.mode_camera(),
							},
							{
								value: 'monitor',
								label: m.mode_monitor(),
							},
						]}
					/>

					<LabeledTextInput
						label={m.settings_name()}
						testId="settings-name"
						labelClass="min-w-38"
						maxLength={MAX_NAME_LENGTH}
						bind:value={$name}
					/>

					<LabeledSelectInput
						label={m.settings_language()}
						testId="settings-language"
						labelClass="min-w-38"
						bind:value={() => $locale, (chosen) => chosenLocale.set(chosen)}
						options={LANGUAGES}
					/>

					{#if $type === 'camera'}
						<LabeledSelectInput
							label={m.microphone()}
							testId="settings-microphone"
							labelClass="min-w-38"
							bind:value={$selectedAudioInput}
							options={availableAudioDevices.map((device) => ({
								value: device.deviceId,
								label: device.label,
							}))}
						/>

						<LabeledSelectInput
							label={m.camera()}
							testId="settings-camera"
							labelClass="min-w-38"
							bind:value={$selectedVideoInput}
							options={availableVideoDevices.map((device) => ({
								value: device.deviceId,
								label: device.label,
							}))}
						/>
					{/if}

					<FamilySettings />

					<LegalLinks isNewTab />
				</div>
			</div>
		</div>
	{/if}
</div>

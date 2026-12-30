import type { JSX } from '@solidjs/web';
import { createMemo, createSignal, Show } from 'solid-js';

import { m } from '$paraglide/messages';
import type { Locale } from '$paraglide/runtime';

import { setType, type } from '$stores/type';
import { name, setName } from '$stores/name';
import { locale, setChosenLocale } from '$stores/locale';
import {
	selectedVideoInput,
	setSelectedVideoInput,
} from '$stores/selectedVideoInput';
import {
	selectedAudioInput,
	setSelectedAudioInput,
} from '$stores/selectedAudioInput';
import { mediaDevices } from '$stores/mediaDevices';

import type { ClientType } from '$types/ClientType';
import { MAX_NAME_LENGTH } from '$types/DeviceDetails';

import { fade, slide } from '$lib/looks';

import CloseOutline from '$components/icons/CloseOutline';
import SettingsOutline from '$components/icons/SettingsOutline';
import FamilySettings from './FamilySettings';
import LabeledTextInput from './LabeledTextInput';
import LabeledSelectInput from './LabeledSelectInput';
import type { Option } from './Select';
import Transition from './Transition';
import LegalLinks from '$legal/LegalLinks';

// Each in its own language, so that everyone finds theirs.
const LANGUAGES: { value: Locale; label: string }[] = [
	{ value: 'en', label: 'English' },
	{ value: 'de', label: 'Deutsch' },
	{ value: 'ja', label: '日本語' },
];

/** In milliseconds. */
const DURATION = 750;

function listOptions(kind: MediaDeviceKind): Option[] {
	return mediaDevices()
		.filter((device) => device.kind === kind)
		.map((device) => ({ value: device.deviceId, label: device.label }));
}

export default function Settings(): JSX.Element {
	const [isMenuOpen, setIsMenuOpen] = createSignal(false);

	const microphones = createMemo(() => listOptions('audioinput'));
	const cameras = createMemo(() => listOptions('videoinput'));

	return (
		<>
			<Transition
				isOpen={isMenuOpen()}
				duration={DURATION}
				easing="linear"
				look={fade}
				class="fixed inset-0 h-screen w-screen bg-yellow-50 opacity-45"
			/>

			<div class="fixed top-0 right-0">
				<div class="absolute -left-14 z-40 h-14 w-14 rounded-bl-full shadow-2xl shadow-gray-900" />

				<button
					type="button"
					data-testid="settings-toggle"
					onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
					class="absolute -left-14 z-50 flex h-14 w-28 cursor-pointer items-center justify-center rounded-b-full bg-yellow-200 pb-3"
				>
					<div class="absolute left-0 flex h-14 w-14 items-center justify-center pl-3">
						<SettingsOutline />
					</div>
					<div class="absolute right-0 flex h-14 w-14 items-center justify-center pr-3">
						<CloseOutline />
					</div>
				</button>

				<Transition
					isOpen={isMenuOpen()}
					duration={DURATION}
					// Fast at first, then slower: 1 - (1 - x)³.
					easing="cubic-bezier(0.3333, 1, 0.6667, 1)"
					look={slide}
					testId="settings-panel"
					class="overflow-clip shadow-2xl shadow-gray-900"
				>
					<div class="flex h-dvh w-[500px] max-w-screen shrink flex-col gap-3 rounded-bl-lg bg-gray-300 pt-4">
						<div class="mb-2 flex items-center justify-between px-4">
							<div class="pl-14 text-2xl">{m.settings_title()}</div>
						</div>

						{/* The heading stays, or the fields would scroll under the button. The space at the top is for
						    the outline of a focused field. */}
						<div class="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-1 pb-4">
							<LabeledSelectInput
								label={m.settings_mode()}
								testId="settings-mode"
								labelClass="min-w-38"
								placeholder={m.settings_mode_not_chosen()}
								value={type()}
								onChange={(mode) => setType(mode as ClientType)}
								options={[
									{ value: 'camera', label: m.mode_camera() },
									{ value: 'monitor', label: m.mode_monitor() },
								]}
							/>

							<LabeledTextInput
								label={m.settings_name()}
								testId="settings-name"
								labelClass="min-w-38"
								maxLength={MAX_NAME_LENGTH}
								value={name()}
								onInput={setName}
							/>

							<LabeledSelectInput
								label={m.settings_language()}
								testId="settings-language"
								labelClass="min-w-38"
								value={locale()}
								onChange={(chosen) => setChosenLocale(chosen as Locale)}
								options={LANGUAGES}
							/>

							<Show when={type() === 'camera'}>
								<LabeledSelectInput
									label={m.microphone()}
									testId="settings-microphone"
									labelClass="min-w-38"
									value={selectedAudioInput()}
									onChange={setSelectedAudioInput}
									options={microphones()}
								/>

								<LabeledSelectInput
									label={m.camera()}
									testId="settings-camera"
									labelClass="min-w-38"
									value={selectedVideoInput()}
									onChange={setSelectedVideoInput}
									options={cameras()}
								/>
							</Show>

							<FamilySettings />

							<LegalLinks isNewTab />
						</div>
					</div>
				</Transition>
			</div>
		</>
	);
}

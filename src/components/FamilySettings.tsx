import type { JSX } from '@solidjs/web';
import { createSignal, Match, Show, Switch } from 'solid-js';

import { m } from '$paraglide/messages';

import { family, leaveFamily } from '$stores/family';

import FamilyInvitation from './FamilyInvitation';
import SettingsButton from './SettingsButton';

export default function FamilySettings(): JSX.Element {
	const [view, setView] = createSignal<'closed' | 'adding' | 'leaving'>(
		'closed',
	);

	return (
		<Show when={family()}>
			{(family) => (
				<Switch>
					<Match when={view() === 'adding'}>
						<div class="flex flex-col items-center gap-3">
							<FamilyInvitation secret={family().secret} />
							<SettingsButton
								testId="family-add-close"
								label={m.done()}
								onClick={() => setView('closed')}
							/>
						</div>
					</Match>
					<Match when={view() === 'leaving'}>
						<div class="flex flex-col gap-3 rounded-lg bg-white p-4">
							{m.family_leave_question()}
							<div class="flex gap-3">
								<SettingsButton
									testId="family-leave-confirm"
									label={m.family_leave()}
									onClick={() => void leaveFamily()}
								/>
								<SettingsButton
									testId="family-leave-cancel"
									label={m.family_stay()}
									onClick={() => setView('closed')}
								/>
							</div>
						</div>
					</Match>
					<Match when={view() === 'closed'}>
						<div class="flex flex-wrap gap-3">
							<SettingsButton
								testId="family-add"
								label={m.family_add()}
								onClick={() => setView('adding')}
							/>
							<SettingsButton
								testId="family-leave"
								label={m.family_leave()}
								onClick={() => setView('leaving')}
							/>
						</div>
					</Match>
				</Switch>
			)}
		</Show>
	);
}

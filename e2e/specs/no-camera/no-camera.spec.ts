import { expect, test } from '../../support/devices';
import { leavePermissionUndecided } from '../../support/permission';

test('G-5 a browser that finds no camera gets the explanation', async ({
	devices,
}) => {
	const { page } = await devices.openUnpreparedCamera('Nursery');
	await expect(page.getByTestId('message-no-device')).toContainText(
		'has no camera.',
	);

	await page.getByTestId('keep-with-me').click();

	await expect(page.getByTestId('message-no-camera')).toBeVisible();
});

test('G-8 a browser without any device gets there before the permission is given', async ({
	devices,
}) => {
	const { page } = await devices.openUnpreparedCamera('Nursery', {
		prepare: leavePermissionUndecided,
	});
	await expect(page.getByTestId('message-no-device')).toContainText(
		'is missing a camera, a microphone or both.',
	);

	await page.getByTestId('keep-with-me').click();

	await expect(page.getByTestId('message-no-camera')).toBeVisible();
});

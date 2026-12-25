import { expect, test } from '../../support/devices';

test('G-5 a browser that finds no camera gets the explanation', async ({ devices }) => {
	const { page } = await devices.openUnpreparedCamera('Nursery');
	await expect(page.getByTestId('message-no-device')).toContainText('has no camera.');

	await page.getByTestId('watch-instead').click();

	await expect(page.getByTestId('message-no-camera')).toBeVisible();
});

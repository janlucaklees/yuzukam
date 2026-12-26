import {
	expect,
	expectOwnPicture,
	screenOf,
	test,
} from '../../support/devices';
import { expectMovingPicture } from '../../support/media';
import {
	announceRouteChange,
	claimAddresses,
	routeCheck,
	setRouteCheck,
} from '../../support/routes';

// Firefox says other things than Chromium about a route that it was never told.
test('H-9 a monitor in Firefox shows nothing over a route that it was never told', async ({
	devices,
}) => {
	const camera = await devices.openUnpreparedCamera('Nursery', {
		prepare: claimAddresses([], { only: true }),
	});
	// Firefox opens a camera only for the window in front, and the monitor's comes in front of this one.
	await expectOwnPicture(camera.page);
	const monitor = await devices.openMonitor('Kitchen');
	const screen = screenOf(monitor, camera);

	await expect(screen.getByTestId('not-at-home')).toBeVisible({
		timeout: 30_000,
	});
	await expect(screen.getByTestId('screen-video')).toHaveCount(0);
	await expect(screen.getByTestId('connection-connected')).toHaveCount(0);
});

test('H-18 a monitor in Firefox shows nothing from the moment the route changes', async ({
	devices,
}) => {
	const camera = await devices.openUnpreparedCamera('Nursery');
	await expectOwnPicture(camera.page);
	const monitor = await devices.openMonitor('Kitchen', {
		prepare: routeCheck('open'),
	});
	const screen = screenOf(monitor, camera);
	await expectMovingPicture(screen);

	// While the browser does not answer, only its word of the change can be what stops the picture.
	// Told at once, long before what the browser said last runs out.
	await setRouteCheck(monitor.page, 'held');
	expect(await announceRouteChange(monitor.page)).toEqual({
		dataChannel: true,
		receivers: true,
	});
	await expect(screen.getByTestId('connection-connected')).toHaveCount(0, {
		timeout: 500,
	});

	await setRouteCheck(monitor.page, 'open');
	await expectMovingPicture(screen);
});

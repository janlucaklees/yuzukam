import { chromium, firefox } from '@playwright/test';
await Promise.all([
	chromium.launchServer({
		host: '0.0.0.0',
		port: 4000,
		wsPath: '/b',
		channel: 'chromium',
		args: ['--use-fake-device-for-media-stream'],
	}),
	firefox.launchServer({
		host: '0.0.0.0',
		port: 4001,
		wsPath: '/b',
		firefoxUserPrefs: {
			'media.navigator.streams.fake': true,
			'media.peerconnection.ice.obfuscate_host_addresses': true,
			...(process.env.ROLE === 'cam' && {
				'permissions.default.camera': 1,
				'permissions.default.microphone': 1,
			}),
		},
	}),
]);
console.log('ready');

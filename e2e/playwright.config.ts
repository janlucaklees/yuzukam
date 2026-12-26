import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './specs',
	// Playwright deletes and creates this folder, which it can't do with the mounted one itself.
	outputDir: './test-results/output',
	// Every device connected to the server sees every other one, so tests that run at the same time
	// would find each other's cameras.
	workers: 1,
	retries: 0,
	forbidOnly: Boolean(process.env.CI),
	timeout: 60_000,
	expect: { timeout: 15_000 },
	reporter: 'list',
	use: {
		baseURL: 'http://localhost:3000',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	projects: [
		{ name: 'api', testDir: './specs/api' },
		{
			name: 'browser',
			testDir: './specs/browser',
			use: {
				...devices['Desktop Chrome'],
				// The full Chromium. The default, a stripped-down one, cannot use a camera unless every
				// permission question is answered with yes, and then a refusal can't be tested.
				channel: 'chromium',
				launchOptions: {
					// Three cameras with a moving picture and three beeping microphones. Chromium makes the
					// second one a depth camera, whose picture it does not send over a video connection.
					args: ['--use-fake-device-for-media-stream=device-count=3'],
				},
			},
		},
		{
			name: 'no-camera',
			testDir: './specs/no-camera',
			use: {
				...devices['Desktop Chrome'],
				channel: 'chromium',
				launchOptions: {
					args: ['--use-fake-device-for-media-stream=device-count=0'],
				},
			},
		},
		{
			// Chromium itself keeps foreign pages away from a server in the local network, so only here
			// it is the server that refuses them. And only Firefox hides the ids of the devices.
			name: 'firefox',
			testDir: './specs/firefox',
			use: {
				...devices['Desktop Firefox'],
				launchOptions: {
					firefoxUserPrefs: {
						// One camera and one microphone, and the permission to use them is remembered.
						'media.navigator.streams.fake': true,
						'permissions.default.camera': 1,
						'permissions.default.microphone': 1,
					},
				},
			},
		},
	],
});

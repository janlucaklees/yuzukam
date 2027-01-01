import { readdir, readFile } from 'node:fs/promises';

import {
	expect,
	type BrowserContext,
	type Page,
	type WebSocketRoute,
} from '@playwright/test';

/** Ends the server. It is started again five seconds later, see docker-compose.yml. */
export async function restartServer(): Promise<void> {
	for (const id of (await readdir('/proc')).filter((name) =>
		/^\d+$/.test(name),
	)) {
		const command = await readFile(`/proc/${id}/cmdline`, 'utf8').catch(
			() => '',
		);
		const [program, ...options] = command.split('\0');
		if (
			program.endsWith('bun') &&
			options.some((option) => option.endsWith('server.js'))
		) {
			process.kill(Number(id), 'SIGKILL');
			return;
		}
	}
	throw new Error('The server does not run.');
}

/** Sends a signal to a program and everything it has started. */
export async function signalProcessTree(
	pid: number,
	signal: NodeJS.Signals,
): Promise<void> {
	const children = await readFile(
		`/proc/${pid}/task/${pid}/children`,
		'utf8',
	).catch(() => '');
	process.kill(pid, signal);
	for (const child of children.split(' ').filter(Boolean)) {
		await signalProcessTree(Number(child), signal);
	}
}

/** The way of a device to the server, which a test can cut. */
export class Line {
	private readonly ends: { page: WebSocketRoute; server: WebSocketRoute }[] =
		[];
	private isDown = false;
	/** How often the device has tried in vain. */
	refusals = 0;

	/** Pass as `prepare`. */
	readonly lay = async (context: BrowserContext): Promise<void> => {
		await context.routeWebSocket(/\/api\/connect/, async (page) => {
			if (this.isDown) {
				this.refusals++;
				await page.close({ code: 3000 });
				return;
			}

			this.ends.push({ page, server: page.connectToServer() });
		});
	};

	/** How often the device has connected so far. */
	get connections(): number {
		return this.ends.length;
	}

	/** Breaks the current connection, for both sides. The app connects again by itself. */
	async cut(): Promise<void> {
		const { page, server } = this.ends.at(-1)!;
		await Promise.all([
			page.close({ code: 3000 }),
			server.close({ code: 3000 }),
		]);
	}

	/** Like `cut`, and the device does not get through again before `repair`. */
	async takeDown(): Promise<void> {
		this.isDown = true;
		await this.cut();
	}

	/**
	 * The connection stays open for the device, but nothing gets through any more, as after the device was
	 * asleep for long. The server and the other devices have noticed.
	 */
	async silence(): Promise<void> {
		const { page, server } = this.ends.at(-1)!;
		page.onMessage(() => undefined);
		server.onMessage(() => undefined);
		server.onClose(() => undefined);
		await server.close({ code: 3000 });
	}

	/**
	 * Nothing of the device gets through any more, and nobody is told, as when its battery is empty. To the
	 * server it still seems to be there.
	 */
	vanish(): void {
		this.isDown = true;
		const { page } = this.ends.at(-1)!;
		page.onMessage(() => undefined);
		page.onClose(() => undefined);
	}

	repair(): void {
		this.isDown = false;
	}

	async expectConnections(atLeast: number): Promise<void> {
		await expect.poll(() => this.connections).toBeGreaterThanOrEqual(atLeast);
	}
}

type ConnectingWindow = Window & {
	captures: { connections: RTCPeerConnection[] };
};

/**
 * Breaks the video connections of a monitor opened with `recordCaptures`. The camera notices only that
 * nothing comes back any more, as when the network fails.
 */
export async function breakVideoConnections(monitor: Page): Promise<void> {
	await monitor.evaluate(() => {
		(window as unknown as ConnectingWindow).captures.connections.forEach(
			(connection) => connection.close(),
		);
	});
}

/**
 * How many video connections a camera opened with `recordCaptures` has started since it was loaded.
 * Exactly one of them has to be up.
 */
export async function expectVideoConnections(
	camera: Page,
	started: number,
): Promise<void> {
	await expect
		.poll(
			() =>
				camera.evaluate(() => {
					const { connections } = (window as unknown as ConnectingWindow)
						.captures;
					const up = connections.filter(
						({ connectionState }) => connectionState === 'connected',
					);
					return { started: connections.length, up: up.length };
				}),
			// A camera waits a while for a connection to recover before it starts a new one.
			{ timeout: 30_000 },
		)
		.toEqual({ started, up: 1 });
}

/** Of all video connections a device opened with `recordCaptures` has made, just one is not closed. */
export async function expectOneOpenVideoConnection(page: Page): Promise<void> {
	await expect
		.poll(() =>
			page.evaluate(
				() =>
					(window as unknown as ConnectingWindow).captures.connections.filter(
						({ signalingState }) => signalingState !== 'closed',
					).length,
			),
		)
		.toBe(1);
}

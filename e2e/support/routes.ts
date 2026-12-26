import type { BrowserContext, Page } from '@playwright/test';

/**
 * Makes the browser name these addresses as its own, in addition to its real ones or instead of them. What
 * follows an address after a space or a line ending is named with it.
 */
export function claimAddresses(
	addresses: string[],
	{ only = false } = {},
): (context: BrowserContext) => Promise<void> {
	return async (context) => {
		await context.addInitScript(
			({ addresses, only }) => {
				const original = RTCPeerConnection.prototype.addEventListener;
				RTCPeerConnection.prototype.addEventListener = function (
					this: RTCPeerConnection,
					type: string,
					listener: EventListenerOrEventListenerObject,
				): void {
					if (type !== 'icecandidate') {
						original.call(this, type, listener);
						return;
					}
					const tell = listener as (event: unknown) => void;
					original.call(this, type, (event) => {
						const { candidate } = event as RTCPeerConnectionIceEvent;
						if (candidate && candidate.candidate !== '') {
							for (const address of addresses) {
								const parts = candidate.candidate.split(' ');
								parts[4] = address;
								tell({
									candidate: {
										...candidate.toJSON(),
										// A browser itself would not write some of them like this.
										candidate: parts.join(' '),
									},
								});
							}
							if (only) {
								return;
							}
						}
						tell(event);
					});
				} as typeof original;
			},
			{ addresses, only },
		);
	};
}

/** What a browser does when the app asks it for the route of a connection. */
export type RouteCheck =
	/** It answers. */
	| 'open'
	/** It does not answer until told otherwise, and then with what was true when it was asked. */
	| 'held'
	/** It fails. */
	| 'failing'
	/** It answers, but knows of no route. */
	| 'unknown'
	/** It answers, but for one part of the connection it knows of no route. */
	| 'partly';

type RoutesWindow = Window & {
	routeCheck: RouteCheck;
	countReceivedBytes: () => Promise<number>;
	videoConnections: () => RTCPeerConnection[];
};

/**
 * Pass as `prepare`: the browser treats questions for the route of its video connections as given, until
 * `setRouteCheck` says otherwise. It also counts what arrives over them, for `receivedBytes`.
 */
export function routeCheck(
	initial: RouteCheck,
): (context: BrowserContext) => Promise<void> {
	return async (context) => {
		await context.addInitScript((initial) => {
			const routes = window as unknown as RoutesWindow;
			routes.routeCheck = initial;
			const { getStats, createDataChannel } = RTCPeerConnection.prototype;

			// The most that each connection has reported, because a closed one reports nothing any more.
			const received = new Map<RTCPeerConnection, number>();
			routes.countReceivedBytes = async (): Promise<number> => {
				for (const connection of received.keys()) {
					const report = (await Reflect.apply(
						getStats,
						connection,
						[],
					)) as RTCStatsReport;
					let bytes = 0;
					report.forEach((entry: { type: string; bytesReceived?: number }) => {
						if (entry.type === 'inbound-rtp') {
							bytes += entry.bytesReceived ?? 0;
						}
					});
					received.set(connection, Math.max(bytes, received.get(connection)!));
				}
				return [...received.values()].reduce((sum, bytes) => sum + bytes, 0);
			};
			setInterval(() => void routes.countReceivedBytes(), 200);
			routes.videoConnections = (): RTCPeerConnection[] => [...received.keys()];

			// The app opens a channel on every connection it makes.
			RTCPeerConnection.prototype.createDataChannel = function (
				this: RTCPeerConnection,
				...parameters: Parameters<typeof createDataChannel>
			): RTCDataChannel {
				received.set(this, 0);
				return Reflect.apply(createDataChannel, this, parameters);
			};
			RTCPeerConnection.prototype.getStats = async function (
				this: RTCPeerConnection,
				...parameters: Parameters<typeof getStats>
			): Promise<RTCStatsReport> {
				const asked = routes.routeCheck;
				if (asked === 'failing') {
					throw new DOMException('No statistics.', 'OperationError');
				}
				if (asked === 'unknown') {
					return new Map() as unknown as RTCStatsReport;
				}
				const report = (await Reflect.apply(
					getStats,
					this,
					parameters,
				)) as RTCStatsReport;
				if (asked === 'partly') {
					const entries = new Map<string, unknown>();
					report.forEach((entry: { id: string }) =>
						entries.set(entry.id, entry),
					);
					entries.set('another', { id: 'another', type: 'transport' });
					return entries as unknown as RTCStatsReport;
				}
				while (asked === 'held' && routes.routeCheck === 'held') {
					await new Promise((resolve) => setTimeout(resolve, 20));
				}
				return report;
			};
		}, initial);
	};
}

export function setRouteCheck(page: Page, to: RouteCheck): Promise<void> {
	return page.evaluate((to) => {
		(window as unknown as RoutesWindow).routeCheck = to;
	}, to);
}

/** How much picture and sound has arrived so far at a page that was prepared with `routeCheck`. */
export function receivedBytes(page: Page): Promise<number> {
	return page.evaluate(() =>
		(window as unknown as RoutesWindow).countReceivedBytes(),
	);
}

/** How many video connections a page that was prepared with `routeCheck` has made so far. */
export function videoConnections(page: Page): Promise<number> {
	return page.evaluate(
		() => (window as unknown as RoutesWindow).videoConnections().length,
	);
}

/**
 * Tells a page that was prepared with `routeCheck` that its video connections have taken another route, as
 * the browser would, and in the same moment changes what the browser says about the route, if asked to.
 * Reports whether every part of the connections had something to tell it through.
 */
export function announceRouteChange(
	page: Page,
	then?: RouteCheck,
): Promise<{ dataChannel: boolean; receivers: boolean }> {
	return page.evaluate((then) => {
		const routes = window as unknown as RoutesWindow;
		const connections = routes
			.videoConnections()
			.filter(({ connectionState }) => connectionState === 'connected');
		const ofDataChannels = connections.map(
			({ sctp }) => sctp?.transport.iceTransport,
		);
		const ofReceivers = connections
			.flatMap((connection) => connection.getTransceivers())
			// The ones that were agreed on; the others carry nothing and have no transport.
			.filter(({ mid }) => mid !== null)
			.map(({ receiver }) => receiver.transport?.iceTransport);
		new Set([...ofDataChannels, ...ofReceivers]).forEach((transport) =>
			transport?.dispatchEvent(new Event('selectedcandidatepairchange')),
		);
		routes.routeCheck = then ?? routes.routeCheck;
		return {
			dataChannel: connections.length > 0 && ofDataChannels.every(Boolean),
			receivers: ofReceivers.length > 0 && ofReceivers.every(Boolean),
		};
	}, then);
}

type Step = {
	/** Milliseconds from now. */
	after: number;
	/** What the browser says about the route from then on. */
	routeCheck?: RouteCheck;
	/** Makes the app believe that its video connections are in this state. `connected` ends that. */
	state?: 'connected' | 'disconnected';
	/** Tells the app that the route has changed, as `announceRouteChange` does. */
	announce?: boolean;
};

type Seen = {
	/** The connection stopped showing as established. */
	gone: boolean;
	/** It showed as established again after that. */
	back: boolean;
	/** After how many milliseconds the app said that it can't be sure of the network, if it did. */
	noticeAt: number | null;
};

/**
 * Plays the steps out on a page that was prepared with `routeCheck`, timed by the page itself, and watches
 * what the page shows meanwhile, see `seenOn`.
 */
export function playOut(page: Page, steps: Step[]): Promise<void> {
	return page.evaluate((steps) => {
		const routes = window as unknown as RoutesWindow;
		const start = performance.now();
		const seen: Seen = { gone: false, back: false, noticeAt: null };
		Object.assign(window, { seen });
		setInterval(() => {
			const isShown = Boolean(
				document.querySelector('[data-testid="connection-connected"]'),
			);
			seen.gone ||= !isShown;
			seen.back ||= seen.gone && isShown;
			if (document.querySelector('[data-testid="not-at-home"]')) {
				seen.noticeAt ??= performance.now() - start;
			}
		}, 10);

		for (const { after, routeCheck, state, announce } of steps) {
			setTimeout(() => {
				routes.routeCheck = routeCheck ?? routes.routeCheck;
				const connections = routes
					.videoConnections()
					.filter(({ signalingState }) => signalingState !== 'closed');
				for (const connection of connections) {
					if (state === 'connected') {
						Reflect.deleteProperty(connection, 'connectionState');
					} else if (state) {
						Object.defineProperty(connection, 'connectionState', {
							configurable: true,
							get: () => state,
						});
					}
					if (state) {
						connection.dispatchEvent(new Event('connectionstatechange'));
					}
					if (announce) {
						connection.sctp?.transport.iceTransport?.dispatchEvent(
							new Event('selectedcandidatepairchange'),
						);
					}
				}
			}, after);
		}
	}, steps);
}

/** What a page showed since `playOut`. */
export function seenOn(page: Page): Promise<Seen> {
	return page.evaluate(() => (window as unknown as { seen: Seen }).seen);
}

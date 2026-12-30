/* eslint-disable @typescript-eslint/explicit-function-return-type -- plain JavaScript has none */
import { lookup } from 'node:dns/promises';
import { chromium, firefox } from '@playwright/test';
const types = { chromium, firefox };
const connect = (host, t) =>
	types[t].connect(`ws://${host}:${t === 'firefox' ? 4001 : 4000}/b`);
async function device(host, t, granted, role) {
	const browser = await connect(host, t);
	const ctx = await browser.newContext(
		t === 'chromium' && granted
			? { permissions: ['camera', 'microphone'] }
			: {},
	);
	const page = await ctx.newPage();
	await page.route('https://yuzu.test/', (r) =>
		r.fulfill({ contentType: 'text/html', body: '<p>x' }),
	);
	await page.goto('https://yuzu.test/');
	await page.evaluate(
		async ({ granted, role }) => {
			if (granted === true)
				window.stream = await navigator.mediaDevices.getUserMedia({
					video: true,
					audio: true,
				});
			const pc = (window.pc = new RTCPeerConnection());
			window.out = [];
			window.added = [];
			pc.onicecandidate = ({ candidate }) =>
				candidate?.candidate && window.out.push(candidate.toJSON());
			pc.createDataChannel('d', { negotiated: true, id: 0 });
			if (role === 'cam')
				for (const k of ['video', 'audio'])
					pc.addTransceiver(k, { direction: 'sendonly' });
			window.look = async () => {
				const all = {};
				(await pc.getStats()).forEach((e) => (all[e.id] = e));
				const list = Object.values(all);
				const tr = list.find((e) => e.type === 'transport');
				const pairs = list.filter(
					(e) =>
						e.type === 'candidate-pair' &&
						(e.selected || e.id === tr?.selectedCandidatePairId),
				);
				const end = (c) => c && { t: c.candidateType, a: c.address ?? null };
				return {
					state: pc.connectionState,
					routes: pairs.map((p) => [
						end(all[p.localCandidateId]),
						end(all[p.remoteCandidateId]),
					]),
				};
			};
		},
		{ granted, role },
	);
	return { browser, page };
}

// A changed monitor: it names no address to the camera, and sends to
// the camera's public address, as from the internet through a router without a firewall.
const { address } = await lookup('cam', { family: 6 });
for (const [t, capturing] of [
	['firefox', true],
	['firefox', false],
	['chromium', true],
	['chromium', 'permission only'],
	['chromium', false],
]) {
	const c = await device('cam', t, capturing, 'cam');
	const m = await device('mon', 'chromium', false, 'mon');
	const offer = await c.page.evaluate(async () => {
		const o = await pc.createOffer();
		await pc.setLocalDescription(o);
		return { type: o.type, sdp: o.sdp };
	});
	const answer = await m.page.evaluate(async (o) => {
		await pc.setRemoteDescription(o);
		const a = await pc.createAnswer();
		await pc.setLocalDescription(a);
		return { type: a.type, sdp: a.sdp };
	}, offer);
	await c.page.evaluate((a) => pc.setRemoteDescription(a), answer);
	await new Promise((r) => setTimeout(r, 1500));
	const named = await c.page.evaluate(() => out);
	for (const n of named) {
		const p = n.candidate.split(' ');
		if (p[2].toLowerCase() !== 'udp') continue;
		p[4] = address;
		await m.page.evaluate((n) => pc.addIceCandidate(n), {
			...n,
			candidate: p.join(' '),
		});
	}
	await new Promise((r) => setTimeout(r, 2500));
	console.log(
		JSON.stringify({
			camera: t,
			capturing,
			camNamed: [...new Set(named.map((n) => n.candidate.split(' ')[4]))],
			seenByCamera: await c.page.evaluate(() => look()),
		}),
	);
	await c.browser.close();
	await m.browser.close();
}

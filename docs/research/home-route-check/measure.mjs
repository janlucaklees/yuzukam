/* eslint-disable @typescript-eslint/explicit-function-return-type -- plain JavaScript has none */
// Arguments: <label> <runs> <cam browser> <mon browser> <mon permission 0|1> <mode>
// mode, with `+jitter` for delays as over a server: base | silent (camera names nothing) | hold:<ms> (monitor gets the camera's addresses later)
import { chromium, firefox } from '@playwright/test';
const [label, runs, cam, mon, perm, mode] = process.argv.slice(2);
const types = { chromium, firefox };
const PRIVATE =
	/^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|169\.254\.|f[cd]|fe[89ab]|127\.)|\.local$/i;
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
			if (granted)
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
const proof = (s) =>
	s.routes.length > 0 &&
	s.routes.every(
		([own, other]) =>
			own?.t === 'host' &&
			other?.t === 'host' &&
			(!other.a || PRIVATE.test(other.a)),
	);
for (let i = 0; i < +runs; i++) {
	const c = await device('cam', cam, true, 'cam'),
		m = await device('mon', mon, perm === '1', 'mon');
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
	const start = Date.now(),
		sent = { c: 0, m: 0 },
		told = { c: [], m: [] };
	const late = mode.endsWith('+jitter')
		? { c: Math.random() * 200, m: Math.random() * 200 }
		: { c: 0, m: 0 };
	const hold = mode.startsWith('hold') ? +parseInt(mode.split(':')[1]) : 0;
	let camLost, connectedAt, provenCam, provenMon, last;
	while (Date.now() - start < 9000) {
		for (const [from, to, k] of [
			[c, m, 'c'],
			[m, c, 'm'],
		]) {
			if (Date.now() - start < late[k]) continue;
			if (k === 'c' && (mode.startsWith('silent') || Date.now() - start < hold))
				continue;
			const fresh = await from.page.evaluate((n) => out.slice(n), sent[k]);
			sent[k] += fresh.length;
			for (const f of fresh) {
				const a = f.candidate.split(' ')[4];
				told[k].push(a);
				if (PRIVATE.test(a))
					await to.page.evaluate((f) => {
						const t = performance.now();
						pc.addIceCandidate(f).then(
							() => added.push(Math.round(performance.now() - t)),
							(e) => added.push(String(e)),
						);
					}, f);
			}
		}
		last = {
			cam: await c.page.evaluate(() => look()),
			mon: await m.page.evaluate(() => look()),
		};
		const t = Date.now() - start;
		if (last.cam.state === 'connected' && last.mon.state === 'connected')
			connectedAt ??= t;
		if (last.cam.state === 'connected' && proof(last.cam)) provenCam ??= t;
		else if (provenCam !== undefined) camLost ??= t;
		if (last.mon.state === 'connected' && proof(last.mon)) provenMon ??= t;
		if (
			connectedAt !== undefined &&
			// Long enough to see what becomes of the connection once the monitor is told.
			t > (hold && hold + 5000) &&
			(t > connectedAt + 5500 ||
				(provenCam !== undefined && provenMon !== undefined) ||
				((provenCam ?? provenMon) !== undefined && t > connectedAt + 1200))
		)
			break;
		await new Promise((r) => setTimeout(r, 50));
	}
	console.log(
		JSON.stringify({
			label,
			cam,
			mon,
			perm,
			mode,
			i,
			late,
			connectedAt,
			provenCam,
			provenMon,
			camLost,
			last,
			told,
			camAdded: await c.page.evaluate(() => added),
			monAdded: await m.page.evaluate(() => added),
		}),
	);
	await c.browser.close();
	await m.browser.close();
}

/* eslint-disable -- kept as it was when it recorded the results next to it, not part of the app */
// One device. Signaling goes through files, so that it works between networks that don't reach each other.
const fs = require('fs'),
	http = require('http'),
	{ chromium, firefox } = require('/e2e/node_modules/@playwright/test');
const [, , role, browserName, dir, seconds] = process.argv,
	camera = role === 'camera',
	other = camera ? 'monitor' : 'camera';
const out = `${dir}/${role}.jsonl`,
	box = (r) => `${dir}/${r}.box`;
(async () => {
	http
		.createServer((q, s) => {
			s.setHeader('content-type', 'text/html');
			s.end('<body>');
		})
		.listen(3000);
	const b =
		browserName === 'chromium'
			? await chromium.launch({
					channel: 'chromium',
					args: camera
						? [
								'--use-fake-device-for-media-stream',
								'--use-fake-ui-for-media-stream',
							]
						: [],
				})
			: await firefox.launch({
					firefoxUserPrefs: camera
						? {
								'media.navigator.streams.fake': true,
								'media.navigator.permission.disabled': true,
							}
						: { 'media.peerconnection.ice.obfuscate_host_addresses': true },
				});
	const p = await (await b.newContext()).newPage();
	await p.exposeFunction('send', (m) =>
		fs.appendFileSync(box(other), JSON.stringify(m) + '\n'),
	);
	let read = 0;
	await p.exposeFunction('receive', () => {
		const l = fs.existsSync(box(role))
			? fs.readFileSync(box(role), 'utf8').split('\n').filter(Boolean)
			: [];
		const n = l.slice(read).map((x) => JSON.parse(x));
		read = l.length;
		return n;
	});
	await p.exposeFunction('log', (m) =>
		fs.appendFileSync(out, JSON.stringify(m) + '\n'),
	);
	await p.goto('http://localhost:3000');
	fs.writeFileSync(`${dir}/${role}.ready`, '');
	while (!fs.existsSync(`${dir}/${other}.ready`))
		await new Promise((r) => setTimeout(r, 50));
	await p.evaluate(
		async ({ camera, seconds }) => {
			const t0 = performance.now(),
				t = () => Math.round(performance.now() - t0) / 1000,
				note = (k, v) => log({ t: t(), k, v });
			const c = new RTCPeerConnection();
			c.onicecandidate = (e) => {
				if (e.candidate) {
					note('own', e.candidate.candidate);
					send({ c: e.candidate.toJSON() });
				} else note('own', '(end)');
			};
			for (const n of [
				'iceconnectionstatechange',
				'connectionstatechange',
				'icegatheringstatechange',
			])
				c.addEventListener(n, () =>
					note(
						n,
						[c.iceConnectionState, c.connectionState, c.iceGatheringState].join(
							' ',
						),
					),
				);
			c.onicecandidateerror = (e) => note('candidateerror', e.errorText);
			c.createDataChannel('x', { negotiated: true, id: 0 });
			if (camera) {
				const s = await navigator.mediaDevices.getUserMedia({ video: true });
				s.getTracks().forEach((x) => c.addTrack(x, s));
				await c.setLocalDescription();
				send({ d: c.localDescription.toJSON() });
			}
			let wait = [],
				last = '';
			while (t() < seconds) {
				for (const m of await receive()) {
					if (m.d) {
						await c.setRemoteDescription({
							type: m.d.type,
							sdp: m.d.sdp.replace(/a=candidate.*\r\n/g, ''),
						});
						note('description', m.d.type);
						if (!camera) {
							await c.setLocalDescription();
							send({ d: c.localDescription.toJSON() });
						}
						for (const x of wait)
							await c.addIceCandidate(x).then(
								() => note('added', x.candidate),
								(e) => note('refused', x.candidate + ' ' + e),
							);
						wait = [];
					} else if (!c.remoteDescription) wait.push(m.c);
					else
						await c.addIceCandidate(m.c).then(
							() => note('added', m.c.candidate),
							(e) => note('refused', m.c.candidate + ' ' + e),
						);
				}
				const s = [...(await c.getStats()).values()],
					by = Object.fromEntries(s.map((x) => [x.id, x])),
					d = (x) =>
						x &&
						`${x.candidateType} ${x.address ?? x.ip ?? '?'} ${x.protocol}${x.networkType ? ' ' + x.networkType : ''}`;
				const v = {
					remote: s.filter((x) => x.type === 'remote-candidate').map(d),
					pairs: s
						.filter((x) => x.type === 'candidate-pair')
						.map(
							(x) =>
								`${d(by[x.localCandidateId])} -> ${d(by[x.remoteCandidateId])}: ${x.state} sent=${x.requestsSent > 0} answered=${x.responsesReceived > 0} rtt=${x.currentRoundTripTime !== undefined}`,
						),
				};
				const j = JSON.stringify(v);
				if (j !== last) {
					last = j;
					note('stats', v);
				}
				await new Promise((r) => setTimeout(r, 200));
			}
			note('end', [c.iceConnectionState, c.connectionState].join(' '));
		},
		{ camera, seconds: +seconds },
	);
	await b.close();
	process.exit(0);
})().catch((e) => {
	fs.appendFileSync(out, JSON.stringify({ k: 'error', v: String(e) }) + '\n');
	process.exit(1);
});

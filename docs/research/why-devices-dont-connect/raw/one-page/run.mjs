/* eslint-disable -- kept as it was when it recorded the results next to it, not part of the app */
import { createRequire } from 'module';
const pw = createRequire('/w/')('playwright-core');
const which = process.argv[2];
const page_fn = async ({ kind, secs }) => {
	const a = new RTCPeerConnection(),
		b = new RTCPeerConnection();
	const log = [];
	const t0 = performance.now();
	const T = () => ((performance.now() - t0) / 1000).toFixed(1);
	const cands = [];
	for (const [n, p] of [
		['A', a],
		['B', b],
	]) {
		p.oniceconnectionstatechange = () =>
			log.push(`${T()} ${n} ice=${p.iceConnectionState}`);
		p.onconnectionstatechange = () =>
			log.push(`${T()} ${n} conn=${p.connectionState}`);
		p.onicegatheringstatechange = () =>
			log.push(`${T()} ${n} gather=${p.iceGatheringState}`);
		p.onicecandidateerror = (e) =>
			log.push(`${T()} ${n} candidateerror ${e.errorCode}`);
		p.onicecandidate = (e) => {
			cands.push(n + ' ' + (e.candidate ? e.candidate.candidate : 'null'));
			if (kind === 'real' && e.candidate)
				(p === a ? b : a)
					.addIceCandidate(e.candidate)
					.catch((x) => log.push('add ' + x));
		};
	}
	a.createDataChannel('x', { negotiated: true, id: 0 });
	b.createDataChannel('x', { negotiated: true, id: 0 });
	a.addTransceiver('video', { direction: 'recvonly' });
	const strip = (d) => ({
		type: d.type,
		sdp: d.sdp
			.replace(/a=candidate.*\r\n/g, '')
			.replace(/a=end-of-candidates\r\n/g, ''),
	});
	await a.setLocalDescription(await a.createOffer());
	await b.setRemoteDescription(strip(a.localDescription));
	await b.setLocalDescription(await b.createAnswer());
	await a.setRemoteDescription(strip(b.localDescription));
	const addr = kind.startsWith('ip')
		? '10.255.255.1'
		: kind.startsWith('mdns')
			? 'aaaaaaaa-1111-4222-8333-bbbbbbbbbbbb.local'
			: null;
	for (const p of [a, b]) {
		if (addr)
			await p
				.addIceCandidate({
					candidate: `candidate:1 1 udp 2122260223 ${addr} 50000 typ host`,
					sdpMLineIndex: 0,
				})
				.then(
					() => log.push(`${T()} add ok`),
					(e) => log.push(`${T()} add REJECT ${e}`),
				);
		if (kind.endsWith('-end'))
			await p.addIceCandidate({ candidate: '', sdpMLineIndex: 0 }).then(
				() => log.push(`${T()} end ok`),
				(e) => log.push('end ' + e),
			);
	}
	const snaps = {};
	let last = '';
	for (let s = 0; s < secs; s++) {
		await new Promise((r) => setTimeout(r, 1000));
		const st = [...(await a.getStats()).values()];
		const pr = st
			.filter((x) => x.type === 'candidate-pair')
			.map(
				(x) =>
					`${x.state} sent=${x.requestsSent} recv=${x.responsesReceived} rtt=${x.currentRoundTripTime}`,
			);
		const rc = st.filter((x) => x.type === 'remote-candidate').length;
		const key = JSON.stringify([pr.map((p) => p.split(' ')[0]), rc]);
		if (key !== last || [5, 14, 15].includes(s)) {
			snaps[T()] = { pr: pr.slice(0, 4), n: pr.length, rc };
			last = key;
		}
	}
	const sdpc = a.localDescription.sdp
		.split('\r\n')
		.filter((l) => /^(c=|a=candidate)/.test(l))
		.slice(0, 6);
	return {
		kind,
		log,
		snaps,
		cands: cands.slice(0, 6),
		sdpc,
		end: [a.iceConnectionState, a.connectionState],
	};
};
const br = await pw[which].launch();
console.log('#', which, br.version());
const kinds = ['real', 'ip', 'mdns', 'none', 'ip-end', 'mdns-end', 'none-end'];
const out = await Promise.all(
	kinds.map(async (kind) => {
		const pg = await br.newPage();
		await pg.goto('http://localhost:8099/');
		return pg
			.evaluate(page_fn, { kind, secs: kind === 'real' ? 6 : 75 })
			.catch((e) => ({ kind, err: String(e).slice(0, 300) }));
	}),
);
for (const o of out) console.log(JSON.stringify(o, null, 1));
await br.close();
process.exit(0);

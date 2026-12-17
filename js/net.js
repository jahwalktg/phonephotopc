/* 두 기기 잇기: ① 기기끼리 바로(WebRTC, 같은 와이파이 권장) → 안 되면 폰에서 물어보고 ② 잠근 채 중계. 열쇠는 QR(# 뒤)에만 있고 서버로 가지 않는다 */
const Net = (() => {
  const te = new TextEncoder(), td = new TextDecoder(), ICE = [{ urls: 'stun:stun.l.google.com:19302' }], sleep = t => new Promise(r => setTimeout(r, t));
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const seal = (u, k) => { const n = nacl.randomBytes(24), c = nacl.secretbox(u, n, k), o = new Uint8Array(24 + c.length); o.set(n); o.set(c, 24); return o; };
  const open = (u, k) => { const r = nacl.secretbox.open(u.subarray(24), u.subarray(0, 24), k); if (!r) throw new Error('lock'); return r; };
  const digits = (a, b) => { const h = nacl.hash(te.encode(a + '|' + b)); return String(((h[0] << 8 | h[1]) % 90) + 10); };
  /* 두 기기의 바깥 주소(IPv4)를 견줌: same 같은 인터넷 · diff 다른 인터넷(LTE 등) · '' 모름 */
  const outer = s => new Set([...s.matchAll(/a=candidate:\S+ \d+ \S+ \d+ (\d+\.\d+\.\d+\.\d+) \d+ typ srflx/g)].map(m => m[1]));
  const where = (a, b) => { const x = outer(a), y = outer(b); return !x.size || !y.size ? '' : [...x].some(i => y.has(i)) ? 'same' : 'diff'; };
  /* 주소 모으기: 바깥 주소(IPv4)를 얻으면 0.3초만 더 보고 끝냄(아이폰은 다 모았다는 신호가 늦을 수 있다), 못 얻으면 3초까지 */
  const gathered = pc => new Promise(ok => {
    let g; const t = setTimeout(() => end(), 3000), end = () => { clearTimeout(t); clearTimeout(g); ok(); };
    const look = () => { if (pc.iceGatheringState === 'complete') end(); else if (!g && outer(pc.localDescription?.sdp || '').size) g = setTimeout(end, 300); };
    pc.addEventListener('icegatheringstatechange', look); pc.addEventListener('icecandidate', look); look();
  });

  /* 이어진 통로: send(글|바이트) · onmsg · onclose · chunk · kind */
  function direct(pc, dc) {
    const P = { kind: 'direct', chunk: 60000, onmsg: null, onclose: null, dead: false }; let t;
    const die = () => { if (P.dead) return; P.dead = true; clearTimeout(t); pc.close(); P.onclose?.(); };
    dc.binaryType = 'arraybuffer'; dc.bufferedAmountLowThreshold = 1 << 20;
    dc.onmessage = e => P.onmsg?.(typeof e.data === 'string' ? e.data : new Uint8Array(e.data)); dc.onclose = die;
    pc.onconnectionstatechange = () => { clearTimeout(t); if (pc.connectionState === 'failed') die(); else if (pc.connectionState === 'disconnected') t = setTimeout(die, 12000); };
    P.send = async d => {
      if (P.dead) throw new Error('closed');
      if (dc.bufferedAmount > 4 << 20) await new Promise(ok => { const f = () => { clearInterval(i); dc.removeEventListener('bufferedamountlow', f); ok(); }, i = setInterval(() => P.dead && f(), 500); dc.addEventListener('bufferedamountlow', f); });
      if (P.dead) throw new Error('closed'); dc.send(d);
    };
    P.close = die;
    P.path = async () => { let L, R; const s = await pc.getStats(); s.forEach(x => { if (x.type === 'candidate-pair' && x.state === 'succeeded' && (x.nominated || x.selected)) { L = s.get(x.localCandidateId); R = s.get(x.remoteCandidateId); } }); return L && R ? (L.candidateType === 'host' && R.candidateType === 'host' ? '같은 네트워크에서 바로' : '인터넷을 지나 기기끼리 바로') + ` (${L.candidateType}/${R.candidateType})` : '기기끼리 바로'; };
    return P;
  }
  function relay(id, me, key, S = Sig, at = '') {
    const P = { kind: 'relay', chunk: 480000, onmsg: null, onclose: null, dead: false }, hold = []; let out = 0, got = 0, line = Promise.resolve(), ch = null, cb = null;
    const die = () => { if (P.dead) return; P.dead = true; ch?.stop(); P.onclose?.(); };
    Object.defineProperty(P, 'onmsg', { get: () => cb, set: f => { cb = f; while (cb && hold.length) cb(hold.shift()); } });
    ch = S.chan(id, me, box => {
      const u = open(box, key); if (new DataView(u.buffer, u.byteOffset).getUint32(0) !== got + 1 || u[4] !== (me === 'pc' ? 2 : 1)) throw new Error('lock');
      got++; const b = u.slice(6), m = u[5] ? td.decode(b) : b; cb ? cb(m) : hold.push(m);
    }, die);
    P.send = d => (line = line.then(async () => {
      if (P.dead) throw new Error('closed'); const b = typeof d === 'string' ? te.encode(d) : d, u = new Uint8Array(6 + b.length); new DataView(u.buffer).setUint32(0, ++out); u[4] = me === 'pc' ? 1 : 2; u[5] = typeof d === 'string' ? 1 : 0; u.set(b, 6);
      try { await ch.push(seal(u, key)); } catch (e) { die(); throw e; }
    }));
    P.close = () => { S.close(id); die(); }; P.path = async () => '잠근 채 중계 서버를 거쳐' + (at === 'same' ? ' (이 와이파이가 기기끼리 바로 잇는 것을 막고 있어요)' : '');
    return P;
  }

  /* PC: QR을 만들고 폰을 기다림 */
  async function host({ base, test, flag = '', onqr, onclaim, onready, onexpire }) {
    const key = nacl.randomBytes(32), id = b64(nacl.randomBytes(16)), pc = new RTCPeerConnection({ iceServers: ICE }), dc = pc.createDataChannel('photo'); let stop = false, done = false;
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); const offer = pc.localDescription.sdp;
    const ttl = await Sig.create(id, b64(seal(te.encode(offer), key))); if (stop) return;
    onqr(`${base}#${id}.${b64(key)}${flag && '.' + flag}`, ttl); let answer = '', claimed = false, off = null;
    const fin = (kind) => { if (done || stop) return; done = true; off?.(); const P = kind === 'direct' ? direct(pc, dc) : relay(id, 'pc', key, Sig, where(offer, answer)); if (kind !== 'direct') pc.close(); if (!test) Sig.count(kind, 1); if (kind === 'direct') Sig.direct(id, 'pc'); onready(P, digits(offer, answer)); };
    dc.binaryType = 'arraybuffer'; dc.onmessage = () => fin('direct'); // 폰이 첫 인사를 보낸 길만 따른다(두 길이 엇갈리지 않게)
    off = Sig.watch(id, async r => {
      if (done || stop) return; if (r.claimed && !claimed) { claimed = true; onclaim(); }
      if (r.answer && !answer) { answer = td.decode(open(un(r.answer), key)); await pc.setRemoteDescription({ type: 'answer', sdp: answer }); }
      if (r.relay && answer) fin('relay');
    }, () => { if (done || stop) return; stop = true; pc.close(); onexpire(claimed); });
    return { cancel() { if (done) return; stop = true; off(); pc.close(); Sig.close(id); } };
  }
  /* 폰: QR 주소로 들어옴 */
  async function join(hash, { force, onask, S = Sig }) {
    const [id, k, flag = ''] = hash.replace(/^#/, '').split('.'); const key = un(k || ''); if (key.length !== 32) throw new Error('key');
    const offer = td.decode(open(un(await S.claim(id)), key));
    const pc = new RTCPeerConnection({ iceServers: ICE }), ch = new Promise(ok => { pc.ondatachannel = e => { const d = e.channel; d.readyState === 'open' ? ok(d) : d.onopen = () => ok(d); }; });
    await pc.setRemoteDescription({ type: 'offer', sdp: offer }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
    const answer = pc.localDescription.sdp; if (force) pc.close(); await S.answer(id, b64(seal(te.encode(answer), key))); const num = digits(offer, answer);
    const dc = force ? null : await Promise.race([ch, sleep(where(offer, answer) === 'same' ? 4000 : 10000), new Promise(no => { pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') no(null); }; })]);
    if (dc) { S.direct(id, 'ph'); return { pipe: direct(pc, dc), num, flag }; }
    // 안 이어지면: 같은 인터넷인데 막힌 것이면 바로 중계로, 아니면 폰에서 물어본다(d = 이번 달 중계 쉼)
    pc.close(); const at = where(offer, answer); if (!force && (flag === 'd' || !await onask(at, () => S.close(id)))) { S.close(id); throw Object.assign(new Error('nodirect'), { code: flag === 'd' ? 'd' : 'w', at }); }
    await S.relay(id); return { pipe: relay(id, 'ph', key, S, at), num, flag };
  }
  /* 점검: 밖에서 보이는 주소를 얻는가(= 다른 망과 바로 이을 수 있는가) */
  async function probe() { const pc = new RTCPeerConnection({ iceServers: ICE }); let hit = false; pc.onicecandidate = e => { if (e.candidate && / typ srflx /.test(e.candidate.candidate)) hit = true; }; pc.createDataChannel('x'); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); pc.close(); return hit; }
  /* 점검: 이 화면 안에서 두 끝을 만들어 잠근 가상 자료 1MB를 중계로 보내 본다. 걸린 초, 실패면 0 */
  async function loop() {
    let H, A, B; const S = mkSig('loop' + Date.now()); try {
      return await Promise.race([sleep(25000).then(() => 0), (async () => {
        const ready = new Promise((ok, no) => { host({ base: '', test: true, onqr: async u => { try { B = (await join(u.slice(u.indexOf('#')), { force: true, S })).pipe; } catch (e) { no(e); } }, onclaim() { }, onready: ok, onexpire: no }).then(h => { H = h; }, no); });
        A = await ready; while (!B) await sleep(50); const n = 1 << 20, d = nacl.randomBytes(n), t = performance.now(); let got = 0, good = true;
        const end = new Promise(ok => { A.onmsg = m => { for (let i = 0; i < m.length; i += 997) if (m[i] !== d[got + i]) good = false; got += m.length; if (got >= n) ok(); }; });
        for (let o = 0; o < n; o += B.chunk) await B.send(d.subarray(o, o + B.chunk)); await end; return good && got === n ? Math.max(.1, (performance.now() - t) / 1000) : 0;
      })()]);
    } catch (e) { console.warn('loop', e); return 0; } finally { Sig.count('mb', 1); H?.cancel(); A?.close(); await sleep(300); S.end(); }
  }
  return { host, join, probe, loop, where };
})();

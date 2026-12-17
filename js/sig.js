/* 연결 서버: Firebase 실시간 DB. r/{방}/ 에 잠근 연결 정보와(막힐 때만) 잠근 사진 조각이 잠깐 놓였다가 지워진다 */
const mkSig = name => {
  const app = name ? firebase.initializeApp(FBCFG, name) : firebase.initializeApp(FBCFG), db = app.database(), T = firebase.database.ServerValue.TIMESTAMP, room = id => db.ref('r/' + id), other = s => s === 'pc' ? 'ph' : 'pc', TTL = 5 * 60e3;
  const enc = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, dec = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const err = c => Object.assign(new Error('sig'), { code: c }), limit = (p, t = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(err(0)), t))]);
  const pad = n => String(n).padStart(8, '0');
  return {
    base: () => new URL('p/', location.href).href.split('#')[0].split('?')[0],
    count(k, n) { if (n > 0) db.ref(`stat/${Math.floor((Date.now() + 324e5) / 864e5)}/${k}`).set(firebase.database.ServerValue.increment(n)).catch(() => { }); }, // 횟수·용량 합계만
    async stats() { db.goOnline(); const n = new Date(Date.now() + 324e5), a = Math.floor(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), 1) / 864e5), v = (await limit(db.ref('stat').orderByKey().startAt(String(a)).get())).val() || {}; return Object.keys(v).sort().map(k => ({ day: new Date(k * 864e5).toISOString().slice(5, 10).replace('-', '. ') + '.', ...v[k] })); },
    /* 이번 달 중계량(GB, 어림)과 단계: 0 보통 · 1 줄여서 중계(7GB~) · 2 중계 쉼(9GB~). 못 읽으면 보통 */
    async month() { try { const gb = (await this.stats()).reduce((s, r) => s + (r.mb || 0), 0) * 1.35 / 1024; return { gb, lv: gb >= 9 ? 2 : gb >= 7 ? 1 : 0 }; } catch { return { gb: 0, lv: 0 }; } },
    end: () => app.delete().catch(() => { }),
    async ping() { db.goOnline(); const t = performance.now(); try { await limit(db.ref('stat/0').get(), 10000); return Math.round(performance.now() - t); } catch { return null; } },
    async create(id, box) { db.goOnline(); await limit(room(id).update({ born: T, offer: box })); room(id).onDisconnect().remove(); return TTL; },
    watch(id, cb, gone) { // 조각(box)은 듣지 않게 칸마다 따로 듣는다
      const s = {}, offs = []; let on = true, line = Promise.resolve(); const stop = () => { on = false; offs.forEach(f => f()); };
      for (const k of ['born', 'claimed', 'answer', 'relay']) { const r = room(id).child(k), f = r.on('value', v => { if (!on) return; if (k === 'born') { if (v.val() === null) { stop(); gone(); } return; } s[k] = v.val(); line = line.then(() => on && cb({ ...s })).catch(() => { if (on) { stop(); gone(); } }); }); offs.push(() => r.off('value', f)); }
      return stop;
    },
    async claim(id) {
      const v = (await limit(room(id).child('offer').get())).val(); if (!v) throw err(410);
      try { await limit(room(id).child('claimed').set(true)); } catch (e) { throw e.code === 0 ? e : err(409); } return v;
    },
    answer: (id, box) => limit(room(id).child('answer').set(box)), relay: id => limit(room(id).child('relay').set(true)),
    close: id => { room(id).remove().catch(() => { }); },
    direct(id, me) { if (me === 'pc') room(id).remove().catch(() => { }).then(() => room(id).onDisconnect().cancel()).then(() => setTimeout(() => db.goOffline(), 1500)); else db.goOffline(); }, // 바로 이어지면 서버와 끊는다
    chan(id, me, onbox, die) {
      const R = room(id), inbox = R.child('box/' + me), offs = []; let on = true, sent = 0, acked = 0, wake = null, timer = 0;
      const stop = () => { on = false; clearTimeout(timer); offs.forEach(f => f()); wake?.(); }, dead = () => { if (on) { stop(); die(); } }, hear = (r, ev, f) => { const g = r.on(ev, f, dead); offs.push(() => r.off(ev, g)); };
      hear(inbox, 'child_added', v => { if (!on) return; const n = +v.key; try { onbox(dec(v.val())); } catch { return dead(); } R.update({ [`box/${me}/${v.key}`]: null, [`ack/${me}`]: n }).catch(dead); });
      hear(R.child('ack/' + other(me)), 'value', v => { acked = v.val() || 0; wake?.(); });
      hear(R.child('born'), 'value', v => { if (v.val() === null) dead(); });
      if (me === 'ph') hear(db.ref('.info/connected'), 'value', v => { if (v.val()) { R.child('gone').onDisconnect().set(T); R.child('gone').remove().catch(() => { }); } });
      else hear(R.child('gone'), 'value', v => { clearTimeout(timer); if (v.val()) timer = setTimeout(dead, 40000); }); // 폰이 잠깐 끊긴 것은 40초 기다린다
      return { stop, async push(u) { while (on && sent - acked >= 4) await new Promise(r => { wake = r; }); if (!on) throw new Error('closed'); R.child(`box/${other(me)}/${pad(++sent)}`).set(enc(u)).catch(dead); } };
    }
  };
};
const Sig = mkSig();

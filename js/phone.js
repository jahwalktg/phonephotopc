const $ = SD.$, app = document.getElementById('app'), show = (...k) => app.replaceChildren(...k), box = (...k) => $('section', { class: 'box' }, ...k);
const btn = (t, f, c = '') => $('button', { class: 'btn big ' + c, type: 'button', textContent: t, onclick: f }), say = (h, ...p) => show(box($('h1', { textContent: h }), ...p.map(t => typeof t === 'string' ? $('p', { class: 'lead', textContent: t }) : t)));
const CAP = 300 * 1048576; // 중계 한 번에 보낼 수 있는 합계
let flag = '', used = 0, pipe, jpg = false, busy = false, acks = {}, lock; const again = 'PC 화면에서 새 QR을 만들어 다시 찍어 주세요.';
/* 바로 안 이어졌을 때. same = 같은 인터넷인데 와이파이가 막은 것 → 묻지 않고 중계로. 아니면 와이파이를 맞출지 물음 */
const onask = (at, bye) => new Promise(ok => {
  if (at === 'same') { say('다른 길로 잇는 중이에요…', '와이파이는 맞게 연결됐어요. 이 와이파이가 기기끼리 바로 잇는 것을 막고 있어, 사진을 잠가서 중계로 보낼게요.'); return ok(true); }
  addEventListener('pagehide', bye, { once: true }); const pickOne = v => { removeEventListener('pagehide', bye); if (v) say('와이파이 없이 잇는 중이에요…', '이 화면을 켜 두세요.'); ok(v); };
  say(at === 'diff' ? '폰이 PC와 다른 인터넷에 있는 것 같아요' : '같은 와이파이로 잇지 못했어요', (at === 'diff' ? 'LTE·5G이거나 다른 와이파이일 수 있어요. ' : '') + '폰이 PC와 같은 공유기의 와이파이에 연결돼 있는지 봐 주세요. 와이파이로 이으면 더 빠르고, 사진이 서버를 거치지 않아요.',
    $('div', { class: 'row' }, btn('와이파이 연결하고 다시 찍기', () => pickOne(false), 'p'), btn('와이파이 없이 잇기', () => pickOne(true))), $('p', { class: 'hint', textContent: '와이파이가 안 될 때 쓰세요. 사진을 폰에서 잠가 중계 서버로 보내고, PC가 받으면 바로 지워집니다.' }));
});
async function go(hash) {
  if (!hash) return say('QR로 들어와 주세요', again);
  say('PC와 잇는 중이에요…', '보통 몇 초, 길면 10초쯤 걸려요. 이 화면을 켜 두세요.'); let r; history.replaceState(null, '', location.pathname + location.search); // 열쇠를 주소에서 지움
  try { r = await Net.join(hash, { force: new URLSearchParams(location.search).has('relay'), onask }); }
  catch (e) { if (e.code === 'w') return say('와이파이를 맞춘 뒤 다시 찍어 주세요', '폰을 PC와 같은 공유기의 와이파이에 연결하고, ' + again); if (e.code === 'd' && e.at === 'same') return say('이 와이파이에서는 바로 잇지 못해요', '와이파이가 기기끼리 잇는 것을 막고 있고, 이번 달은 중계를 쉬고 있어요. 폰 핫스팟을 켜서 PC를 거기에 연결하면 이을 수 있어요. ' + again); if (e.code === 'd') return say('같은 와이파이가 필요해요', '이번 달은 중계를 쉬고 있어요. 폰을 PC와 같은 공유기의 와이파이에 연결하고, ' + again); return say(e.code === 409 ? '이미 쓴 QR이에요' : e.code === 410 ? '이제 쓸 수 없는 QR이에요' : 'PC와 잇지 못했어요', again); }
  pipe = r.pipe; flag = r.flag; pipe.onclose = () => { pipe = null; for (const k in acks) acks[k](false); say('연결이 끝났어요', '더 보내려면 ' + again); };
  pipe.onmsg = m => { if (typeof m !== 'string') return; const d = JSON.parse(m); if (d.t === 'go') pick(); else if (d.t === 'no') { pipe.onclose = null; pipe.close(); say('PC에서 「아니에요」를 눌렀어요', again); } else if (d.t === 'ok') acks[d.i]?.(true); };
  say('PC에도 이 숫자가 보이나요?', $('div', { class: 'num', textContent: r.num }), '같으면 PC에서 「맞아요」를 눌러 주세요.'); pipe.send('{"t":"hi"}').catch(() => {});
}
go(location.hash);
function pick(msg) {
  const inp = $('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: () => { const a = [...inp.files]; if (a.length) send(a); } });
  const opt = (v, t, s) => $('label', { class: 'opt' }, $('input', { type: 'radio', name: 'k', checked: jpg === v, onchange: () => { jpg = v; } }), $('span', {}, t, $('small', { textContent: s })));
  show(box($('h1', { textContent: msg || '보낼 사진을 골라 주세요' }), inp, slim() ? $('p', { class: 'note', textContent: '이번 달 중계량이 많아 사진을 줄여서(긴 쪽 2000px) 보내요. 원본이 필요하면 폰을 PC와 같은 와이파이에 연결하고 새 QR을 찍어 주세요.' }) : null, $('div', { class: 'row' }, btn(msg ? '사진 더 보내기' : '사진 고르기', () => inp.click(), 'p')),
    ...slim() ? [] : [opt(false, '원본 그대로', '화질·찍은 날짜·위치 정보가 그대로 갑니다'), opt(true, 'JPG로 바꿔서', 'PC에서 안 열릴 때. 날짜·위치 정보는 빠집니다')],
    $('div', { class: 'row' }, $('button', { class: 'btn', type: 'button', textContent: '가상 사진으로 먼저 해 보기', onclick: async () => send(await demo()) }))));
}
async function demo() { const a = []; for (let i = 1; i <= 3; i++) { const c = SD.cv(i === 2 ? 1500 : 2000, i === 2 ? 2000 : 1500), x = SD.x(c), g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, ['#0f6b66', '#c2491d', '#1679d0'][i - 1]); g.addColorStop(1, '#f4e7c3'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.font = 'bold 150px sans-serif'; x.textAlign = 'center'; x.fillText('가상 사진 ' + i, c.width / 2, c.height / 2); a.push(new File([await SD.blob(c, 'image/jpeg', .9)], `가상사진${i}.jpg`, { type: 'image/jpeg' })); } return a; }
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', heif: 'image/heif' };
const slim = () => flag === 's' && pipe?.kind === 'relay';
async function toJpg(f, max = 0) { const u = URL.createObjectURL(f), im = new Image(); im.src = u; try { await im.decode(); const k = max ? Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)) : 1, c = SD.cv(im.naturalWidth * k, im.naturalHeight * k), x = SD.x(c); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return new File([await SD.blob(c, 'image/jpeg', max ? .82 : .92)], SD.base(f.name) + '.jpg', { type: 'image/jpeg' }); } finally { URL.revokeObjectURL(u); } }
async function send(list) {
  if (busy || !pipe) return; busy = true; acks = {}; const bar = $('i'), t = $('p', { class: 'lead', role: 'status' }), P = pipe; let skip = 0, sent = 0, big = false;
  show(box($('h1', { textContent: 'PC로 보내는 중' }), $('div', { class: 'bar' }, bar), t, $('p', { class: 'note', textContent: '다 보낼 때까지 화면을 켜 두고, 다른 앱으로 가지 마세요.' }))); try { lock = await navigator.wakeLock?.request('screen'); } catch { }
  const ok = list.filter(f => f.size && f.size <= 100 * 1048576 && (/^image\//.test(f.type) || TYPES[f.name.split('.').pop().toLowerCase()])).slice(0, 50); skip = list.length - ok.length;
  try {
    for (let i = 0; i < ok.length; i++) {
      let f = ok[i]; t.textContent = `${i + 1}/${ok.length}장`; if (jpg || slim()) try { f = await toJpg(f, slim() ? 2000 : 0); } catch { skip++; continue; } // 못 바꾸면 원본(위치 정보)을 보내지 않고 뺀다
      if (P.kind === 'relay' && used + f.size > CAP) { big = true; skip += ok.length - i; break; } used += f.size;
      const type = /^image\//.test(f.type) ? f.type : TYPES[f.name.split('.').pop().toLowerCase()], got = new Promise(r => { acks[i] = r; });
      await P.send(JSON.stringify({ t: 'f', i, total: ok.length, name: f.name, type, size: f.size }));
      for (let o = 0; o < f.size; o += P.chunk) { await P.send(new Uint8Array(await f.slice(o, o + P.chunk).arrayBuffer())); bar.style.width = (i + Math.min(1, (o + P.chunk) / f.size)) / ok.length * 100 + '%'; }
      await P.send('{"t":"e"}'); if (!await got) throw 0; delete acks[i]; sent++;
    }
    if (sent) await P.send('{"t":"all"}');
    pick((sent ? `${sent}장 다 보냈어요` : '보낼 수 있는 사진이 없어요') + (skip ? ` (${skip}장은 빠짐)` : '')); if (big) SD.toast('중계로는 한 번에 300MB까지 보낼 수 있어요. 나머지는 같은 와이파이에서 보내 주세요.');
  } catch { if (pipe) P.close(); say('보내다가 끊겼어요', `${sent}장까지는 PC에 도착했어요.`, again); }
  busy = false; lock?.release?.().catch(() => {});
}
addEventListener('pagehide', () => pipe?.close());

const $ = SD.$, app = document.getElementById('app'), show = (...k) => app.replaceChildren(...k), box = (...k) => $('section', { class: 'box' }, ...k);
const btn = (t, f, c = '') => $('button', { class: 'btn big ' + c, type: 'button', textContent: t, onclick: f }), say = (h, ...p) => show(box($('h1', { textContent: h }), ...p.map(t => typeof t === 'string' ? $('p', { class: 'lead', textContent: t }) : t)));
let pipe, jpg = false, busy = false, acks = {}, lock; const again = 'PC 화면에서 새 QR을 만들어 다시 찍어 주세요.';
(async () => {
  if (!location.hash) return say('QR로 들어와 주세요', again);
  say('PC와 잇는 중이에요…', '길면 20초쯤 걸려요. 이 화면을 켜 두세요.'); let r; const hash = location.hash; history.replaceState(null, '', location.pathname + location.search); // 열쇠를 주소에서 지움
  try { r = await Net.join(hash, { force: new URLSearchParams(location.search).has('relay'), onstep: t => say(t, '이 화면을 켜 두세요.') }); }
  catch (e) { return say(e.code === 409 ? '이미 쓴 QR이에요' : e.code === 410 ? '이제 쓸 수 없는 QR이에요' : 'PC와 잇지 못했어요', again); }
  pipe = r.pipe; pipe.onclose = () => { pipe = null; for (const k in acks) acks[k](false); say('연결이 끝났어요', '더 보내려면 ' + again); };
  pipe.onmsg = m => { if (typeof m !== 'string') return; const d = JSON.parse(m); if (d.t === 'go') pick(); else if (d.t === 'no') { pipe.onclose = null; pipe.close(); say('PC에서 「아니에요」를 눌렀어요', again); } else if (d.t === 'ok') acks[d.i]?.(true); };
  say('PC에도 이 숫자가 보이나요?', $('div', { class: 'num', textContent: r.num }), '같으면 PC에서 「맞아요」를 눌러 주세요.'); pipe.send('{"t":"hi"}').catch(() => {});
})();
function pick(msg) {
  const inp = $('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: () => { const a = [...inp.files]; if (a.length) send(a); } });
  const opt = (v, t, s) => $('label', { class: 'opt' }, $('input', { type: 'radio', name: 'k', checked: jpg === v, onchange: () => { jpg = v; } }), $('span', {}, t, $('small', { textContent: s })));
  show(box($('h1', { textContent: msg || '보낼 사진을 골라 주세요' }), inp, $('div', { class: 'row' }, btn(msg ? '사진 더 보내기' : '사진 고르기', () => inp.click(), 'p')),
    opt(false, '원본 그대로', '화질·찍은 날짜·위치 정보가 그대로 갑니다'), opt(true, 'JPG로 바꿔서', 'PC에서 안 열릴 때. 날짜·위치 정보는 빠집니다'),
    $('div', { class: 'row' }, $('button', { class: 'btn', type: 'button', textContent: '가상 사진으로 먼저 해 보기', onclick: async () => send(await demo()) }))));
}
async function demo() { const a = []; for (let i = 1; i <= 3; i++) { const c = SD.cv(i === 2 ? 1500 : 2000, i === 2 ? 2000 : 1500), x = SD.x(c), g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, ['#0f6b66', '#c2491d', '#1679d0'][i - 1]); g.addColorStop(1, '#f4e7c3'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.font = 'bold 150px sans-serif'; x.textAlign = 'center'; x.fillText('가상 사진 ' + i, c.width / 2, c.height / 2); a.push(new File([await SD.blob(c, 'image/jpeg', .9)], `가상사진${i}.jpg`, { type: 'image/jpeg' })); } return a; }
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', heif: 'image/heif' };
async function toJpg(f) { const u = URL.createObjectURL(f), im = new Image(); im.src = u; try { await im.decode(); const c = SD.cv(im.naturalWidth, im.naturalHeight), x = SD.x(c); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); return new File([await SD.blob(c, 'image/jpeg', .92)], SD.base(f.name) + '.jpg', { type: 'image/jpeg' }); } finally { URL.revokeObjectURL(u); } }
async function send(list) {
  if (busy || !pipe) return; busy = true; acks = {}; const bar = $('i'), t = $('p', { class: 'lead', role: 'status' }), P = pipe; let skip = 0, sent = 0;
  show(box($('h1', { textContent: 'PC로 보내는 중' }), $('div', { class: 'bar' }, bar), t, $('p', { class: 'note', textContent: '다 보낼 때까지 화면을 켜 두고, 다른 앱으로 가지 마세요.' }))); try { lock = await navigator.wakeLock?.request('screen'); } catch { }
  const ok = list.filter(f => f.size && f.size <= 100 * 1048576 && (/^image\//.test(f.type) || TYPES[f.name.split('.').pop().toLowerCase()])).slice(0, 50); skip = list.length - ok.length;
  try {
    for (let i = 0; i < ok.length; i++) {
      let f = ok[i]; t.textContent = `${i + 1}/${ok.length}장`; if (jpg) try { f = await toJpg(f); } catch { skip++; continue; } // 못 바꾸면 원본(위치 정보)을 보내지 않고 뺀다
      const type = /^image\//.test(f.type) ? f.type : TYPES[f.name.split('.').pop().toLowerCase()], got = new Promise(r => { acks[i] = r; });
      await P.send(JSON.stringify({ t: 'f', i, total: ok.length, name: f.name, type, size: f.size }));
      for (let o = 0; o < f.size; o += P.chunk) { await P.send(new Uint8Array(await f.slice(o, o + P.chunk).arrayBuffer())); bar.style.width = (i + Math.min(1, (o + P.chunk) / f.size)) / ok.length * 100 + '%'; }
      await P.send('{"t":"e"}'); if (!await got) throw 0; delete acks[i]; sent++;
    }
    if (sent) await P.send('{"t":"all"}');
    pick((sent ? `${sent}장 다 보냈어요` : '보낼 수 있는 사진이 없어요') + (skip ? ` (${skip}장은 빠짐)` : ''));
  } catch { if (pipe) P.close(); say('보내다가 끊겼어요', `${sent}장까지는 PC에 도착했어요.`, again); }
  busy = false; lock?.release?.().catch(() => {});
}
addEventListener('pagehide', () => pipe?.close());

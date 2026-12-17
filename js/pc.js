const $ = SD.$, app = document.getElementById('app'), LIM = 100 * 1048576, MAXN = 100;
let files = [], pipe = null, sess = null, timer = 0, netInfo = '', seq = 0;
const show = (...k) => app.replaceChildren(...k), box = (...k) => $('section', { class: 'box' }, ...k);
const btn = (t, f, c = '') => $('button', { class: 'btn ' + c, type: 'button', textContent: t, onclick: f });

const HOW = [['와이파이 맞추기', '폰을 이 PC와 같은 와이파이에 연결하고, PC에서 「폰 사진 받기」를 눌러요.'], ['폰으로 찍기', '폰 카메라로 QR을 찍고 나온 주소를 눌러요.'], ['숫자 맞추기', '두 화면의 숫자가 같으면 PC에서 「맞아요」를 눌러요.'], ['골라서 보내기', '폰에서 사진을 고르면 PC에 나타나요. 원본 저장·용량 줄이기·PDF 중에 고르세요.']];
const more = (t, a, key) => $('details', key ? { open: localStorage.getItem(key) !== '0', ontoggle: e => localStorage.setItem(key, e.target.open ? 1 : 0) } : {}, // key: 처음엔 펼쳐 두고, 접으면 기억
   $('summary', { textContent: t }), $('ul', {}, ...a.map(x => $('li', { textContent: x }))));
function first() {
  show(box($('h1', { textContent: '폰에 있는 사진, 이 PC로 바로 받기' }), $('p', { class: 'lead', textContent: '앱 설치도 로그인도 없습니다. QR을 찍고 사진을 고르면 됩니다.' }),
    $('p', { class: 'tip' }, $('b', { textContent: '폰을 이 PC와 같은 와이파이에 연결해 두세요. ' }), '가장 빠르고, 사진이 서버를 거치지 않습니다. PC가 선으로 연결돼 있어도 같은 공유기면 됩니다. 와이파이가 안 되면 폰 화면에 나오는 「와이파이 없이 잇기」를 누르면 됩니다.'),
    $('div', { class: 'row' }, btn('폰 사진 받기', start, 'p big'), btn('우리 PC에서 되는지 점검', () => { location.hash = 'check'; }, 'big')), files.length ? $('div', { class: 'row' }, btn(`받아 둔 사진 ${files.length}장 보기`, list)) : null),
    $('section', { class: 'how' }, $('h2', { textContent: '이렇게 써요' }), $('ol', {}, ...HOW.map((h, i) => $('li', {}, $('b', {}, $('span', { class: 'n', textContent: i + 1 }), h[0]), $('span', { class: 't', textContent: h[1] })))),
      more('쓰기 전에 알아 두세요', ['이용자·참여자 얼굴이나 서류가 찍힌 사진은 기관의 개인정보 기준에 맞게 다뤄 주세요. 공용 PC라면 다 쓴 뒤 내려받은 파일을 지우세요.', '받은 사진은 이 화면에만 있습니다. 창을 닫으면 사라지니 먼저 저장하세요.', '한 번에 50장, 한 장에 100MB까지입니다. 영상은 보내지 못합니다.', '「원본 그대로」로 보내면 찍은 날짜와 위치 정보도 함께 옵니다. 위치를 빼려면 폰에서 「JPG로 바꿔서」를 고르세요.', 'QR은 한 번만, 5분 동안 쓸 수 있습니다. 다른 사람에게 QR 화면을 찍어 보내지 마세요.'], 'photo.know'),
      more('잘 안 될 때', ['폰에서 사진을 고르거나 보내는 동안 화면을 끄거나 다른 앱으로 가면 끊길 수 있어요. 새 QR로 이어서 보내면 됩니다.', '같은 와이파이여도 기관·손님용 와이파이는 기기끼리 바로 잇는 것을 막아 둔 곳이 있어요. 그때는 저절로 잠근 채 중계로 이어집니다.', '와이파이를 쓸 수 없으면 폰 화면의 「와이파이 없이 잇기」를 누르세요. 한 번에 300MB까지 보낼 수 있어요.', '사진이 PC에서 안 열리면 폰에서 「JPG로 바꿔서」를 골라 다시 보내 주세요.', '계속 안 되면 「우리 PC에서 되는지 점검」을 누르고, 결과를 복사해 전산 담당이나 만든 사람에게 보내 주세요.'])));
}
async function start() {
  sess?.cancel(); clearInterval(timer); const my = ++seq; show(box($('p', { textContent: 'QR을 만드는 중이에요…' })));
  try {
    const { lv } = await Sig.month(); if (my !== seq) return; const flag = ['', 's', 'd'][lv];
    sess = await Net.host({ base: Sig.base(), flag, onqr: (u, ttl) => my === seq && qr(u, ttl, flag), onclaim: () => { if (my !== seq) return; clearInterval(timer); show(box($('h1', { textContent: '폰이 QR을 찍었어요. 잇는 중…' }), $('p', { class: 'lead', textContent: '보통 몇 초, 길면 15초쯤 걸립니다. 와이파이가 다르면 폰에 고르는 화면이 나와요.' }), $('div', { class: 'row' }, btn('그만두기', stop)))); }, onready: (P, num) => my === seq ? ask(P, num) : P.close(), onexpire: c => my === seq && (c ? fail() : over()) });
  } catch (e) { if (my === seq) show(box($('h1', { textContent: '연결 서버에 닿지 않아요' }), $('p', { textContent: '인터넷이 끊겼거나, 기관 보안 설정으로 막혔거나, 지금 쓰는 분이 많을 수 있어요.' }), $('div', { class: 'row' }, btn('다시 하기', start, 'p'), btn('연결 점검', () => { location.hash = 'check'; })))); }
}
const quiet = () => { clearInterval(timer); sess?.cancel(); sess = null; };
const stop = () => { seq++; clearInterval(timer); sess?.cancel(); sess = null; first(); };
const fail = () => { clearInterval(timer); show(box($('h1', { textContent: '와이파이를 맞춘 뒤 다시 이어 주세요' }), $('p', { class: 'lead', textContent: '폰을 이 PC와 같은 공유기의 와이파이에 연결하고 새 QR을 찍어 주세요. 손님용 와이파이는 기기끼리 잇는 것을 막는 곳이 많아요.' }), $('div', { class: 'row' }, btn('새 QR 만들기', start, 'p big')))); };
const over = () => { clearInterval(timer); show(box($('h1', { textContent: 'QR을 쓸 수 있는 시간이 지났어요' }), $('div', { class: 'row' }, btn('새 QR 만들기', start, 'p big')))); };
function qr(url, ttl, flag) {
  const q = qrcode(0, 'M'); q.addData(url); q.make(); const left = $('b'), end = Date.now() + ttl;
  const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); left.textContent = `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`; if (!s) { seq++; sess?.cancel(); over(); } }; timer = setInterval(tick, 1000); tick();
  show(box($('h1', { textContent: '폰 카메라로 QR을 찍어 주세요' }), $('img', { class: 'qr', src: q.createDataURL(6, 12), alt: '폰을 연결하는 QR 코드' }),
    $('p', { class: flag === 'd' ? 'note' : 'tip', textContent: flag === 'd' ? '이번 달 중계량이 한도에 가까워 중계를 쉬고 있어요. 폰을 이 PC와 같은 와이파이에 꼭 연결한 뒤 찍어 주세요.' : '폰이 이 PC와 같은 공유기의 와이파이인지 먼저 봐 주세요.' }),
    $('p', {}, '남은 시간 ', left, ' · 한 번만 쓸 수 있어요'),
    $('div', { class: 'row' }, btn('그만두기', stop))));
}
function ask(P, num) {
  clearInterval(timer); pipe = P; let hi = false; P.onmsg = m => { if (typeof m === 'string' && JSON.parse(m).t === 'hi') hi = true; };
  P.onclose = () => { if (pipe === P) { pipe = null; show(box($('h1', { textContent: '폰과 연결이 끊겼어요' }), $('div', { class: 'row' }, btn('새 QR 만들기', start, 'p big')))); } };
  show(box($('h1', { textContent: '폰에도 같은 숫자가 보이나요?' }), $('div', { class: 'num', textContent: num }), $('p', { class: 'lead', textContent: '다르거나 내 폰에 숫자가 없으면 「아니에요」를 눌러 주세요.' }),
    $('div', { class: 'row' }, btn('맞아요', async () => { receive(P); await P.send('{"t":"go"}').catch(() => {}); }, 'p big'), btn('아니에요', () => { pipe = null; P.send('{"t":"no"}').catch(() => {}).finally(() => setTimeout(() => P.close(), 400)); first(); }, 'big'))));
}
async function receive(P) {
  let cur = null, t0 = 0, bytes = 0, n = 0, total = 0; netInfo = '폰 연결됨'; list(); netInfo = '폰 연결됨 · ' + await P.path(); stat();
  let told = 0; const all = () => total - told, tally = () => { if (P.kind === 'relay' && all() > 0) { Sig.count('mb', Math.ceil(all() / 1048576)); told = total; } }; // 끊겨도 쓴 만큼 센다
  P.onclose = () => { tally(); if (pipe === P) pipe = null; netInfo = cur ? `보내던 중에 끊겼어요. 「${cur.name}」부터 다시 보내 주세요.` : '연결이 끝났어요.' + (files.length ? ' 받은 사진은 그대로 있습니다.' : ''); cur = null; prog(0); list(); };
  P.onmsg = async m => {
    if (typeof m !== 'string') { if (!cur) return; cur.parts.push(m); cur.got += m.length; bytes += m.length; total += m.length; if (cur.got > cur.size) { cur = null; return P.close(); } prog((cur.i + cur.got / cur.size) / cur.total, `${cur.i + 1}/${cur.total}장 받는 중`); return; }
    let d; try { d = JSON.parse(m); } catch { return; }
    if (d.t === 'f') { // 사진 하나 시작
      if (!(d.size > 0 && d.size <= LIM) || !/^image\//.test(d.type) || files.length >= MAXN) return P.close();
      if (!t0) { t0 = performance.now(); bytes = 0; } cur = { i: d.i | 0, total: Math.max(1, d.total | 0), name: SD.safe(String(d.name)).slice(0, 120) || '사진.jpg', type: d.type, size: d.size, got: 0, parts: [] };
    } else if (d.t === 'e' && cur) {
      const c = cur; cur = null; if (c.got !== c.size) return P.close();
      const f = { name: c.name, blob: new Blob(c.parts, { type: c.type }) }; files.push(f); P.send(JSON.stringify({ t: 'ok', i: c.i })).catch(() => {});
      n++; card(f); buttons();
    } else if (d.t === 'all' && n) { const s = (performance.now() - t0) / 1000; tally(); prog(1, `${n}장 다 받았어요 (${SD.size(bytes)}, ${s.toFixed(1)}초)`); t0 = n = 0; }
  };
}
let grid, st, pr, acts;
const stat = () => { if (st) st.textContent = netInfo; }, prog = (v, t = '') => { if (pr) { pr.firstChild.firstChild.style.width = v * 100 + '%'; pr.lastChild.textContent = t; } };
function list() {
  const old = pr?.isConnected ? [pr.firstChild.firstChild.style.width, pr.lastChild.textContent] : null;
  st = $('p', { class: 'stat', role: 'status' }); pr = $('div', {}, $('div', { class: 'bar' }, $('i')), $('p', { class: 'stat' })); grid = $('div', { class: 'got' }); acts = $('div', { class: 'acts' });
  show($('div', { class: 'head' }, $('div', {}, $('h1', { textContent: '받은 사진' }), st), pipe ? btn('폰 연결 끊기', () => pipe?.close()) : btn('폰 사진 더 받기', start, 'p')), pr, acts, grid);
  if (old) { pr.firstChild.firstChild.style.width = old[0]; pr.lastChild.textContent = old[1]; } stat(); files.forEach(card); buttons(); if (!files.length && pipe) prog(0, '폰에서 사진을 골라 보내 주세요.');
}
async function canvasOf(f, max) { const b = await createImageBitmap(f.blob), c = SD.fit(b, max); if (c !== b) { b.close(); return c; } const o = SD.cv(b.width, b.height); SD.x(o).drawImage(b, 0, 0); b.close(); return o; }
function card(f) {
  if (!grid) return; const im = $('div', { class: 'im' }, '…'), g = grid, fig = $('figure', {}, im, $('figcaption', {}, f.name, $('small', { textContent: SD.size(f.blob.size) })), btn('빼기', () => { files = files.filter(x => x !== f); fig.remove(); buttons(); }, 's')); g.append(fig);
  (f.th ? Promise.resolve(f.th) : canvasOf(f, 400)).then(c => { f.th = c; im.replaceChildren(c); }, () => { f.bad = true; im.textContent = '이 PC에서 미리보기를 못 하는 형식이에요. 원본 저장은 됩니다.'; });
}
function buttons() {
  if (!acts) return; if (!files.length) return acts.replaceChildren();
  const run = (t, f) => { const b = btn(t, async () => { b.disabled = true; try { await f(); } catch { SD.toast('만들지 못했어요. 사진 형식을 확인해 주세요.'); } b.disabled = false; }, t.startsWith('원본') ? 'p' : ''); return b; };
  acts.replaceChildren(run('원본 그대로 저장', () => out(files)), run('용량 줄여 저장', small), run('PDF로 묶기', pdf), $('span', { class: 'sp' }), btn('모두 비우기', () => { files = []; list(); }, 's'));
}
const day = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
const out = async a => a.length === 1 ? SD.save(a[0].blob, a[0].name) : SD.save(await SD.zip(a), `폰사진_${day()}.zip`);
const usable = async () => { const a = []; for (const f of files) try { const b = await createImageBitmap(f.blob); b.close(); a.push(f); } catch { } if (a.length < files.length) SD.toast(`열 수 없는 형식 ${files.length - a.length}장은 뺐어요. 폰에서 「JPG로 바꿔서」를 골라 다시 보내 주세요.`); if (!a.length) throw 0; return a; };
async function small() { const a = []; for (const f of await usable()) { const b = await SD.blob(SD.flat(await canvasOf(f, 2000)), 'image/jpeg', .82); a.push(b.size < f.blob.size ? { name: SD.base(f.name) + '_줄임.jpg', blob: b } : f); } await out(a); SD.toast(`${SD.size(files.reduce((s, f) => s + f.blob.size, 0))} → ${SD.size(a.reduce((s, f) => s + f.blob.size, 0))}`); }
async function pdf() { // A4 한 쪽에 한 장, 여백 10mm
  const pages = []; for (const f of await usable()) { const c = await canvasOf(f, 2000), wide = c.width > c.height, W = wide ? 297 : 210, H = wide ? 210 : 297, k = Math.max(c.width / (W - 20), c.height / (H - 20)), p = SD.cv(W * k, H * k), x = SD.x(p); x.fillStyle = '#fff'; x.fillRect(0, 0, p.width, p.height); x.drawImage(c, (p.width - c.width) / 2, (p.height - c.height) / 2); pages.push({ canvas: p, mmW: W, mmH: H }); }
  SD.save(await SD.pdf(pages), `폰사진_${day()}.pdf`);
}
addEventListener('beforeunload', e => { if (files.length && !SD.lastSaved) e.preventDefault(); }); addEventListener('pagehide', () => { pipe?.close(); sess?.cancel(); });
first();

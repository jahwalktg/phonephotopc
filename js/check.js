/* 연결 점검(이 PC·이 인터넷에서 쓸 수 있는지)과 사용량 확인 */
const HOSTS = ['jahwalktg.github.io (화면)', '*.firebasedatabase.app 443 (연결 서버)', 'stun.l.google.com 19302/UDP (바로 잇기용, 막혀도 됨)'];
async function check() {
  quiet(); const ul = $('ul', { class: 'ck' }), ver = $('p', { class: 'ver', role: 'status', textContent: '살펴보는 중이에요… (20초쯤)' }), more = $('div'), log = [];
  show(box($('h1', { textContent: '연결 점검' }), $('p', { class: 'lead', textContent: '이 PC와 이 인터넷에서 쓸 수 있는지 폰 없이 살펴봅니다. 가상 자료만 오갑니다.' }), ul, ver, more));
  const my = ++seq, row = t => { const b = $('b', { textContent: '확인 중' }), s = $('small'); ul.append($('li', {}, b, $('span', {}, t, s))); return (k, m) => { b.textContent = { ok: '됩니다', mid: '부분만', no: '안 됩니다' }[k]; b.className = k; s.textContent = m; log.push(`[${b.textContent}] ${t}: ${m}`); return k; }; };
  const r1 = row('브라우저'), r2 = row('연결 서버'), r3 = row('기기끼리 바로 잇기'), r4 = row('잠근 사진 중계'); let a, b, c, d;
  a = window.RTCPeerConnection && window.createImageBitmap && window.firebase ? r1('ok', '필요한 기능이 모두 있어요') : r1('no', '크롬·엣지 최신판으로 열어 주세요');
  if (a === 'no') { b = r2('no', '브라우저 문제로 살피지 못했어요'); c = r3('no', '브라우저 문제로 살피지 못했어요'); d = r4('no', '브라우저 문제로 살피지 못했어요'); }
  else {
    const ms = await Sig.ping(); b = ms != null ? r2('ok', `응답 ${ms}ms`) : r2('no', '이 인터넷에서 막혀 있거나 서버가 쉬고 있어요'); if (my !== seq) return;
    const k = await Net.probe(); c = k ? r3('ok', '밖에 있는 폰(LTE)과도 바로 이어 볼 수 있어요') : r3('mid', '폰을 같은 와이파이에 연결하면 이어 볼 수 있어요'); if (my !== seq) return;
    if (b === 'ok') { const m = await Sig.month(); if (my !== seq) return; if (m.lv === 2) d = r4('mid', '이번 달은 쉬는 중이에요. 폰을 같은 와이파이에 연결해 쓰세요'); else { const s = await Net.loop(); d = s ? r4('ok', `가상 자료 1MB를 ${s.toFixed(1)}초에 보내고 받았어요`) : r4('no', '보낸 자료가 돌아오지 않았어요'); } } else d = r4('no', '연결 서버에 닿지 않아 살피지 못했어요');
  }
  if (my !== seq) return; const good = a === 'ok' && b === 'ok' && d === 'ok', some = a === 'ok' && b === 'ok';
  ver.textContent = good ? '이 PC에서 쓸 수 있어요' : some ? '같은 와이파이의 폰이면 될 수 있어요' : '지금은 이 PC에서 쓰기 어려워요';
  const txt = `폰 사진 바로 받기 · 연결 점검 ${new Date().toLocaleString('ko-KR')}\n결과: ${ver.textContent}\n${log.join('\n')}` + (good ? '' : `\n\n전산 담당께: 아래 주소가 막혀 있는지 봐 주세요.\n- ${HOSTS.join('\n- ')}`);
  more.append($('div', { class: 'pre', textContent: txt }), $('div', { class: 'row' }, btn('결과 복사', async () => { try { await navigator.clipboard.writeText(txt); SD.toast('복사했어요'); } catch { SD.toast('글을 끌어서 복사해 주세요'); } }), btn('다시 점검', check), btn(good ? '폰 사진 받기' : '처음으로', () => { location.hash = ''; good ? start() : first(); }, 'p')));
  if (good) more.prepend($('p', { class: 'lead', textContent: '폰 쪽은 실제로 QR을 찍어 봐야 압니다. 처음에는 폰 화면의 「가상 사진으로 먼저 해 보기」를 눌러 보세요.' }));
}
async function usage() {
  quiet(); const my = ++seq; show(box($('p', { textContent: '불러오는 중이에요…' })));
  let rows; try { rows = await Sig.stats(); } catch { if (my === seq) show(box($('h1', { textContent: '사용량을 불러오지 못했어요' }), $('div', { class: 'row' }, btn('다시 하기', usage, 'p')))); return; } if (my !== seq) return;
  const sum = k => rows.reduce((s, r) => s + (r[k] || 0), 0), gb = sum('mb') * 1.35 / 1024, p = gb / 10, f = n => n.toLocaleString('ko-KR');
  show(box($('h1', { textContent: '이번 달 사용량' }), $('p', { class: 'ver', textContent: p < .7 ? '넉넉해요' : p < .9 ? '중계할 때 사진을 줄여 보내는 중이에요' : '중계를 쉬고 있어요. 같은 와이파이에서는 됩니다' }), $('div', { class: 'bar' }, $('i', { style: `width:${Math.min(100, p * 100)}%` })),
    $('p', { textContent: `중계에 쓴 양 약 ${gb.toFixed(2)}GB / 무료 한도 월 10GB` }), $('p', { class: 'stat', textContent: '7GB부터는 중계할 때 사진을 줄여 보내고, 9GB부터는 다음 달까지 중계를 쉽니다. 바로 잇기는 계속 됩니다.' }), $('p', { class: 'hint', textContent: '바로 이어진 사진은 한도를 쓰지 않습니다. 어림한 값이며 정확한 양은 Firebase 관리 화면에서 봅니다.' }),
    $('table', { class: 'us' }, $('tr', {}, ...['날짜', '바로 이음', '중계', '중계 용량'].map(t => $('th', { textContent: t }))), ...rows.slice().reverse().map(r => $('tr', {}, ...[r.day, f(r.direct || 0) + '번', f(r.relay || 0) + '번', f(r.mb || 0) + 'MB'].map(t => $('td', { textContent: t })))), $('tr', {}, ...['합계', f(sum('direct')) + '번', f(sum('relay')) + '번', f(sum('mb')) + 'MB'].map(t => $('th', { textContent: t })))),
    $('div', { class: 'row' }, btn('처음으로', () => { location.hash = ''; first(); }))));
}
function route() { if (pipe) { if (location.hash) SD.toast('폰 연결을 끊은 뒤에 열어 주세요'); return; } if (location.hash === '#check') check(); else if (location.hash === '#usage') usage(); else stop(); }
addEventListener('hashchange', route); if (location.hash) route();

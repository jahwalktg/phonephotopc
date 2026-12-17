# 화면 두 장(index.html · p/index.html)을 만든다. 고친 뒤 이것을 돌리고 git push
import pathlib, time
R = pathlib.Path(__file__).parent; v = str(int(time.time())); U = 'https://jahwalktg.github.io/jahwal-handoff/'
T = '폰 사진 바로 받기'; DESC = '폰에 있는 사진을 PC로 바로 옮겨요. 앱 설치도 로그인도 없이, 같은 와이파이에서 PC의 QR을 폰으로 찍고 사진을 고르면 끝. 받은 자리에서 용량 줄이기·PDF 묶기까지.'
CFG = '<script>const FBCFG={apiKey:"AIzaSyA4FybE6nJUv9Z6LTqc_v4QW7DgqsU1s3k",projectId:"photo-handoff-ktg",appId:"1:550707004236:web:67de3a27a8b4aa946045e9",databaseURL:"https://photo-handoff-ktg-default-rtdb.asia-southeast1.firebasedatabase.app"}</script>'
def js(b, *n): return ''.join(f'<script src="{b}js/{x}.js?v={v}"></script>' if x != 'CFG' else CFG for x in n)
def head(b, title, extra=''): return f'''<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<title>{title}</title>{extra}<link rel="icon" type="image/png" href="{b}favicon.png">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"><link rel="stylesheet" href="{b}app.css?v={v}"></head><body>
'''
og = f'''<meta name="description" content="{DESC}"><meta property="og:type" content="website"><meta property="og:title" content="{T}"><meta property="og:description" content="{DESC}"><meta property="og:url" content="{U}"><meta property="og:locale" content="ko_KR"><meta property="og:image" content="{U}og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">'''
(R / 'index.html').write_text(head('', T + ' — 폰에서 PC로, 앱 없이', og) + f'''<header class="top"><a href="#" class="brand"><b>{T}</b></a><span class="safe">사진은 폰에서 잠긴 채 이 PC로만 옵니다</span></header>
<main id="app"></main>
<section class="maker" aria-labelledby="makerTitle"><img src="https://jahwalktg.github.io/img/maker.webp" alt="만든 사람 김태균 캐릭터" width="96" loading="lazy">
<div><h2 id="makerTitle">만든 사람 · 김태균</h2><p class="role">서울강남지역자활센터 · 자활전문강사</p>
<p>활동사진 몇 장을 PC로 옮기려고 카톡으로 나에게 보내고 다시 내려받던 수고를 줄이고 싶어, AI 동료와 함께 이 도구를 만들어 나눕니다. 복지 현장·사무실 누구나 쓸 수 있습니다.</p><p data-jt-contact>도구 문의·의견: jahwalktg@gmail.com</p></div></section>
<footer><div class="flinks"><a href="#check">연결 점검</a><a href="#usage">사용량 확인</a></div>사진은 폰에서 이 PC로 바로 옵니다. 폰에서 「와이파이 없이 잇기」를 눌렀을 때만 잠근 사진이 중계 서버(Firebase)를 잠깐 거치고, PC가 받는 대로 지워집니다. 잠금을 푸는 열쇠는 QR에만 있습니다. 두 기기를 잇는 데 구글의 주소 확인 서버를 씁니다. 도구를 관리하려고 하루에 몇 번 이어졌는지와 중계한 용량의 합계만 세며, 누가 무엇을 보냈는지는 남기지 않습니다.<br>쓴 부품: TweetNaCl.js(공공 도메인) · qrcode-generator(MIT) · Firebase JS SDK(Apache-2.0)</footer>
<div id="toast" role="status"></div>
{js('', 'firebase-app', 'firebase-database', 'CFG', 'nacl', 'qrcode', 'core', 'sig', 'net', 'pc', 'check')}
<script src="https://jahwalktg.github.io/contact.js" defer></script>
</body></html>
''', encoding='utf-8', newline='\n')
(R / 'p' / 'index.html').write_text(head('../', 'PC로 사진 보내기') + f'''<main id="app" class="ph"></main><div id="toast" role="status"></div>
{js('../', 'firebase-app', 'firebase-database', 'CFG', 'nacl', 'core', 'sig', 'net', 'phone')}
</body></html>
''', encoding='utf-8', newline='\n'); print(v)

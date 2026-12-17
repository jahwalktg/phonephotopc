# 폰 사진 바로 받기

폰에 있는 사진을 PC로 바로 옮기는 웹 도구입니다. 앱 설치도 로그인도 없습니다. https://jahwalktg.github.io/jahwal-handoff/

- PC의 QR을 폰으로 찍으면 두 기기가 바로 이어집니다(WebRTC). 같은 와이파이가 기본이고, 안 될 때 폰에서 「와이파이 없이 잇기」를 고르면 폰에서 잠근 조각이 중계 서버(Firebase)를 잠깐 거치고 받는 대로 지워집니다.
- 잠금을 푸는 열쇠는 QR 주소의 `#` 뒤에만 있어 서버로 가지 않습니다.
- 만든 사람: 김태균(서울강남지역자활센터 · 자활전문강사), AI 동료와 함께
- 쓴 부품: TweetNaCl.js(공공 도메인), qrcode-generator(MIT), Firebase JS SDK(Apache-2.0)

# 이방뭐야 — 체험용 사이트

메인 → 통계 → 인증서 흐름을 샘플 대화로 보여 주는 정적 사이트입니다.

- `index.html` — 메인 (히어로, 샘플 방 선택)
- `stats.html?room=group|duo` — 통계 카드 8장, 심사 진행 바, 광고 자리, 전면 광고 후 이동
- `certs.html?room=group|duo` — 사람별 대표 인증서, 발급 가능 목록, 1:1 대결, 디버그 보기
- `engine.js` · `data.js` — 샘플 대화 생성, 통계, 발급 로직
- `common.js` · `common.css` — 로고, 공통 스타일
- `test.js` — `node test.js` 로 실행하는 검증 스크립트

샘플 데이터는 모두 가상이며, 실제 대화 내용은 포함되어 있지 않습니다.

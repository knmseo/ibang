# 작업 규칙

이 레포에서 GPT(Codex 포함)는 **기능** 담당입니다. 시작 전에 `docs/HANDOFF.md`를 끝까지 읽고 그대로 따르세요.

- 담당 파일: `assets/js/engine/`, `assets/js/scenes/`, `assets/js/parse/`, `assets/js/core/config.js`, `tests/`, `assets/js/pages/`의 계산 · 상태 로직
- CSS와 마크업 모양은 바꾸지 않습니다. 필요하면 `<!-- TODO(design): ... -->`를 남깁니다.
- 데이터 형태를 바꾸면 `docs/HANDOFF.md` 3장을 먼저 고칩니다.
- 끝나면 `node tests/run.js`를 실행하고 `docs/CHANGELOG.md` 끝에 `[func]` 한 줄을 남깁니다.

- 버전은 main에 합쳐질 때 GitHub Action이 자동으로 올립니다(`docs/HANDOFF.md` 3-6). 직접 바꾸지 말고, 작업 보고에는 합친 뒤 운영 버전을 적습니다. Supabase만 바꾸면 함수/프로토콜 버전 또는 마이그레이션 상태를 적습니다.

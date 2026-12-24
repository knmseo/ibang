# 이방뭐야 — 작업 인계서 (Claude ↔ GPT)

이 레포는 두 AI가 나눠서 작업합니다.

- **Claude: 디자인.** 화면 구조, 스타일, 시각 효과, 문구 배치.
- **GPT: 기능.** 대화 파일 파싱, 통계와 발급 엔진, 업로드, 저장, 공유, 광고 연동.

사람(Hans)이 둘 사이를 오가며 결정합니다. 결정이 필요한 건 각자 멋대로 정하지 말고 아래 "결정 필요"에 적어 두세요.

---

## 1. 서비스 요약

카카오톡, 인스타그램 DM, 왓츠앱, 라인 대화 내보내기 파일을 올리면 다음을 보여 줍니다. 분석은 모두 브라우저에서 하며 서비스 어디에도 AI 호출은 없습니다.

1. **통계 카드**: 옆으로 넘기는 카드 8장. 이걸 보는 동안 인증서를 심사합니다.
2. **사람별 인증서 팩**: 방의 실제 대화에서 찾은 장면으로 한 사람당 최대 5장. 남은 장면이 없는 참여자는 대화 참여 인증서.
3. **1:1 대결**: 두 사람 방에서만.

화면 흐름: `index.html` (메인) → `stats.html?room=…` (방 이름 → 통계 → 끝에 통계적으로 뽑은 최고의 순간) → `certs.html?room=…` (시상식 전체 화면 → 사람별 칭호) → 공유 시 `certificate.html#…`

배포: GitHub Pages, main 브랜치 루트. 빌드 단계 없는 정적 사이트입니다.

---

## 2. 파일과 담당

페이지(주소)는 맨 위 폴더에 그대로 있고, 나머지는 하는 일별 폴더에 있습니다.

```
index · stats · certs · certificate · how · inside · privacy · terms .html   페이지 (주소 그대로)
share-worker.js   안드로이드 공유 받기 (서비스 워커라 맨 위에 있어야 함)
version.json · manifest.webmanifest · ads.txt · robots.txt · sitemap.xml
assets/
  css/            공통 스타일 (common · ticket · card-fx · battle · certs-ui · statviz)
  css/pages/      페이지마다의 스타일 (예전 <style> 안)
  js/core/        설정(config) · 공통 함수(util · common) · 번역(i18n) · 저장(storage) · 분석 태그 · 바닥글 · 뒤로 버튼
  js/parse/       대화 파일 읽기(parse · zip) · 파서 워커 · 공유 받은 파일
  js/engine/      엔진(engine + engine-sample · stats · battle) · data · 시상식(awards) · 분석 워커
  js/scenes/      장면 찾기 · 인증서 글(recap · scene-* · moment-* · moments · gather* · issue-* · one-liner · trivia)
  js/cards/       인증서 카드 · 팩 · 캡처 · 공유 링크 · 대결 · 시상식 화면, art/ 카드 그림
  js/stats/       통계 그래프(statviz) · 광고와 분석 집계
  js/pages/       페이지마다의 스크립트 (예전 <script> 안)
  icons/
guide/   안내 글 (tools/guides.py가 만듦)
lab/     카드 디자인 실험실 (사이트에서 링크하지 않음)
tests/   node tests/run.js — 전부 여기
tools/   ?v= 맞추기(stamp.py) · 안내 글 만들기 · 버전 올리기 · 광고 수익 집계
docs/    이 인계서 · 변경 기록(CHANGELOG.md)
supabase/  서버 함수 · 마이그레이션
```

| 파일 | 담당 | 내용 |
|---|---|---|
| 페이지 `.html` · `assets/css/` · `assets/css/pages/` | Claude | 마크업 · 스타일 |
| `assets/js/pages/` | Claude (그리기) / GPT (계산 · 상태) | 페이지 동작 |
| `assets/js/core/common.js` | 공동 | `IB.mark()` 로고(Claude), `IB.room()` 등 유틸(GPT) |
| `assets/js/core/config.js` | GPT | 주소 · 서버 · 광고 번호 · 저장 형식 버전 (값은 여기서만) |
| `assets/js/engine/` | GPT | 샘플 대화, 통계 계산, 발급(`runRecap` · `issuePerson`), 1:1 대결 |
| `assets/js/scenes/` | GPT (`scene-bank.js` 문구는 Claude와 공동) | 장면 찾기 · 인증서 후보 · 방 안 배정 · 새 발급 글 |
| `assets/js/engine/data.js` | GPT | 기관·마감(`window.TD`), 이전 공유 링크를 읽기 위한 120개 문서 목록(`window.SPEC`) |
| `tests/` | GPT | `node tests/run.js` 검증 (`--browser` · `--sql` · `--all`) |
| `docs/HANDOFF.md` | 공동 | 이 문서. 작업이 끝날 때마다 `docs/CHANGELOG.md`에 한 줄 추가 |

**규칙**
- GPT는 CSS와 마크업의 모양을 바꾸지 않습니다. 새 화면 요소가 필요하면 스타일 없는 최소 마크업을 넣고 `<!-- TODO(design): 무엇이 왜 필요한지 -->`를 남기세요.
- Claude는 `assets/js/engine/`의 계산을 바꾸지 않습니다. 화면에 새 숫자가 필요하면 `// TODO(func): …`로 요청을 남깁니다.
- 화면 쪽 스크립트는 **렌더링만** 합니다. 숫자 계산은 엔진에서 해서 넘겨 주세요.
- 렌더링 코드가 기대는 `id`, `data-*` 속성은 함부로 이름을 바꾸지 마세요. 바꿔야 하면 양쪽 모두 고치고 변경 기록에 남깁니다.

---

## 3. 데이터 계약

### 3-1. 대화 (`chat`) — 파서의 출력, 엔진의 입력

```js
{
  room:   { name: '야식 원정대' },        // 방 이름 (파일에 없으면 사용자 입력 또는 "우리 방")
  people: ['지우', '서연', ...],          // 참여자 이름. 인덱스가 곧 사람 id
  msgs: [                                 // 시간순 정렬
    { a: 0, t: 71, type: 'text', text: '...' }
  ]
}
```

- `a`: `people` 배열의 인덱스
- `t`: **2026-01-01 00:00(현지 시각)부터 흐른 분**. 실제 업로드는 2026년 기록만 포함합니다. 엔진은 이 값을 UTC처럼 읽어 날짜와 요일을 셉니다. 그러니 파서는 현지 시각 그대로 넣으세요(시간대 변환 금지).
- `type`: `'text' | 'photo' | 'emoticon'`. 동영상과 파일은 일단 `'photo'`로 묶어도 됩니다. 시스템 메시지(입장, 퇴장, 삭제된 메시지)는 버립니다.
- `text`: `type === 'text'`일 때만. **브라우저 밖으로 나가지 않습니다.**
- 카카오톡 모바일: 폴더(`webkitdirectory` 또는 끌어 놓기), ZIP, `…-1.txt` `…-2.txt`로 나뉜 파일을 받습니다. `ChatParser.kakaoGroups()`가 폴더와 `-번호`를 뺀 이름으로 방을 나누고 번호 순서로 잇습니다. 방이 여러 개면 `chooseThread`로 고릅니다. 사진 · 동영상은 읽지 않습니다.
- 입력 확장: 인스타그램 DM 전체 ZIP 또는 `message_*.json` / `message_*.html`(한 대화방, 동일 형식의 여러 조각 가능). ZIP의 메시지 폴더별로 목록을 만들고 선택한 방의 조각만 모두 파싱합니다. 목록의 메시지 수와 마지막 날짜는 단일 조각을 읽을 수 있을 때만 표시하며 나머지는 생략합니다. 왓츠앱 `.txt` 또는 `_chat.txt` 하나를 포함한 `.zip`(미디어는 추출하지 않음). HTML은 Worker에서 문자열로 구조만 해석하고 실행·렌더링·외부 리소스 요청을 하지 않음. HTML은 최신 메시지 블록의 직접 시각 `_a6-o`, 기존 `_a72d` 및 레거시 `_2lem`을 읽고 본문과 시각이 없는 안내 제목만 건너뜁니다. HTML 날짜는 표기된 현지 시각, JSON은 기존 기기 현지 시간 변환 유지. Instagram ZIP은 전체 크기 256 MiB 제한을 제거하고 표준 ZIP과 단일 파일 ZIP64의 디렉터리·대화 파일 범위만 읽습니다. 디렉터리 32 MiB·250,000항목, 선택 대화 텍스트 파일당 64 MiB·합계 128 MiB 제한. WhatsApp ZIP 및 Android 공유의 압축 파일에는 기존 256 MiB 제한을 적용합니다. ZIP 대화 파일은 stored/deflate 및 CRC 검증을 지원하고 암호화와 다중 분할을 거부합니다. 브라우저에 DecompressionStream('deflate-raw') 지원이 없으면 압축을 풀고 대화 텍스트 파일을 직접 선택합니다. 결과 chat 형태 및 발급 규칙 유지.

Android 설치 앱은 범위 내 `share-target`에 파일 POST를 받고, 무작위 접수 ID로 임시 IndexedDB에 보관합니다. 첫 화면에서 접수 ID를 주소에서 지우고 파일을 한 번만 꺼내 기존 업로드에 전달합니다. 미수령 데이터는 15분 후 만료되며 다음 접수 또는 첫 화면 방문에서 삭제됩니다. 분석 시작은 사용자가 선택합니다.

### 3-2. 발급 결과 (`Engine.runRecap(chat, TD, db, {computed, deadline, stage, withQuotes})`)

`recap.analyze`가 방의 실제 대화에서 후보를 찾습니다. 기존 장면 15종(`scene-awards.js`, C01·C02·C04~C09·C11~C17)과 장면 사전 94종(`scene-bank.js`, C20~C113: 계획 · 공약 파기 · 상습 증상 · 드립 순위 · 같은 질문 재접수 · 거의 다 왔어 등). 후보마다 공개용 제목 · 문구 · 통계와 기기 안에서만 쓰는 인용 · 인용이 든 수여 사유가 있습니다. 숫자만 세는 문서(사진 수 · 초성 수 · 정산 알림 수)는 발급하지 않습니다.

`recap.assignRoom`은 후보가 적은 사람부터 돌아가며 한 장씩, 한 사람 최대 5장으로 배정합니다. 같은 문서는 방 안에서 한 사람만, 같은 메시지는 한 번만 근거로 씁니다. 같은 종류는 방 안에서 2장, 계획 5장 · 증상 2장 · 공약 3장까지.

```js
{
  chat, c, fp, isDuo, deferred: true, recap: true,
  people: [{ name, i, msgs, days, eligible, evals: [Eval] }],   // 배정된 후보
  battle: { rounds, sa, sb, ra, rb, combo, winner } | null,     // 두 사람이 각각 메시지 100개 · 3일 이상일 때
  evals: [Eval],                                                // 전체 후보
  quotes, citations, scenePlan                                  // withQuotes일 때만. 기기 안에서만 쓰고 저장 · 링크에 넣지 않음
}
```

- `Eval`: `{ s: { id, name, type, issuers, crit, copy, category?, sceneType?, steps?, family?, kind? }, it, target, v, score, pass, stats: [[라벨, 값]...], sequence }`
- `Engine.issuePerson(result, TD, db, person)`: 고른 사람의 문서에 발급 번호를 붙여 `{ automatic: [Card], rep, list, fallback }`으로 돌려줍니다. 같은 사람을 다시 열어도 번호가 같습니다.
- `Card`: `{ main: Eval, issuer, look }`, `Look`: `{ finish, bg, holo, ink, paper, noise, edge, serial, fresh, article }`
- 통계 → 인증서 페이지로 넘어갈 때 인용과 수여 사유는 같은 브라우저의 서비스 워커가 한 번만 전달합니다(`quote-handoff.js`). 새로고침하면 공개용 문구만 남습니다.

1:1 대결 답장 속도 라운드는 양쪽 각각 유효 응답 20건 이상인 경우 산술평균을 비교합니다. 2% 이내는 무승부. 단답 vs 장문 라운드는 60자 이상 장문 비율로 판정하고 `shortA`/`shortB`에 5자 이하 비율을 함께 넘깁니다.

### 3-2a. 새 발급 (`Moments.issue(chat, {fp, book, deadline, now})`)

규칙이 순간을 찾고, 작은 점수 모델이 거르고, 사람마다 최대 5장을 고른 뒤 이름과 문구를 붙입니다. 신경망 없이 돌아가며, 나중에 신경망이 오면 `logits()` 자리만 바꿉니다.

| 종류 | 찾는 것 |
|---|---|
| 들킴 | 같은 사람의 두 말이 같은 주제에서 어긋남 (틀 9개 + 상식 사전) |
| 상습 | 같은 취지의 말이 서로 다른 4일 이상 |
| 잠수 | 5일 이상 부재, 그 사이 남들 메시지 80개 이상 |
| 무시당함 | 같은 요청을 반복하는 동안 다른 이야기가 이어짐 |
| 유행어 | 방 안 사용량의 60% 이상을 한 사람이 차지한 표현 |
| 폭주 | 90분 동안 평소 하루의 3배 이상 |

여러 말을 모아야 보이는 순간은 `gather.js`가 찾고, 이름 · 문장은 `gather-text.js`에 있습니다. 메시지 20~99개인 방에서는 그 자리에서 증명되는 종류(자백 · 자답 · 변심 · 취침 등)만, 300개 미만에서는 들킴도 확실한 꼴(`SURE`)만 나옵니다.

| 종류 | 모으는 것 |
|---|---|
| 모음 | 방에서 이 사람이 유독 자주 하는 말버릇 · 소재 35갈래(`KINDS`) |
| 할부 | 한 문장을 6번 이상 나눠 보낸 조각들 |
| 변심 | 안 간다 → 갈게요. 그 사이 남이 한 말까지 |
| 취침 | 잔다고 한 뒤 2시간 안에 계속 보낸 말 |
| 자백 | 하지 말라고 하거나 남을 지적한 뒤 본인도 같은 일을 했다고 밝힘. 같은 대상이 두 말에 모두 있어야 함 |
| 자답 | 물어본 것을 본인이 먼저 찾음. 그 사이 남의 답이 애매하면 만들지 않음 |
| 협상 | 2분 늦어 → 5분 → 10분 |
| 감정 | 10분 안의 감정 3종 이상 |
| 호명 | 한 사람의 이름을 유독 자주 부른 말 |
| 집착 | 흔하지 않은 낱말 하나를 자꾸 꺼냄 |
| 일정 | 7일 안에 낸 날짜 후보 4개 이상 |
| 총무 | 카카오페이 정산 요청 2건 이상 |
| 종결 · 재개 | 6시간 이상 조용해지기 직전의 말 · 침묵을 깬 말 |
| 이모티콘 | 남의 말 → 이모티콘 답변 |
| 현실 | 자신 있는 말 → 2일 안의 무너진 말 |

- **고르기**: 한 사람 최대 5장, 같은 종류 2장까지, 같은 틀 + 같은 주제 묶음은 1장. 새 카드가 있는 사람은 3장이 안 될 때만 예전 장면(C00~C113)으로 채웁니다. 새 카드가 없으면 예전 방식 그대로입니다.
- **이름** = 숫자가 고르는 정도 앞말 + 핵심 이름. 예: 같은 말 4일 `초기`, 6일 `상습`, 10일 `만성`, 20일 `중증`, 40일 `국가공인`. 들킴은 이름 자체가 모순이라 앞말 없이 틀 × 주제 전용 이름을 먼저 씁니다.
- **올해의**: 방에서 각 종류 1위인 카드는 항상, 나머지는 4장 중 3장꼴. `올해의 ` + 잰 숫자로 만든 수식어(`issue-text.js` `YEAR`, 예: '30분 만에 돌아선') + 핵심 이름, 24자를 넘으면 정도 앞말이나 핵심 이름만.
- **설명**(`issue-report.js`): `조사 결과` 한 줄 + `판단` 한 줄(각 42자 이내), 제목 바로 아래. `상식 대조` 문장은 알면 좋은 상식 칸 앞에 붙습니다. 문장마다 조건(`when`)이 있어 실제로 잰 숫자(`moments.js`의 `f`, `say`)에 맞는 문장만 나옵니다. `[가|나]`는 바꿔 쓰는 말, 세 번째 값은 비워 둡니다. 문장을 더하려면 이 파일만 고치면 됩니다. 인용이 들어가므로 본인 화면에만 나오고 공유 링크에는 `copy`만 갑니다.
- **알면 좋은 상식**(`trivia.js`): 주제와 종류에 맞는 실제 상식 138개. 사실 확인이 된 문장만 더해 주세요.
- **그림**: `s.viz.kpi`(숫자 3개) + 그래프 + `s.viz.note`(한 줄 발견). 숫자 3개가 있으면 통계자료 칸은 생략합니다.
- **문구(공개용)** = 여는 문장 + 인용 없는 조사 문장 + 닫는 문장. 간격(분 · 시간 · 일)과 주제에 맞는 문장만 씁니다. 조사는 `{T:을}` 꼴로 자동 처리합니다.
- **겹침 방지**: `db.issued[방 지문] = {name, line, quote}`에 짧은 코드만 남깁니다(대화 내용 없음, 최근 40개 방). 다른 방에서는 같은 핵심 이름이 다시 나오지 않고, 문장은 다 쓴 뒤에만 다시 씁니다. 같은 방을 다시 올리면 처음과 같은 카드가 나옵니다.
- **ID**: 방 안 순서대로 `C200`부터. `s.moment`가 있으면 새 카드이고 `s.viz`는 그림용 숫자입니다(`recap-viz.js` `momentChart`).
- `moment-model.js`는 글자 조각을 해시한 가중치라 읽을 수 있는 단어가 없습니다. `moment-rules.js`는 자동 생성 파일입니다. 이름이나 문장을 더하려면 `issue-text.js`만 고치면 됩니다.

### 3-3. 통계 카드 (`Engine.statsCards(chat, c, options)`)

고정 3장: opening(최초 확인일·D+N·첫 메시지), peakPeriod(글자 수 기준 최고 월/하루·점유율, `monthlyChars` 1~12월 순서의 숫자 12개; 기록 없는 달은 0이며 미관측과 무활동을 구분하지 않음), total(2026년 메시지 수). 나머지 후보는 `Engine.statCandidates(chat,c,options)`의 pool에서 최소 표본 기준과 0–100 흥미 점수로 최대 5장 선정. 같은 분류가 이미 선정됐으면 18점씩 감점. 실데이터 부족 시 3–7장도 허용. 기존 CSS 유지, 각 kind별 디자인은 Claude 담당. 

후보 및 기준: chars ≥1,000자(200자 원고지), laugh ≥100ㅋ(4.5mm/개 가정), photos ≥20장, talker ≥500자·30메시지(글자 수 순위), hours ≥100메시지·최다 시간 10개, burst ≥20개/10분(반개구간), drip ≥2명 서로 다른 반응자(3인 이상, 직후 2분/10메시지 내 추정), photoDay ≥10장/일, percentile ≥100개 비교방 실제 분포가 제공될 때만, continuous ≥60분·20메시지(최대 간격 10분, 완결 구간 중 자격 충족한 최장 구간, 동률은 메시지 수→이른 시작 우선; startLabel/endLabel/maxGap/memberCount 포함), word ≥10회·텍스트 50개(간이 토큰), shortLong 텍스트 50개 및 단답/장문 10개(≤5자/≥60자), longest ≥150자, median ≥100텍스트, echo ≥4연속·2명, domain ≥5링크, linker ≥8링크 및 1위 5개, silence ≥24시간, english ≥100 영문자·총 150자(URL 제외), tagged ≥5회(@참여자 이름 정확 일치). 원본 기록에 방 개설일이 없으면 최초 확인 기록으로 표시. 2026년 이전 첫 기록은 개설 카드용 날짜와 첫 실제 발신자·메시지 유형만 결과에 남김. 사진은 명시적 사진만 카운트(일반 미디어 제외).

`snapshot.version=19`: 개인 팩과 발급 목록이 바뀌어 이전 업로드는 다시 분석이 필요합니다. 통계 카드에는 집계 수치·시각·참여자 등 화면에 필요한 메타데이터만 보관합니다. 발췌 원문(`excerpt`), 단골 단어(`word`), 사이트 호스트명(`domain`)을 생성 결과와 스냅샷에서 제외합니다. 분석 완료 후 전체 대화는 기존대로 삭제합니다. 광고 자리는 별도 승인 후 실제 연동합니다.


**한 줄 코멘트**(`assets/js/stats/stat-quips.js`, 분석 워커에서 `runRecap` 뒤): 카드마다 숫자 없는 주장 한 줄 + 근거 줄. 공개 줄은 `card.quip = {line, ev, id}`로 스냅숏에 남고, 실제 말을 인용한 줄은 `local.quips[카드 종류]`(기기 안)에만 두고 사진 저장에서 빠집니다(`data-snap-hide`). 조건이 맞는 패턴이 없으면 그 카드는 한 줄 없음. 한 방 안에서 같은 주제 · 인용 · 패턴은 한 번, 이름이 든 줄 2줄까지, 시상식 방장 · 듀오와 같은 사람/짝은 피함. 문장 더하기는 그 파일의 `pat(...)` · `MORE`만. 말투 수는 나오는 빈도에 비례(20%↑ 5개 … 2%↓ 1개), 이 기기 원장 `db.quips`(방 지문 → 패턴 번호, 최근 40개 방)로 덜 쓴 말투부터, 같은 방은 같은 말투.

opening 카드의 `messages`(첫 메시지부터 다섯 개: `who`, `at`, `text` 또는 `media`)는 통계 화면에서만 씁니다. `Engine.snapshot`이 지우므로 저장 · 공유에는 남지 않습니다.

### 3-4. 발급 기록 (`db`)

`{ serials: { [fp|사람|문서]: 번호 }, counter, issued }`. `issued`는 3-2a의 겹침 방지 기록. 같은 파일을 다시 올리면 같은 번호가 나옵니다. 브라우저 발급 원장은 운영 업로드(`live`)와 샘플 · 미리보기(`test`)가 각각 독립 키와 카운터를 씁니다.

### 3-4a. 카드 디자인 실험실 (`lab/`)

해시 기반 랜덤 카드 그림 시험용 내부 페이지(noindex, 사이트에서 링크하지 않음). `/special/` 실험판은 삭제했습니다. 서비스 카드에는 영향 없음: `IB.ticket`의 `o.art`(그림 HTML) · `o.artBg` · `o.edge`(1~10 티켓 테두리) 옵션을 줄 때만 다르게 그립니다.

실험실에는 개별 수학 모양 · 인증서별 모양 · 문서 추상 선택을 복원합니다. 잘린 기관 로고는 `o.print`로 그림 뒤에 깔고, 확대 보기와 팩 미리보기도 같은 설정을 사용합니다.

공개 결산 인증서의 모양·종이·마감·테두리는 실험실의 수학 곡선 렌더러를 공유합니다. 발급 번호와 인증서 ID로 재현하며, 발급 카드에는 모서리의 기관 마크만 표시합니다.

### 3-5. 짧은 인증서 링크

기존 v2 인증서 주소 조각을 브라우저에서 AES-GCM으로 암호화하고 2 KiB 이내의 암호문만 Supabase에 보관합니다. `certificate.html#t=<코드>.<키>`에서 서버에는 무작위 조회 코드만 전송하며, 브라우저가 URL 조각의 키로 복호화합니다. 기존 긴 주소는 계속 열리고 저장 요청이 실패하거나 지연될 때 공유에 사용합니다.
새 결산 카드는 수정된 v2 형식의 긴 URL 조각만 사용합니다. 공유 대상은 고정 별칭, 통계, 판단 기준과 집계에 기반한 짧은 문구입니다. 참여자 이름과 방 이름은 이 링크에 담지 않고 Supabase 짧은 링크 쓰기도 하지 않습니다.

새 v2 링크에서 발급 당시 기준 문구가 카탈로그와 다르면 그 문구를 링크에 보존합니다. 기존 링크는 카탈로그 문구와 기존 결과를 그대로 읽습니다.

### 3-6. 사이트 버전

버전은 `MAJOR.MINOR.PATCH`(예: `1.0.12`)이고 메인 오른쪽 아래 칩과 `version.json`에 같이 들어갑니다. **main에 무언가 합쳐질 때마다 `.github/workflows/version.yml`이 PATCH를 하나 올리고 `[version] x.y.z` 커밋을 남깁니다** — 직접 숫자를 바꾸지 마세요. 큰 변화로 MINOR나 MAJOR를 올리고 싶으면 `version.json`과 `index.html`의 `#siteVersionNumber`를 `x.y.0` 꼴로 같이 바꾸면 되고, 합쳐지는 순간 `x.y.1`이 됩니다(`node scripts/stamp-version.js --keep`으로 두 곳을 맞출 수 있음). 메인은 같은 출처의 `version.json`을 캐시 없이 읽어 더 높은 버전만 새 버전으로 표시합니다.

---

## 4. 꼭 지킬 것

**개인정보**
- 대화 원문, 사람 이름, 전화번호는 서버로 보내지 않습니다. 파싱과 통계는 전부 브라우저에서 합니다.
- 인증서는 숫자와 시간 중심. 최신 디자인 지시에 따라 통계 카드에 대화 원문·단어·사이트 주소를 표시하지 않고 결과에도 보관하지 않습니다. 서버 전송 금지.
- 서버에는 이전 방식 짧은 링크의 암호문(3-5)과 업로드 분석 시작 횟수(무작위 번호)만 남습니다. AI 호출은 없습니다.
- 샘플과 목업에는 실제 인물이나 실제 단톡방을 떠올릴 수 있는 이름을 쓰지 않습니다.
- 고발장과 진단서에는 "오락용 가상 문서" 문구가 항상 붙습니다.

광고 수익은 `thisbang.com` 운영 업로드 분석 시작 건수와 Google AdSense의 세 광고 단위 실적을 동일한 보고 기간으로 비교합니다. 브라우저는 업로드마다 별도로 만든 무작위 접수 ID만 전송하고 이미 분석된 결과를 열 때는 전송하지 않습니다. 광고 보고용 일별 집계는 Google 결제 시간대(America/Los_Angeles)를 지원합니다.

**광고 (AdSense 정책)**
- 로딩 화면과 개인 대화가 보이는 화면에는 광고를 넣지 않습니다.
- 강제 사전 광고(pre-roll)는 금지입니다. 전면 광고는 페이지를 이동할 때만 나오게 합니다(비녜트).

**기술**
- 빌드 도구와 프레임워크 없이 순수 HTML·CSS·JS로 갑니다(정식 버전에서 Next.js로 옮길 예정). 외부 의존은 Google Fonts뿐입니다.
- 무거운 파싱은 Web Worker에서 합니다. 왓츠앱 최대 4만 개, 카톡은 그 이상도 나옵니다.
- 모바일(390px)에서 가로 스크롤이 생기면 안 됩니다.
- `prefers-reduced-motion`을 지킵니다.

---

## 5. 남은 일

- 실제 대화 파일로 장면 사전 기준 다듬기(오탐 줄이기)
- 새 인증서 제목의 영어 · 일본어 번역
- Supabase에서 `ai-pilot` · `scene-recap` 함수와 관련 비밀값 삭제, 제거 마이그레이션 적용(`supabase/README.md`)

---

## 6. 결정 필요 (Hans)

- 동점 규칙: 대결 라운드는 2% 이내면 무승부
- 공유 링크 서버(Supabase) 계속 사용 여부

---

## 7. 작업 방식

- 브랜치: 디자인은 `design/…`, 기능은 `func/…`. main에는 PR로 합칩니다. 작은 수정은 main에 바로 올려도 되지만 서로의 파일 영역은 건드리지 마세요.
- 커밋 메시지는 한국어, 앞에 `[design]` 또는 `[func]`를 붙입니다.
- 끝나면 `node tests/run.js`를 돌리고, 데스크톱과 390px 폭에서 세 페이지를 열어 콘솔 오류가 없는지 봅니다.
- 이 문서의 해당 장(데이터 형태, 할 일)을 같이 고치고, 아래에 한 줄을 남깁니다.

## 변경 기록

`docs/CHANGELOG.md`에 있습니다. 작업이 끝나면 그 파일 맨 끝에 `[design]` 또는 `[func]` 한 줄을 남깁니다.

## 팀 대시보드 (12-22)
`team/index.html`(thisbang.com/team/, 검색 제외) · `supabase/functions/team-dashboard` · 마이그레이션 `20261222000100_team_dashboard.sql`. 사용자 = 브라우저의 무작위 기기 번호 `ibang-device`(분석 시작 때 `analysis-start`로 {id, device}), 광고 노출 = 광고 칸이 광고를 요청할 때 {ad, place, status, device}. 둘 다 `config.measureDevices`가 true일 때만 보냄(서버 배포 뒤 켬, 순서는 supabase/README.md). 팀 비밀번호는 Supabase 비밀값 `TEAM_DASHBOARD_PASSWORD`.

대시보드 2: 이벤트 표 `ibang_events`(마이그레이션 `20261222000200_team_events.sql`). 클라이언트는 `analytics.js`의 `ibTrack`이 정해진 이름(visit · upload_start · upload_error · analysis_done · stats_finished · certs_open · card_image · card_link · pack_link · shared_open)만 서버로도 보냄. 새 이벤트를 더하려면 analytics.js `EV`, analysis-start `EVENTS`, 표의 check 세 곳을 같이.

시상식 듀오 화면(12-23): `awards.duo.net` = {nodes: [사람 번호, 메시지 수] 최대 12명, edges: [x, y, x→y 답장, y→x 답장, 예상 대비 배수]}. 숫자만이라 스냅숏에 들어감. 그림은 award-show.js `network()`: 방향별 굽은 선 · 굵기 = 답장 수 · 색 = 배수(1.3배↑ 파랑, 0.8배↓ 점선), 아래에 듀오 말고 숨은 1:1 상위 3쌍. 읽씹 곡선은 뺌.

## 최고의 순간 제거 (12-23)
- 장면 엔진(`assets/js/scenes/` 전체: recap · scene-bank · moments · gather · one-liner · trivia …)과 그 테스트를 지움. 흐름: 통계 → 시상식 → 칭호. `Engine.issueMoments`는 없음, 대신 `issuePeople`(사람 정보만).
- `runRecap`은 장면을 찾지 않음: `evals`는 늘 빈 배열, `quotes`에는 `_awards`만.
- 유행어 카드가 쓰던 말 목록 · 묶음 열쇠는 `engine/phrases.js`(전역 `Phrases`)로 옮김.
- 신경망: `engine/quote-model.js`(예전 moment-model.js, 전역 `MomentModel` 그대로) + `engine/quote-pick.js`(전역 `QuotePick`). 쓰는 곳: awards.js 방장의 여는 말, stat-quips.js 부활 첫마디(30일 넘는 침묵이 여럿일 때)와 개점 종소리. 모델은 거친 말 · 성적인 말에 웃김 점수를 높게 주므로 `BLOCK`/`SWEAR`로 걸러 냄. 웃김 점수는 순서를 살짝 바꾸는 정도(가중치 × (0.5 + 0.5 × 웃김)).
- 예전 공유 링크의 최고의 순간 카드는 팩 화면 `#packGrid`에만(새 링크는 칭호만).

- 히어로 그림 글자를 바꾸면 `python3 tools/hero-i18n.py` 로 -ja / -en SVG 다시 생성 (CFG · EN 표에 패스 번호별 글자). 안내 창 번역은 home-tour.js 의 TR / FN 표.

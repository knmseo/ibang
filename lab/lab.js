/* 카드 디자인 실험실 (/lab/) — 해시 기반 랜덤 카드 그림 시험용. 서비스 화면에는 쓰지 않음.
   같은 시드 + 같은 설정이면 항상 같은 카드.
   인증서별 모양 · 수학 모양 · 문서 추상. 세 방식 모두 그림 뒤에 잘린 기관 로고를 깔음. */
(function () {
  'use strict';
  var SPEC = Object.keys(window.SPEC).map(function (k) { return window.SPEC[k]; });
  var NAMES = ['지우', '서연', '하린', '도윤', '민준', '수아', '예준', '하은'];
  /* 실험실 전용: 기관 이름을 하는 일이 바로 보이게 (로고는 원래 기관 것을 그대로 씀) */
  var ISSUER_NAMES = { '국립칭호수여원': '별명 수여원', '대화징계위원회': '채팅 경찰서', '채팅질병관리청': '채팅 병원', '국립채팅언어원': '맞춤법 검사소', 'ㅋㅋ학회': '웃음 연구소',
    '대화문화진흥원': '대화 잘하기 협회', '이모티콘표준원': '이모티콘 연구소', '답장속도측정소': '답장 속도 측정소', '읽씹피해자연대': '읽씹 피해자 모임', '선처요청본부': '늦은 답장 변명 심사소',
    '선톡진흥공사': '먼저 연락하기 협회', '새벽대화보존회': '새벽 수다 동호회', '채팅근로감독청': '채팅 출근부 관리소', '대화취향조사원': '관심사 조사소', '다정표창협회': '다정함 시상식',
    '관계기상청': '우리 사이 날씨 예보', '감정감정원': '감정 표현 심사소', '말빚청산사무소': '약속 지키기 관리소', '단톡민 청원게시판': '단톡방 민원 창구', '단톡금융감독원': '더치페이 관리소',
    '단톡방 인사처': '단톡방 인사팀', '쌍방인증원': '주고받기 인증소', '우정보증보험': '오래된 우정 보증소', '대화자산운용': '대화 저금통', '디지털기록관리청': '대화 기록 보관소' };
  var nameOf = function (iss) { return ISSUER_NAMES[iss] || iss; };
  var W = 316, H = 270;

  /* ---------- 해시 · 난수 ---------- */
  function fnv(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rngOf(s) { var a = fnv(s); return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var pick = function (r, a) { return a[Math.floor(r() * a.length)]; };
  var rr = function (r, a, b) { return a + r() * (b - a); };
  var f1 = function (x) { return Math.round(x * 10) / 10; };

  /* ---------- 색: 그 카드의 마감(이전과 같은 풀) ---------- */

  /* ---------- 카드 종이 색: 크림만이 아니라 여러 가지 (어두운 종이는 글자를 밝게) ---------- */

  /* ---------- 추상 기하 그림 (316×270) ----------
     아주 단순하게: 한 가지 색, 원 · 알약 · 사각 · 호 몇 개를 수학적으로(같은 크기 반복, 등간격, 등차, 대칭) 놓아
     의미만 슬쩍 보이게. 예) 쌍방 = 똑같은 알약 두 개 */
  var ab = {
    c: function (x, y, r, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; },
    pill: function (x, y, len, th, rot, o) { return '<rect x="' + f1(x - len / 2) + '" y="' + f1(y - th / 2) + '" width="' + len + '" height="' + th + '" rx="' + th / 2 + '"' + (rot ? ' transform="rotate(' + rot + ' ' + x + ' ' + y + ')"' : '') + (o ? ' opacity="' + o + '"' : '') + '/>'; },
    rect: function (x, y, w2, h2, rx, o, rot) { return '<rect x="' + x + '" y="' + y + '" width="' + w2 + '" height="' + h2 + '" rx="' + (rx || 0) + '"' + (rot ? ' transform="rotate(' + rot + ' ' + f1(x + w2 / 2) + ' ' + f1(y + h2 / 2) + ')"' : '') + (o ? ' opacity="' + o + '"' : '') + '/>'; },
    p: function (d, o) { return '<path fill-rule="evenodd" d="' + d + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; },
    s: function (d, w2, o) { return '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w2 + '" stroke-linecap="round" stroke-linejoin="round"' + (o ? ' opacity="' + o + '"' : '') + '/>'; },
    circ: function (x, y, r) { return 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z'; }
  };
  var T35 = '.35';
  /* 초승달: 큰 원(ax,ay,R)에서 작은 원(bx,by,r)을 뺀 모양 — 두 원의 교점을 구해 호 두 개로 */
  function crescent(ax, ay, R, bx, by, r) {
    var dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy), a = (R * R - r * r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, R * R - a * a));
    var mx = ax + a * dx / d, my = ay + a * dy / d, x1 = mx + h * dy / d, y1 = my - h * dx / d, x2 = mx - h * dy / d, y2 = my + h * dx / d;
    return 'M' + f1(x1) + ' ' + f1(y1) + 'A' + R + ' ' + R + ' 0 1 0 ' + f1(x2) + ' ' + f1(y2) + 'A' + r + ' ' + r + ' 0 0 1 ' + f1(x1) + ' ' + f1(y1) + 'Z';
  }
  function grid(cols, rows, size, gap, skip, tone) { var w2 = cols * size + (cols - 1) * gap, h2 = rows * size + (rows - 1) * gap, x0 = (W - w2) / 2, y0 = (H - h2) / 2, o = ''; for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) { var k = j * cols + i; if (k === skip) continue; o += ab.rect(x0 + i * (size + gap), y0 + j * (size + gap), size, size, size * 0.18, k === tone ? T35 : 0); } return o; }
  /* 인증서(문서 내용) 별 — 키는 MOTIF와 같음 */

  /* ---------- 3. 수학: 대칭을 고르고 다항식 곡선이 모양 창의 테두리가 됨 ----------
     선대칭: 가운데 세로축 기준 u=|x-가운데|/반폭, 윗변 y = p(u) → 좌우 대칭 (아치 · 지붕 · 물결 지붕)
     점대칭: 윗변 y = p(u)(u는 -1~1), 아랫변은 윗변을 가운데 기준 180° 돌린 것. 자르는 곡선은 홀수 다항식
     회전대칭: r(θ) = Rmin + (Rmax-Rmin)·정규화(p(cos nθ)) → n겹 꽃 · 톱니 · 별
     곡선은 값 범위를 정규화해서 항상 그림 칸(316×270) 안에 맞게 늘이고 줄임 */
  /* 정규화: 구간에서 곡선을 샘플해 0~1로 */
  var pt = function (x, y) { return f1(x) + ' ' + f1(y); };
  /* 좋았던 모양 쪽으로 가중치: 점대칭(렌즈 · 모래시계 · 나비넥타이 · S홈) > 선대칭(높은 아치 · 물결 지붕) > 회전대칭(별 터짐) */
  /* 면적 검사: 모양이 그림 칸의 40% 미만이면 다시 뽑음(같은 난수 흐름이라 결과는 늘 같음). 조각은 8~30%를 목표로 */
  /* ---------- 직접 디자인한 모양 (316×270) ----------
     꽃처럼 보이는 회전대칭과 어색한 선대칭 대신, 손으로 그린 기하 모양. 해시로는 좌우 반전 · (일부) 상하 반전만 */
  
  function shapeMaskCss(sh) {
    var inner = sh.inner || '<path fill-rule="evenodd" d="' + sh.path + '"/>', cover = sh.par && sh.par !== 'none';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (sh.w || W) + ' ' + (sh.h || H) + '" preserveAspectRatio="' + (sh.par || 'none') + '"><g fill="#000"' + (sh.tf ? ' transform="' + sh.tf + '"' : '') + '>' + inner + '</g></svg>';
    var u = "url('data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + "')", pos = ' 50% 50%/' + (cover ? 'cover' : '100% 100%') + ' no-repeat;';
    return '-webkit-mask:' + u + pos + 'mask:' + u + pos;
  }
  var SHAPE = function (sh, fill, light) { var w = sh.w || W, h = sh.h || H;
    return '<div class="lab-shape" style="background:' + fill + ';' + shapeMaskCss(sh) + '"><i class="tc-grain"></i></div>' +
    (light ? '<svg class="lab-line" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="' + (sh.par || 'none') + '" aria-hidden="true"><g fill="none" stroke="' + (light === 'dark' ? 'rgba(255,255,255,.4)' : 'rgba(39,39,39,.28)') + '" stroke-width="1.2"' + (sh.tf ? ' transform="' + sh.tf + '"' : '') + '>' + (sh.inner || '<path d="' + sh.path + '"/>') + '</g></svg>' : ''); };

  /* ---------- 5. 인증서별 모양: 8가지 묶음 ----------
     인증서마다 묶음 하나(+ 변형)를 정해 두고, 시드로 비율 · 간격 · 모서리 · 방향만 바꿈.
     그림은 늘 한 덩어리(마감 채움), 모서리는 볼록한 곳만 골라서 둥글게 */
  var FAM_INFO = {
    stairs: ['계단', '쌓임 · 성장 · 연속'], twins: ['쌍둥이', '둘 · 쌍방 · 우정'], sky: ['달과 문', '시간대 · 새벽 · 따뜻함'], ribbon: ['리본', '감정 · 물결 · 롤러코스터'],
    kk: ['ㅋ 블록', '웃음 · 초성'], bubbles: ['말풍선', '말 많음 · 부호 · 이모티콘'], dial: ['시계', '답장 속도 · 기다림'], tiles: ['타일', '규칙 · 정산 · 정리']
  };
  var FAM_OF = {
    R001: 'tiles', R002: 'kk:g', R003: 'ribbon', R004: 'bubbles:ask', R005: 'bubbles:bang', R006: 'ribbon:coaster', R007: 'kk', R008: 'kk', R009: 'kk', R010: 'bubbles:mono',
    R011: 'bubbles:long', R012: 'bubbles:spam', R013: 'bubbles', R014: 'tiles', R015: 'tiles', R016: 'stairs', R017: 'dial:slow', R018: 'dial:slow', R019: 'dial:slow', R020: 'dial:fast',
    R021: 'sky:night', R022: 'sky:night', R023: 'dial:slow', R024: 'sky:day', R025: 'sky:day', R026: 'sky:night', R027: 'tiles', R028: 'tiles', R029: 'sky:day', R030: 'sky:day',
    R031: 'tiles', R032: 'tiles', R033: 'tiles', R034: 'tiles', R035: 'tiles', R036: 'twins', R037: 'twins:equal', R038: 'tiles', R039: 'kk', R040: 'kk',
    R041: 'bubbles', R042: 'bubbles:spam', R043: 'dial:fast', R044: 'dial:fast', R045: 'dial:fast', R046: 'dial:fast', R047: 'stairs', R048: 'dial:slow', R049: 'sky:night', R050: 'sky:night',
    R051: 'sky:day', R052: 'tiles', R053: 'sky:day', R054: 'ribbon', R055: 'ribbon', R056: 'bubbles', R057: 'bubbles:bang', R058: 'tiles', R059: 'tiles', R060: 'tiles',
    R061: 'twins:three', R062: 'stairs', R063: 'twins', R064: 'stairs', R065: 'stairs', R066: 'tiles', R067: 'kk:g', R068: 'ribbon', R069: 'kk:two', R070: 'kk',
    R071: 'kk:two', R072: 'kk:two', R073: 'tiles', R074: 'tiles', R075: 'bubbles:long', R077: 'dial:slow', R078: 'dial:fast', R079: 'sky:night', R080: 'sky:night', R081: 'sky:night',
    R082: 'twins', R083: 'ribbon', R084: 'tiles', R085: 'bubbles', R086: 'ribbon', R087: 'dial:slow', R088: 'tiles', R089: 'tiles', R090: 'stairs', R091: 'bubbles',
    R092: 'twins:equal', R093: 'twins:equal', R094: 'bubbles', R095: 'stairs', R096: 'stairs', R097: 'stairs', R098: 'tiles', R099: 'bubbles:bang', R100: 'kk:two', R101: 'bubbles:spam',
    R102: 'dial:slow', R103: 'dial:slow', R104: 'dial:slow', R105: 'dial:slow', R106: 'dial:slow', R107: 'sky:night', R108: 'stairs:down', R109: 'sky:day', R110: 'tiles', R111: 'twins:unequal',
    R112: 'stairs:down', R113: 'kk:g', R114: 'bubbles:dots', R115: 'ribbon', R116: 'bubbles:ask', R117: 'bubbles:bang', R118: 'bubbles:dots', R119: 'ribbon:coaster', R120: 'kk', R121: 'bubbles'
  };
  var famOf = function (id) { var v = (FAM_OF[id] || 'tiles').split(':'); return { fam: v[0], v: v[1] || '' }; };

  /* 직각 다각형 → 볼록한 꼭짓점만 둥근 경로 (rad: 꼭짓점별 반지름 배열 또는 함수) */
  function roundPoly(P, rad) {
    var n = P.length, A = 0, i, o = '';
    for (i = 0; i < n; i++) { var p = P[i], q = P[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
    for (i = 0; i < n; i++) {
      var a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1];
      var lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1, cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      var rv = typeof rad === 'function' ? rad(i) : rad[i] || 0; if (cr * A <= 0) rv = 0; rv = Math.min(rv, lu / 2, lv / 2);
      var s = [b[0] + ux / lu * rv, b[1] + uy / lu * rv], e = [b[0] + vx / lv * rv, b[1] + vy / lv * rv], K = 0.5523;
      o += (i ? 'L' : 'M') + pt(s[0], s[1]) + (rv ? 'C' + pt(s[0] + (b[0] - s[0]) * K, s[1] + (b[1] - s[1]) * K) + ' ' + pt(e[0] + (b[0] - e[0]) * K, e[1] + (b[1] - e[1]) * K) + ' ' + pt(e[0], e[1]) : '');
    }
    return o + 'Z';
  }
  /* 모서리별 반지름 [왼위, 오위, 오아래, 왼아래] */
  var rectP = function (x, y, w, h, R) { return roundPoly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], R || [0, 0, 0, 0]); };
  var circP = function (x, y, r) { return 'M' + pt(x - r, y) + 'a' + f1(r) + ' ' + f1(r) + ' 0 1 0 ' + f1(2 * r) + ' 0a' + f1(r) + ' ' + f1(r) + ' 0 1 0 ' + f1(-2 * r) + ' 0Z'; };
  var PP = function (d) { return '<path fill-rule="evenodd" d="' + d + '"/>'; };
  /* 모서리 무늬: 몇 개만 둥글게 (그림 5처럼 한두 곳) */
  var CORNERS = [[1, 0, 0, 0], [0, 0, 0, 1], [0, 0, 1, 1], [1, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 0], [1, 1, 0, 0]];
  var cornerR = function (r, k) { var c = pick(r, CORNERS); return c.map(function (x) { return x * k; }); };
  /* 점 집합에 변환: 좌우 반전 · 180° 회전 */
  var xf = function (P, mx, rot) { return P.map(function (p) { var x = p[0], y = p[1]; if (rot) { x = W - x; y = H - y; } if (mx) x = W - x; return [x, y]; }); };

  var GEN = {
    /* 1. 계단 — 기둥 n개, 높이는 등차. 붙은 계단 또는 띄운 막대. 하락(down)은 반대 방향 */
    stairs: function (r, v) {
      var n = pick(r, [2, 3, 3, 4]), m = pick(r, [0, 0, 16, 24]), b = rr(r, 0.24, 0.44), k = rr(r, 10, 24), sep = v === 'bars' || r() < 0.25, g = sep ? rr(r, 8, 14) : 0;
      var cw = (W - 2 * m - g * (n - 1)) / n, Hh = H - 2 * m, hs = [], i, out = '', rot = v !== 'bars' && r() < 0.5, mx = v === 'down';
      for (i = 0; i < n; i++) hs.push(Hh * (b + (1 - b) * i / (n - 1)));
      if (sep) { for (i = 0; i < n; i++) { var x = m + i * (cw + g), P = xf([[x, H - m - hs[i]], [x + cw, H - m - hs[i]], [x + cw, H - m], [x, H - m]], mx, rot); out += PP(roundPoly(P, [k, k, 0, 0])); } }
      else {
        var P2 = [[m, H - m]]; for (i = 0; i < n; i++) { P2.push([m + i * cw, H - m - hs[i]]); P2.push([m + (i + 1) * cw, H - m - hs[i]]); } P2.push([W - m, H - m]);
        P2 = xf(P2, mx, rot); out = PP(roundPoly(P2, function () { return r() < 0.6 ? k : 0; }));
      }
      return { inner: out, note: n + '단 ' + (sep ? '막대' : '계단') + ' · 높이 ' + Math.round(b * 100) + '%→100%' + (mx ? ' · 내려감' : '') + (rot ? ' · 위에 매달림' : '') };
    },
    /* 2. 쌍둥이 아치 — 같은 폭, 높이만 다름(같음 · 다름 · 셋) */
    twins: function (r, v) {
      var k = v === 'three' ? 3 : 2, m = pick(r, [0, 12, 20]), mb = pick(r, [0, 0, m]), g = rr(r, 10, 24), w = (W - 2 * m - g * (k - 1)) / k, rad = w / 2, Hh = H - m - mb;
      var base = rr(r, 0.82, 1), hs = [], i, pill = r() < 0.3, flip = r() < 0.28, out = '';
      for (i = 0; i < k; i++) hs.push(Hh * base * (v === 'equal' ? 1 : v === 'unequal' ? (i ? rr(r, 0.42, 0.58) : 1) : rr(r, 0.68, 1)));
      if (v !== 'equal' && v !== 'unequal' && Math.abs(hs[0] - hs[k - 1]) < Hh * 0.08) hs[0] *= 0.78;
      if (r() < 0.5) hs.reverse();
      for (i = 0; i < k; i++) {
        var x = m + i * (w + g), bot = H - mb, top = bot - hs[i], rb = pill ? rad : rr(r, 0, 10), d;
        if (pill) { var t2 = top + (i % 2 ? rr(r, 0, 20) : 0); d = 'M' + pt(x, t2 + rad) + 'A' + f1(rad) + ' ' + f1(rad) + ' 0 0 1 ' + pt(x + w, t2 + rad) + 'V' + f1(bot - rad) + 'A' + f1(rad) + ' ' + f1(rad) + ' 0 0 1 ' + pt(x, bot - rad) + 'Z'; }
        else d = 'M' + pt(x, top + rad) + 'A' + f1(rad) + ' ' + f1(rad) + ' 0 0 1 ' + pt(x + w, top + rad) + 'V' + f1(bot - rb) + 'Q' + pt(x + w, bot) + ' ' + pt(x + w - rb, bot) + 'H' + f1(x + rb) + 'Q' + pt(x, bot) + ' ' + pt(x, bot - rb) + 'Z';
        out += PP(d);
      }
      return { inner: out, tf: flip ? 'translate(0 ' + H + ') scale(1 -1)' : '', note: k + '개 ' + (pill ? '알약' : '아치') + ' · 높이 ' + hs.map(function (h) { return Math.round(h / Hh * 100); }).join('/') + '%' + (flip ? ' · 뒤집힘' : '') };
    },
    /* 3. 달과 문 — 밤: 아치 문 + 달(원 또는 초승달) · 낮: 큰 반원(해 뜨는 언덕) + 해 */
    sky: function (r, v) {
      var side = r() < 0.5, out, note;
      if (v === 'day') {
        /* 해가 언덕 꼭대기 위에 오면 사람 모양이 되므로, 언덕은 한쪽으로 · 해는 반대쪽 위로 */
        var R = rr(r, 0.42, 0.52) * W, cx = W * (side ? rr(r, 0.6, 0.72) : rr(r, 0.28, 0.4)), sr = rr(r, 0.13, 0.18) * H, sx = W * (side ? rr(r, 0.14, 0.24) : rr(r, 0.76, 0.86)), sy = rr(r, 0.2, 0.32) * H;
        out = PP('M' + pt(cx - R, H) + 'A' + f1(R) + ' ' + f1(R) + ' 0 0 1 ' + pt(cx + R, H) + 'Z') + PP(circP(sx, sy, sr)); note = '언덕(반원 ' + Math.round(R / W * 100) + '%) + 해';
      } else {
        var aw = rr(r, 0.42, 0.54) * W, ah = rr(r, 0.72, 0.92) * H, mx2 = rr(r, 14, 40), ax = side ? W - mx2 - aw : mx2, rad = aw / 2, mr = rr(r, 0.15, 0.21) * H;
        var mcx = side ? ax / 2 : ax + aw + (W - ax - aw) / 2, mcy = rr(r, 0.24, 0.36) * H, cres = r() < 0.5;
        mcx = Math.max(mr + 10, Math.min(W - mr - 10, mcx));
        out = PP('M' + pt(ax, H) + 'V' + f1(H - ah + rad) + 'A' + f1(rad) + ' ' + f1(rad) + ' 0 0 1 ' + pt(ax + aw, H - ah + rad) + 'V' + f1(H) + 'Z') +
          PP(cres ? crescent(mcx, mcy, mr, mcx + mr * 0.55, mcy - mr * 0.35, mr * 0.86) : circP(mcx, mcy, mr));
        note = '아치 문 ' + Math.round(aw / W * 100) + '×' + Math.round(ah / H * 100) + '% + ' + (cres ? '초승달' : '보름달');
      }
      return { inner: out, note: note };
    },
    /* 4. 리본 — 가운데 선이 S(코사인 이징) 또는 롤러코스터(사인), 세로 두께는 일정 */
    ribbon: function (r, v) {
      var kind = v === 'coaster' ? pick(r, ['S', 'wave', 'wave']) : pick(r, ['S', 'S', 'wave', 'double']), mL = pick(r, [0, 0, rr(r, 10, 30)]), mR = pick(r, [0, 0, rr(r, 10, 30)]), w = W - mL - mR, C, th, out = '';
      if (kind === 'wave') { var A = rr(r, 0.16, 0.24) * H, f = rr(r, 0.85, 1.35), ph = rr(r, 0, 6.28); th = rr(r, 0.34, 0.44) * H; C = function (x) { return H / 2 + A * Math.sin(2 * Math.PI * f * (x - mL) / w + ph); }; }
      else { var y0 = rr(r, 0.66, 0.8) * H, y1 = rr(r, 0.2, 0.34) * H, sh = rr(r, 1, 2.2); th = (kind === 'double' ? rr(r, 0.22, 0.28) : rr(r, 0.42, 0.56)) * H;
        C = function (x) { var t = Math.min(1, Math.max(0, (x - mL) / w)), e = (1 - Math.cos(Math.PI * t)) / 2; e = e < 0.5 ? Math.pow(2 * e, sh) / 2 : 1 - Math.pow(2 - 2 * e, sh) / 2; return y0 + (y1 - y0) * e; }; }
      var seg = function (dy, t2) { var N = 90, top = [], bot = []; for (var i = 0; i <= N; i++) { var x = mL + w * i / N, c = C(x) + dy; top.push(pt(x, c - t2 / 2)); bot.unshift(pt(x, c + t2 / 2)); } return PP('M' + top.join('L') + 'L' + bot.join('L') + 'Z'); };
      if (kind === 'double') { var gp = rr(r, 0.06, 0.1) * H; out = seg(-(th + gp) / 2, th) + seg((th + gp) / 2, th); } else out = seg(0, th);
      return { inner: out, tf: r() < 0.5 ? 'translate(' + W + ' 0) scale(-1 1)' : '', note: (kind === 'S' ? 'S 곡선' : kind === 'wave' ? '롤러코스터 물결' : '두 줄 리본') + ' · 두께 ' + Math.round(th / H * 100) + '%' };
    },
    /* 5. ㅋ 블록 — 글자를 그대로 쓰지 않고 획을 떼어 놓은 막대 셋(윗줄 · 가운데 · 세로). ㄱㄱ은 윗줄+세로 둘 */
    kk: function (r, v) {
      var k = v === 'two' || v === 'g' ? 2 : 1, m = rr(r, 10, 24), gg = rr(r, 14, 24), gw = (W - 2 * m - gg * (k - 1)) / k, gh = H - 2 * m, out = '', st2 = pick(r, ['a', 'a', 'b']);
      var t = gh * rr(r, 0.26, 0.32) * (k > 1 ? 0.9 : 1), g = t * rr(r, 0.32, 0.48), rk = t * rr(r, 0.28, 0.5), midW = gw * rr(r, 0.5, 0.62), pillV = r() < 0.25;
      for (var j = 0; j < k; j++) {
        var x = m + j * (gw + gg), y = m, vx = x + midW + g, vw = gw - midW - g, R1 = cornerR(r, rk);
        out += PP(rectP(x, y, gw, t, R1));
        if (v === 'g') { var vt = y + t + g; vw = t * rr(r, 1, 1.25); vx = x + gw - vw; out += PP(pillV ? 'M' + pt(vx, vt) + 'H' + f1(vx + vw) + 'V' + f1(y + gh - vw / 2) + 'A' + f1(vw / 2) + ' ' + f1(vw / 2) + ' 0 0 1 ' + pt(vx, y + gh - vw / 2) + 'Z' : rectP(vx, vt, vw, gh - t - g, [0, 0, rk, rk])); continue; }
        var my = st2 === 'a' ? y + t + g : y + (gh - t) * rr(r, 0.45, 0.55), vy = st2 === 'a' ? my : y + t + g;
        out += PP(rectP(x, my, midW, t, [r() < 0.5 ? rk : 0, 0, 0, rk]));
        out += PP(pillV ? 'M' + pt(vx, vy) + 'H' + f1(vx + vw) + 'V' + f1(y + gh - vw / 2) + 'A' + f1(vw / 2) + ' ' + f1(vw / 2) + ' 0 0 1 ' + pt(vx, y + gh - vw / 2) + 'Z' : rectP(vx, vy, vw, y + gh - vy, [0, 0, rk, rk]));
      }
      return { inner: out, note: (v === 'g' ? 'ㄱㄱ 획 둘' : k + '글자 · 획 셋' + (st2 === 'a' ? '' : ' · 세로 길게')) + ' · 두께 ' + Math.round(t / H * 100) + '%' + (pillV ? ' · 세로 알약' : '') };
    },
    /* 6. 말풍선 — 둥근 막대 여러 줄(꼬리 모서리만 각짐). 혼잣말 · 도배 · 장문 · 말줄임(…) · 느낌표 · 물음표 */
    bubbles: function (r, v) {
      var m = rr(r, 12, 26), g = rr(r, 10, 16), iw = W - 2 * m, out = '', note, i;
      var bub = function (x, y, w, h, left, hole) { var k = h * rr(r, 0.32, 0.5), R = left ? [k, k, k, h * 0.08] : [k, k, h * 0.08, k]; return PP(rectP(x, y, w, h, R) + (hole || '')); };
      if (v === 'dots' || v === 'bang' || v === 'ask') {
        var bh = rr(r, 0.7, 0.84) * (H - 2 * m), bw = rr(r, 0.82, 1) * iw, bx = m + (iw - bw) * (r() < 0.5 ? 0 : 1), by = m + (H - 2 * m - bh) * rr(r, 0, 1), cx = bx + bw / 2, cy = by + bh / 2, hole;
        if (v === 'dots') { var dr = Math.min(bh * 0.13, bw * 0.07), sp = dr * rr(r, 2.8, 3.4); hole = [-1, 0, 1].map(function (q) { return circP(cx + q * sp, cy, dr); }).join(''); note = '말줄임 풍선(점 셋)'; }
        else if (v === 'bang') { var pw = bh * 0.15, ph = bh * 0.42, pd = pw * 0.62; hole = rectP(cx - pw / 2, cy - bh * 0.32, pw, ph, [pw / 2, pw / 2, pw / 2, pw / 2]) + circP(cx, cy + bh * 0.25, pd); note = '느낌표 풍선'; }
        else { var qr = bh * 0.2, qt = bh * 0.1, ri = qr - qt, c0 = cy - bh * 0.12; hole = 'M' + pt(cx - qr, c0) + 'A' + f1(qr) + ' ' + f1(qr) + ' 0 1 1 ' + pt(cx, c0 + qr) + 'L' + pt(cx, c0 + ri) + 'A' + f1(ri) + ' ' + f1(ri) + ' 0 1 0 ' + pt(cx - ri, c0) + 'Z' + rectP(cx - qt, c0 + ri, qt, qr - ri + bh * 0.08) + circP(cx - qt / 2, c0 + qr + bh * 0.08 + bh * 0.05 + qt * 0.65, qt * 0.65); note = '물음표 풍선'; }
        out = bub(bx, by, bw, bh, bx < W / 2 - bw / 2 + 1, hole);
        if (r() < 0.5) { var sh2 = H - 2 * m - bh - g; if (sh2 > 24) { var sw2 = iw * rr(r, 0.3, 0.45), ty = by < m + 2 ? by + bh + g : m; out += bub(bx < W / 2 - bw / 2 + 1 ? W - m - sw2 : m, ty, sw2, sh2, false); } }
        return { inner: out, note: note };
      }
      var n = v === 'spam' ? pick(r, [5, 6]) : v === 'long' ? 2 : pick(r, [3, 4, 4, 5]), h = (H - 2 * m - g * (n - 1)) / n, same = rr(r, 0.5, 0.78), lens = [];
      if (v === 'long') { var big = rr(r, 0.64, 0.74) * (H - 2 * m - g), first = r() < 0.5, h1 = first ? big : H - 2 * m - g - big, h2 = H - 2 * m - g - h1, L = r() < 0.5;
        out = bub(m + (L ? 0 : iw * (first ? 0.06 : 0.55)), m, iw * (first ? 0.94 : 0.45), h1, L) + bub(m + (L ? 0 : iw * (first ? 0.55 : 0.06)), m + h1 + g, iw * (first ? 0.45 : 0.94), h2, L);
        return { inner: out, note: '장문 풍선 + 짧은 풍선' };
      }
      for (i = 0; i < n; i++) lens.push(v === 'spam' ? same : v === 'mono' ? rr(r, 0.86, 1) - i * rr(r, 0.06, 0.12) : rr(r, 0.42, 0.9));
      var alt = v === 'mono' || v === 'spam' ? 0 : 1, start = r() < 0.5;
      for (i = 0; i < n; i++) { var left = alt ? (i % 2 === 0) === start : start, w = iw * lens[i]; out += bub(left ? m : W - m - w, m + i * (h + g), w, h, left); }
      return { inner: out, note: n + '줄 ' + (v === 'spam' ? '같은 풍선 반복' : v === 'mono' ? '한쪽 혼잣말' : '주고받기') };
    },
    /* 7. 시계 — 원에서 부채꼴을 뺌. 빠름(fast)은 조금, 느림(slow)은 많이. 두꺼운 고리 · 모서리 사분원도 */
    dial: function (r, v) {
      var kind = pick(r, ['pie', 'pie', 'ring', v === 'slow' ? 'quarter' : 'pie']), cut = v === 'slow' ? rr(r, 130, 240) : rr(r, kind === 'ring' ? 60 : 24, kind === 'ring' ? 90 : 70), a0 = -90 + Math.round(rr(r, -2, 4)) * 30, out, note;
      var arcPt = function (cx, cy, R, deg) { var a = deg * Math.PI / 180; return pt(cx + R * Math.cos(a), cy + R * Math.sin(a)); };
      if (kind === 'quarter') {
        var R = rr(r, 0.86, 0.98) * H, dr2 = rr(r, 0.12, 0.17) * H, c = pick(r, [[0, H], [W, H], [0, 0], [W, 0]]), sx = c[0] ? -1 : 1, sy = c[1] ? -1 : 1;
        out = PP('M' + pt(c[0], c[1]) + 'L' + pt(c[0] + sx * R, c[1]) + 'A' + f1(R) + ' ' + f1(R) + ' 0 0 ' + (sx * sy > 0 ? 1 : 0) + ' ' + pt(c[0], c[1] + sy * R) + 'Z') + PP(circP(W - c[0] - sx * (dr2 + 16), H - c[1] - sy * (dr2 + 16), dr2));
        return { inner: out, note: '모서리 사분원 + 점' };
      }
      var R2 = rr(r, 0.44, 0.5) * H, cx = W / 2 + rr(r, -40, 40), cy = H / 2, big = r() < 0.3;
      if (big) { R2 = rr(r, 0.56, 0.66) * H; cx = r() < 0.5 ? R2 * rr(r, 0.7, 0.9) : W - R2 * rr(r, 0.7, 0.9); cy = H / 2 + rr(r, -20, 20); }
      var a1 = a0 + cut, keep = 360 - cut;
      if (kind === 'ring') { var ri = R2 * rr(r, 0.42, 0.58), mid = (R2 + ri) / 2, tw = (R2 - ri) / 2;
        out = PP('M' + arcPt(cx, cy, R2, a1) + 'A' + f1(R2) + ' ' + f1(R2) + ' 0 ' + (keep > 180 ? 1 : 0) + ' 1 ' + arcPt(cx, cy, R2, a0) + 'A' + f1(tw) + ' ' + f1(tw) + ' 0 0 1 ' + arcPt(cx, cy, ri, a0) + 'A' + f1(ri) + ' ' + f1(ri) + ' 0 ' + (keep > 180 ? 1 : 0) + ' 0 ' + arcPt(cx, cy, ri, a1) + 'A' + f1(tw) + ' ' + f1(tw) + ' 0 0 1 ' + arcPt(cx, cy, R2, a1) + 'Z') + (r() < 0.6 ? PP(circP(cx, cy, ri * rr(r, 0.3, 0.45))) : '');
        note = '고리 · 빈 곳 ' + Math.round(cut) + '°'; void mid;
      } else { out = PP('M' + pt(cx, cy) + 'L' + arcPt(cx, cy, R2, a1) + 'A' + f1(R2) + ' ' + f1(R2) + ' 0 ' + (keep > 180 ? 1 : 0) + ' 1 ' + arcPt(cx, cy, R2, a0) + 'Z'); note = '부채꼴 뺀 원 · ' + Math.round(cut) + '°'; }
      return { inner: out, note: note + (big ? ' · 크게 잘림' : '') };
    },
    /* 8. 타일 — 2×2 또는 3×2 칸, 칸마다 사분원 · 반원 · 원 · 둥근 사각 중 두 가지. 가운데 기준 점대칭(180° 돌린 짝) */
    tiles: function (r) {
      var cr2 = pick(r, [[2, 2], [2, 2], [3, 2]]), C = cr2[0], R = cr2[1], m = pick(r, [0, 0, 12]), g = rr(r, 8, 14), tw = (W - 2 * m - g * (C - 1)) / C, th = (H - 2 * m - g * (R - 1)) / R;
      var kinds = ['q', 'q', 'half', 'sq', 'circ'], ka = pick(r, kinds), kb = pick(r, kinds.filter(function (q) { return q !== ka; })), out = '', used = [];
      var tile = function (x, y, kind, o) {
        if (kind === 'q') { var cx = x + (o % 2 ? tw : 0), cy = y + (o > 1 ? th : 0), sx = o % 2 ? -1 : 1, sy = o > 1 ? -1 : 1; return 'M' + pt(cx, cy) + 'L' + pt(cx + sx * tw, cy) + 'A' + f1(tw) + ' ' + f1(th) + ' 0 0 ' + (sx * sy > 0 ? 1 : 0) + ' ' + pt(cx, cy + sy * th) + 'Z'; }
        if (kind === 'half') { var hz = o % 2; return hz ? 'M' + pt(x, y + (o > 1 ? 0 : th)) + 'A' + f1(tw / 2) + ' ' + f1(th) + ' 0 0 ' + (o > 1 ? 0 : 1) + ' ' + pt(x + tw, y + (o > 1 ? 0 : th)) + 'Z' : 'M' + pt(x + (o > 1 ? tw : 0), y) + 'A' + f1(tw) + ' ' + f1(th / 2) + ' 0 0 ' + (o > 1 ? 0 : 1) + ' ' + pt(x + (o > 1 ? tw : 0), y + th) + 'Z'; }
        if (kind === 'circ') return circP(x + tw / 2, y + th / 2, Math.min(tw, th) / 2);
        var k = Math.min(tw, th) * 0.18; return rectP(x, y, tw, th, [k, k, k, k]);
      };
      for (var j = 0; j < R; j++) for (var i = 0; i < C; i++) {
        var ix = j * C + i, tw2 = (R - 1 - j) * C + (C - 1 - i); if (used[ix]) continue;
        var kind = r() < 0.5 ? ka : kb, o = Math.floor(r() * 4); used[ix] = used[tw2] = 1;
        var x = m + i * (tw + g), y = m + j * (th + g), x2 = m + (C - 1 - i) * (tw + g), y2 = m + (R - 1 - j) * (th + g);
        out += PP(tile(x, y, kind, o)); if (tw2 !== ix) out += PP(tile(x2, y2, kind, kind === 'half' ? (o + 2) % 4 : 3 - o));
      }
      return { inner: out, note: C + '×' + R + ' 타일 · ' + { q: '사분원', half: '반원', sq: '둥근 사각', circ: '원' }[ka] + ' + ' + { q: '사분원', half: '반원', sq: '둥근 사각', circ: '원' }[kb] + ' · 점대칭' };
    }
  };
  function famShape(r, id, force) {
    var f = famOf(id), fam = force && GEN[force] ? force : f.fam, v = force && force !== f.fam ? '' : f.v, g = GEN[fam](r, v);
    return { inner: g.inner, tf: g.tf || '', w: W, h: H, par: 'xMidYMid slice', fam: fam, v: v, sym: 'fam', notes: [FAM_INFO[fam][0] + (v ? ' · ' + v : '') + ' — ' + g.note] };
  }
  /* 작은 아이콘(선택 목록용): 묶음마다 고정 시드로 한 번 */

  /* ---------- 카드 하나 ---------- */
  /* 카드에 쓸 인증서: 하나를 골랐으면 그것만, 아니면 종류 · 모양 묶음으로 거른 것 중에서 */
  function poolOf(st) {
    const available=SPEC;
    const one=available.find(s=>s.id===st.cert);
    if(one)return [one];
    const items=available.filter(s=>st.type==='all'||s.type===st.type);
    return items.length?items:available.slice();
  }
  function normalizeMode(st) {
    if(st.mode==='5'){
      st.fam='';
    }else if(!['point','mirror','sharp','soft','asym','geometry'].includes(st.fam)){
      st.fam='';
    }
    return st;
  }
  function legacyArtwork(random,id,rule,colors){
    const shape=rule==='bars'
      ? {inner:GEN.stairs(random,'bars').inner,par:'xMidYMid slice'}
      : famShape(random,id);
    const fill='radial-gradient(circle at 24% 18%,'+colors[0]+',transparent 68%),linear-gradient(135deg,'+colors[0]+','+colors[1]+' 55%,'+colors[2]+')';
    return SHAPE(shape,fill,false);
  }
  /* 질감 · 반사는 공용 card-fx.js로 옮김(실제 발급 카드도 같이 씀). IB.ticket이 o.labFx를 보고 알아서 덧씌움 */
  const fx=(html)=>html, raster=(root)=>window.CardFx&&CardFx.raster(root);
  const TEX=CardFx.TEX, TEX_KO=CardFx.TEX_KO;
  function texOf(st,i){
    if(TEX_KO[st.tex])return st.tex;
    let v=rngOf(st.seed+'|'+i+'|tex')()*100;
    for(const [k,,w] of TEX){if((v-=w)<0)return k;}
    return 'grain';
  }
  function build(st,i){
    const pool=poolOf(st);
    const order=rngOf(st.seed+'|selection');
    for(let end=pool.length-1;end>0;end--){
      const j=Math.floor(order()*(end+1));
      [pool[end],pool[j]]=[pool[j],pool[end]];
    }
    const spec=pool[i%pool.length];
    const r=rngOf(st.seed+'|'+i);
    const issuer=pick(r,[].concat(spec.issuers||[]).join(',').split(/\s*,\s*/).filter(Boolean))||'국립칭호수여원';
    const design=LabDesign.design(st,i,spec,rngOf,legacyArtwork);
    const edgeIx=1+fnv(st.seed+'|'+i+'|edge')%10;
    let ticket=st.edge==='ticket'||(st.edge==='mixed'&&fnv(st.seed+'|'+i+'|edgeOn')%2===0);
    if(st.flip[i])ticket=!ticket;
    const look={finish:design.name,bg:design.bg,ink:design.ink,paper:design.bg,serial:30000+fnv(st.seed+i)%9999};
    const o={type:spec.type,issuer,issuerName:nameOf(issuer),titleFirst:true,foot2:true,title:spec.name,
      name:pick(r,NAMES),rid:spec.id,look,art:design.art,artBg:design.bg,print:null,
      paper:{bg:design.bg,ink:design.ink},edge:ticket?edgeIx:0,labFx:{kind:design.kind,hue:design.hue,tex:texOf(st,i),lo:design.colors[2],hi:design.colors[0],mid:design.colors[1]}};
    return {o,spec,fin:{name:design.name},fam:design.type,paperName:design.name,
      notes:[design.label+' · '+design.name+' · '+TEX_KO[o.labFx.tex]],edgeName:ticket?IB._edgeNames()[edgeIx-1]:'단순'};
  }

  /* ---------- 화면 ---------- */
  /* 데모 수치: 오른쪽 정보판이 비지 않도록 시드로 만든 가짜 기록(실제 분석 아님) */
  var UNIT = { '칭호': '개', '표창장': '개', '인증서': '건', '고발서': '건', '질병': '개' };
  function demo(c, person, k, seed) {
    var r = rngOf(seed + '|demo|' + person + '|' + k), o = c.o, t = o.type, u = UNIT[t] || '개', pool = ['지우', '서연', '하린', '도윤', '수아', '예준'];
    var v = Math.round(rr(r, 40, 900)), others = pool.filter(function (p) { return p !== person; }).slice(0, 4);
    var ranks = [{ name: person, v: v, me: true }].concat(others.map(function (n) { return { name: n, v: Math.round(v * rr(r, 0.15, 0.85)) }; }));
    var d = { crit: c.spec.crit, unit: u, ranks: ranks, score: rr(r, 0.5, 0.95), parts: { margin: rr(r, 0.5, 1), rare: rr(r, 0.3, 1), fun: rr(r, 0.4, 1) } };
    if (t === '인증서') d.thr = Math.max(1, Math.round(v / rr(r, 2, 9)));
    o.name = person; o.room = '샘플 단톡방'; o.detail = d; o.copy = c.spec.copy || '';
    o.stats = [['기록', v.toLocaleString('ko-KR') + u], ['활동일', Math.round(rr(r, 12, 240)) + '일']];
    return o;
  }

  function stateOf(Q){
    const fam=Q.get('fam');
    return normalizeMode({seed:Q.get('seed')||'ibang',mode:Q.get('mode')==='5'?'5':'3',sym:'auto',edge:Q.get('edge')||'simple',
      type:Q.get('type')||'all',cert:Q.get('cert')||'',fam,tex:Q.get('tex')||'mixed',n:12,flip:{}});
  }
  var fixSym = function (o) { if (/^(line|radial)$/.test(o.sym)) o.sym = 'auto'; return o; };
  window.LAB = { demo: demo, build: build, fx: fx, raster: raster, state: function (q) { return fixSym(stateOf(q)); }, rng: rngOf, pick: pick, rr: rr, famOf: famOf, FAM: FAM_INFO };
  var Q = new URLSearchParams(location.search);
  if (!document.getElementById('grid')) return;
  var st = stateOf(Q);
  fixSym(st);
  var grid = document.getElementById('grid'), seedIn = document.getElementById('seed'), list = document.getElementById('certList'), famBox = document.getElementById('famBox'), certQ = document.getElementById('certQ');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  var TYPE_KO = { '칭호': '칭호', '표창장': '표창장', '인증서': '인증서', '고발서': '고발장', '질병': '진단서' };
  function query(extra) {
    var o = { seed: st.seed, mode: st.mode, sym: st.sym, edge: st.edge, type: st.type, tex: st.tex };
    if (st.cert) o.cert = st.cert; if (st.fam) o.fam = st.fam;
    return new URLSearchParams(Object.assign(o, extra || {}));
  }
  /* ---------- 왼쪽: 인증서 고르기 (모양 묶음 · 종류 · 검색) ---------- */
  function side() {
    famBox.innerHTML=st.mode==='5'?'':['','point','mirror','sharp','soft','asym','geometry'].map(id=>
      '<button type="button" data-fam="'+id+'" aria-pressed="'+(st.fam===id)+'">'+(LabDesign.types[id]||'전체')+'</button>').join('');
    var q = (certQ.value || '').trim().toLowerCase(), html = '<button type="button" class="lab-ci lab-all" data-cert="" aria-pressed="' + (!st.cert && st.type === 'all' && !st.fam) + '">전체에서 무작위</button>';
    ['칭호', '표창장', '인증서', '고발서', '질병'].forEach(function (t) {
      var items = SPEC.filter(function (s) { return s.type === t && (!q || (s.id + ' ' + s.name).toLowerCase().indexOf(q) >= 0); });
      if (!items.length) return;
      html += '<div class="lab-grp"><button type="button" class="lab-gh" data-type="' + t + '" aria-pressed="' + (!st.cert && st.type === t) + '">' + TYPE_KO[t] + ' <s>' + items.length + '</s></button>' +
        items.map(function (s) { return '<button type="button" class="lab-ci" data-cert="' + s.id + '" aria-pressed="' + (st.cert === s.id) + '">' + '<span>' + esc(s.name) + '</span><s>' + s.id.slice(1) + '</s></button>'; }).join('') + '</div>';
    });
    if (html.indexOf('lab-grp') < 0) html += '<p class="lab-empty">맞는 인증서가 없어요</p>';
    list.innerHTML = html;
  }
  function sync() {
    normalizeMode(st);
    var q = query();
    if(location.protocol!=='file:') history.replaceState(null, '', '?' + q);
    document.querySelectorAll('[data-k]').forEach(function (b) { b.setAttribute('aria-pressed', String(st[b.dataset.k]) === b.dataset.v ? 'true' : 'false'); });
    seedIn.value = st.seed; grid.className = 'lab-grid';
    document.getElementById('packLink').href = 'pack.html?' + q;
    var cur = st.cert && SPEC.filter(function (s) { return s.id === st.cert; })[0];
    document.getElementById('labNow').innerHTML = cur ? '<b>' + esc(cur.id + ' ' + cur.name) + '</b> · ' + esc(st.mode==='5'&&LabDesign.certificateType(cur.id)?'인증서 전용 아이콘':LabDesign.types[st.fam]||'수학·다각형') + '<button type="button" data-cert="" aria-label="선택 해제">✕</button>'
      : esc((st.type === 'all' ? '전체' : TYPE_KO[st.type]) + (st.fam ? ' · ' + LabDesign.types[st.fam] : '') + '에서 무작위 ' + st.n + '장');
    side();
  }
  function render() {
    sync(); var html = '';
    for (var i = 0; i < st.n; i++) {
      var c = build(st, i);
      html += '<figure class="lab-item"><div class="lab-card" data-i="' + i + '" role="button" tabindex="0" aria-label="' + esc(c.spec.name) + ' 크게 보기">' + fx(IB.ticket(c.o), c.o) + '</div><figcaption>' +
        (st.cert ? '' : '<b>' + esc(c.spec.id + ' ' + c.spec.name) + '</b>') +
        '<span class="lab-cap"><span>' + esc(c.notes[0]) + '</span>' +
        '<button type="button" class="lab-edge" data-i="' + i + '" aria-pressed="' + (c.o.edge ? 'true' : 'false') + '" title="테두리 · ' + esc(c.edgeName) + '" aria-label="테두리 바꾸기 · 지금 ' + esc(c.edgeName) + '">' + esc(c.edgeName) + '</button></span>' +
      '</figcaption></figure>';
    }
    grid.innerHTML = html; raster(grid);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]');
    if (b) { st[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'edge') st.flip = {}; render(); return; }
    var ce = e.target.closest('[data-cert]');
    if (ce) { var id = ce.dataset.cert; if (!id && ce.classList.contains('lab-all')) { st.type = 'all'; st.fam = ''; } st.cert = id && st.cert === id ? '' : id; st.flip = {}; render(); return; }
    var ty = e.target.closest('[data-type]'); if (ty) { st.type = st.type === ty.dataset.type && !st.cert ? 'all' : ty.dataset.type; st.cert = ''; st.flip = {}; render(); return; }
    var fm = e.target.closest('[data-fam]'); if (fm) { st.fam = fm.dataset.fam;  st.flip = {}; render(); return; }
    var ed = e.target.closest('.lab-edge'); if (ed) { var i = +ed.dataset.i; st.flip[i] = !st.flip[i]; render(); return; }
    if (e.target.closest('#reroll')) { st.seed = Math.random().toString(36).slice(2, 8); st.flip = {}; render(); }
  });
  certQ.addEventListener('input', side);
  /* ---------- 카드 크게 보기: 왼쪽 카드, 오른쪽 수치 · 그래프 (여기서 정보판 디자인도 함께 다듬음) ---------- */
  var open = document.getElementById('labOpen'), openI = -1, lastFocus = null;
  function openCard(i) {
    var c = build(st, i); demo(c, c.o.name, i, st.seed);
    if (open.hidden) lastFocus = document.activeElement; openI = i;
    open.querySelector('.lab-open-card').innerHTML = fx(IB.ticket(c.o), c.o) +
      '<div class="lab-open-acts"><button type="button" data-ib-photo>PNG 저장</button><button type="button" data-lab-share>URL 공유</button></div>' +
      '<div class="lab-open-notes"><b>' + esc(c.spec.id + ' ' + c.spec.name) + '</b><span>' + esc(TYPE_KO[c.spec.type] + ' · ' + c.o.issuerName + ' · ' + c.fin.name + ' · 종이 ' + c.paperName) + '</span>' + c.notes.filter(Boolean).map(function (n) { return '<code>' + esc(n) + '</code>'; }).join('') + '</div>';
    raster(open); var info = open.querySelector('.lab-open-info'); info.innerHTML = IB.ticketInfo(c.o); info.scrollTop = 0;
    open.hidden = false; document.body.classList.add('lab-noscroll');
    if (IB.fit) IB.fit(open); if (IB.infoPlay) IB.infoPlay(info);
    if(location.protocol!=='file:') history.replaceState(null, '', '?' + query({ open: i }));
    open.querySelector('.lab-open-x').focus();
  }
  function closeCard() {
    if (open.hidden) return; open.hidden = true; openI = -1; document.body.classList.remove('lab-noscroll');
    open.querySelector('.lab-open-card').innerHTML = ''; sync();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  grid.addEventListener('click', function (e) { var c = e.target.closest('.lab-card'); if (c) openCard(+c.dataset.i); });
  grid.addEventListener('keydown', function (e) { var c = e.target.closest('.lab-card'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCard(+c.dataset.i); } });
  open.addEventListener('click', function (e) {
    if (e.target === open || e.target.closest('.lab-open-x')) { closeCard(); return; }
    if (e.target.closest('[data-lab-share]')) {
      var t = open.querySelector('.lab-open-card .tk3d'), o = t && IB._t[t.dataset.tid];
      IB.shareLink(location.href, o ? o.title : '카드 디자인 실험실').then(function (r) { if (r === 'copied') IB.toast('URL을 복사했어요'); }).catch(function () { IB.toast('URL을 만들 수 없어요'); });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (open.hidden) return;
    if (e.key === 'Escape') closeCard();
    else if (e.key === 'ArrowRight' && openI < st.n - 1) openCard(openI + 1);
    else if (e.key === 'ArrowLeft' && openI > 0) openCard(openI - 1);
    else if (e.key === 'Tab') { var f = [].slice.call(open.querySelectorAll('button')); if (!f.length) return; var a2 = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a2) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a2.focus(); } }
  });
  document.getElementById('seedForm').addEventListener('submit', function (e) { e.preventDefault(); st.seed = seedIn.value.trim() || 'ibang'; st.flip = {}; render(); });
  render();
  var o0 = +Q.get('open'); if (Q.has('open') && o0 >= 0 && o0 < st.n) openCard(o0);
})();

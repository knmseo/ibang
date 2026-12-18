/* 이방뭐야 통계 카드 인포그래픽 (디자인 담당)
   IB.statViz(card) → 카드 앞면에 넣을 작은 그림 HTML. 카드가 이미 가진 숫자만 씀.
   색은 모두 currentColor라 카드 색을 따라감. */
(function () {
  var IB = window.IB = window.IB || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var wrap = function (h, label) { return '<div class="sv" role="img" aria-label="' + esc(label) + '">' + h + '</div>'; };

  // 100% 막대: 강조 구간 + 나머지
  function meter(share, a, b) {
    share = Math.max(0, Math.min(100, +share || 0));
    return '<div class="sv-meter"><i style="--w:' + share.toFixed(1) + '%"></i></div><div class="sv-ends"><span>' + esc(a) + '</span><span>' + esc(b) + '</span></div>';
  }
  // 점 격자: total개 중 on개 채움
  function dots(on, total, cols, size) {
    var s = '', r = size || 3, gap = r * 2 + 2, rows = Math.ceil(total / cols);
    for (var k = 0; k < total; k++) { var x = (k % cols) * gap + r, y = Math.floor(k / cols) * gap + r; s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (k < on ? '' : ' class="off"') + '/>'; }
    return '<svg class="sv-dots" viewBox="0 0 ' + (cols * gap) + ' ' + (rows * gap) + '" preserveAspectRatio="xMinYMin meet">' + s + '</svg>';
  }

  var cmp = function (svg, a, b, small, label) { return wrap('<div class="sv-comparison">' + svg + '<div class="sv-reading"><span>' + esc(a) + '</span><strong>' + esc(b) + '</strong>' + (small ? '<small>' + esc(small) + '</small>' : '') + '</div></div>', label || (a + ' ' + b)); };
  var one = function (n) { return (Math.round(n * 10) / 10).toLocaleString('ko-KR', { maximumFractionDigits: 1 }); };
  var BUBBLE = 'M4 0h{w}q4 0 4 4v2q0 4-4 4H15l-8 3v-3H4Q0 10 0 6V4Q0 0 4 0Z';
  var D = {
    track: '<svg class="sv-drawing" viewBox="0 0 128 104" aria-hidden="true"><rect class="sv-outline" x="8" y="20" width="112" height="64" rx="32"/><rect class="sv-outline" x="14" y="26" width="100" height="52" rx="26"/><rect class="sv-outline" x="20" y="32" width="88" height="40" rx="20"/><rect class="sv-outline" x="26" y="38" width="76" height="28" rx="14"/><path class="sv-outline" d="M74 66v18"/></svg>',
    clock: '<svg class="sv-drawing" viewBox="0 0 106 100" aria-hidden="true" fill="currentColor"><circle class="sv-outline" cx="53" cy="50" r="39"/><path class="sv-outline" d="M53 18v7m32 25h-7M53 82v-7M21 50h7m25 0V31m0 19 17 10"/><circle cx="53" cy="50" r="4"/></svg>',
    cal: '<svg class="sv-drawing" viewBox="0 0 110 106" aria-hidden="true" fill="currentColor"><rect class="sv-outline" x="13" y="23" width="84" height="67" rx="10"/><path class="sv-outline" d="M13 41h84M33 16v15m43-15v15"/><path d="M35 53h15v12H39l-5 8v-8zm24 0h15v12H63l-5 8v-8z"/></svg>',
    voice: '<svg class="sv-drawing" viewBox="0 0 118 104" aria-hidden="true" fill="currentColor"><rect class="sv-outline" x="4" y="28" width="110" height="48" rx="19"/><circle cx="26" cy="52" r="12"/><path style="fill:var(--paper)" d="M23 46l8 6-8 6z"/><path class="sv-outline" d="M46 49v6m7-10v14m7-23v32m7-25v18m7-30v42m7-26v10m7-13v16m7-23v30m7-18v6"/></svg>',
    bubbles: '<svg class="sv-drawing" viewBox="0 0 117 100" aria-hidden="true" fill="currentColor"><rect class="sv-outline" x="9" y="13" width="101" height="41" rx="12"/><path class="sv-outline" d="M25 54v8l10-8m-10-28h68m-68 8h61m-61 8h44"/><rect x="13" y="71" width="19" height="15" rx="5"/><rect x="38" y="71" width="19" height="15" rx="5"/><rect x="63" y="71" width="19" height="15" rx="5"/><circle cx="91" cy="79" r="1.5"/><circle cx="98" cy="79" r="1.5"/><circle cx="105" cy="79" r="1.5"/></svg>',
    film: '<svg class="sv-drawing" viewBox="0 0 114 106" aria-hidden="true" fill="currentColor"><rect class="sv-outline" x="7" y="20" width="100" height="66" rx="10"/><path class="sv-outline" stroke-dasharray="5 6" d="M17 29h80m-80 48h80"/><path d="M47 38l24 15-24 15z"/></svg>',
    camera: '<svg class="sv-drawing" viewBox="0 0 240 82" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M85 25h15l7-10h26l7 10h15a9 9 0 0 1 9 9v27a9 9 0 0 1-9 9H85a9 9 0 0 1-9-9V34a9 9 0 0 1 9-9Z"/><circle cx="120" cy="47" r="14"/></g></svg>',
    at: '<svg viewBox="24 -5 192 110" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M145 84a41 41 0 1 1 17-35c0 14-7 23-16 23-7 0-10-5-9-12l5-23"/><ellipse cx="122" cy="51" rx="15" ry="19" transform="rotate(24 122 51)"/><path stroke-width="3.5" d="m67 28-12-8m9 24H49m16 15-9 6m116-38 12-8m-8 25h15m-16 15 9 6"/></g></svg>'
  };
  var LEG = '<path d="M-6 51v14l-4 3a5 5 0 0 0 6 8l4-3 4 3a5 5 0 0 0 6-8l-4-3V51"/><path class="sv-chicken-crust" d="M-19 8C-23 13-24 19-22 24c-4 5-4 10-1 15 1 6 6 9 11 11 2 5 7 8 12 6 7 3 13-2 15-7 7-3 10-8 9-14 3-6 2-12-2-16 1-6-3-11-8-13C7-1 0-2-6 1c-5-1-10 2-13 7Z"/><path class="sv-chicken-texture" d="m-13 17 3-2m14 8 3 2m-18 10 2 3m20 4 3-3m-8-26 2 1"/>';
  D.chicken = '<svg viewBox="30 0 180 120" aria-hidden="true"><g class="sv-chicken" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(92 13) rotate(-15) scale(.86)">' + LEG + '</g><g transform="translate(148 6) rotate(16)">' + LEG + '</g><path class="sv-chicken-crust" d="M67 83h106l-9 23q-2 7-10 7H86q-8 0-10-7Z"/><path class="sv-chicken-texture" d="M72 91h96m-65 8 8 5 9-5 9 5 8-5"/><path d="m53 34 7 4m-8 11 7-1m122-20-6 5m11 8h-8" fill="none"/></g></svg>';

  // 막대 (월별 12칸 · 일별 7칸): 최고 칸만 진하게
  function columns(rows, w, gap, h, base, labelSize) {
    var max = Math.max.apply(null, rows.map(function (r) { return r.v; })) || 1, s = '<path class="sv-outline" d="M4 ' + base + 'h' + (rows.length * (w + gap) + 4) + '"/>';
    rows.forEach(function (r, i) {
      var bh = r.v / max * h, x = 6 + i * (w + gap);
      s += '<rect x="' + x + '" y="' + (base - bh).toFixed(1) + '" width="' + w + '" height="' + bh.toFixed(1) + '" rx="2" opacity="' + (r.on ? 1 : .36) + '"><title>' + esc(r.label + ' · ' + fmt(r.v) + '자') + '</title></rect><text x="' + (x + w / 2) + '" y="' + (base + 15) + '" text-anchor="middle" font-size="' + labelSize + '"' + (r.on ? ' font-weight="900"' : '') + '>' + esc(r.label) + '</text>';
    });
    return s;
  }
  function bell(top) { // 표준정규분포에서 상위 top% 지점
    var p = Math.max(.1, Math.min(99.9, top)) / 100, z = (function (q) { var lo = -4, hi = 4; for (var k = 0; k < 40; k++) { var m = (lo + hi) / 2, cdf = .5 * (1 + erf(m / Math.SQRT2)); if (1 - cdf > q) lo = m; else hi = m; } return (lo + hi) / 2; })(p);
    function erf(x) { var t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
    var X = function (zz) { return 120 + zz * 36; }, Y = function (zz) { return 75 - 59 * Math.exp(-zz * zz / 2); }, line = '', fill = '';
    for (var zz = -3; zz <= 3.0001; zz += .05) { line += (line ? 'L' : 'M') + X(zz).toFixed(1) + ' ' + Y(zz).toFixed(1); if (zz >= z) fill += (fill ? 'L' : 'M') + X(zz).toFixed(1) + ' ' + Y(zz).toFixed(1); }
    var zx = X(z).toFixed(1), zy = Y(z).toFixed(1);
    return '<svg viewBox="0 0 240 100" aria-hidden="true"><path d="M' + zx + ' 75' + fill.replace(/^M/, 'L') + 'L228 75Z" opacity=".3"/><path class="sv-outline" d="' + line + 'M12 75H228"/><path class="sv-outline" d="M' + zx + ' ' + zy + 'V75" stroke-dasharray="3 4"/><circle cx="' + zx + '" cy="' + zy + '" r="3"/><text x="228" y="94" text-anchor="end">상위 ' + one(top) + '%</text></svg>';
  }

  IB.statViz = function (c) {
    switch (c.kind) {
      case 'opening': { // 1년 365칸 중 지난 날 (첫 대화가 없을 때만)
        var d = Math.min(365, c.dplus || 0);
        return wrap(dots(d, 365, 37, 3.2) + '<div class="sv-ends"><span>1월 1일</span><span>' + d + ' / 365일</span></div>', '1년 365일 중 ' + d + '일');
      }
      case 'peakPeriod': {
        if (c.period === 'day' && c.around) return '<div class="sv sv-viz" role="img" aria-label="최다 활동일 전후 7일 글자 수"><svg viewBox="0 0 240 100" aria-hidden="true">' + columns(c.around.map(function (r) { return { label: r.label, v: r.chars, on: r.on }; }), 30, 1, 55, 75, 10) + '</svg></div>';
        var mo = (c.monthlyChars || []).map(function (v, i) { return { label: String(i + 1), v: v, on: c.label === (i + 1) + '월' }; });
        return '<div class="sv" role="img" aria-label="' + esc(c.label) + ' 글자 수가 가장 많았던 달"><svg class="sv-drawing" viewBox="0 0 240 80" aria-hidden="true" fill="currentColor">' + columns(mo, 12, 7, 54, 61, 8) + '</svg></div>';
      }
      case 'total': { // 말풍선 한 줄 0.91cm로 쌓은 높이 → 아파트 층
        var m = c.total * 0.0091, fl = Math.max(1, Math.round(m / 3)), b = '';
        for (var k = 0; k < 7; k++) b += '<path transform="translate(' + (k % 2 ? 18 : 13) + ' ' + (8 + k * 13) + ')" d="' + BUBBLE.replace('{w}', 34 + k * 2) + '" opacity="' + (.48 + k * .075).toFixed(3) + '"/>';
        return cmp('<svg class="sv-drawing" viewBox="0 0 112 104" aria-hidden="true">' + b + '<path class="sv-outline" d="M100 10v84M96 15l4-5 4 5m-8 74 4 5 4-5M8 100h100"/><path class="sv-outline" d="M72 96V57h15v39m-11-32h7m-7 6h7m-7 6h7m-7 6h7m-7 6h7"/></svg>', '아파트 약', fmt(fl) + '층', '층당 3m 기준');
      }
      case 'chars': {
        var km = (c.meters || c.total * 0.0053), laps = km / 400;
        return cmp(D.track, '운동장 약', one(laps) + '바퀴', '400m 트랙 기준');
      }
      case 'laugh': { // 줄자 + 50m 수영장 개수
        var lm = c.meters || 0, marks = [['버스', 12], ['수영장', 50], ['달리기', 100], ['남산타워', 236], ['롯데월드타워', 555], ['1km', 1000], ['5km', 5000]];
        var max = Math.max(lm, 20) * 1.09, near = marks.filter(function (x) { return x[1] < max; }).slice(-3), pools = lm / 50, show = Math.min(6, Math.max(1, Math.ceil(pools))), ps = '';
        for (var q = 0; q < show; q++) { var f = Math.max(0, Math.min(1, pools - q)); ps += '<g transform="translate(' + (5 + q * 60) + ' 5)" fill="none" stroke="currentColor" stroke-width="2"><rect width="52" height="28" rx="5" opacity=".62"/><rect width="' + (52 * f).toFixed(2) + '" height="28" rx="4" fill="currentColor" opacity=".28" stroke="none"/><path d="M8 9q4-4 9 0t9 0t9 0t9 0M8 19q4-4 9 0t9 0t9 0t9 0" opacity=".8"/></g>'; }
        return '<div class="sv sv-laugh"><div class="sv-ruler2" role="img" aria-label="길이 비교"><div class="sv-ruler2-bar"><span style="--length:' + Math.min(100, lm / max * 100).toFixed(2) + '%"></span></div>' + near.map(function (x) { return '<span class="sv-ruler2-tick" style="--position:' + (x[1] / max * 100).toFixed(2) + '%"><b></b>' + esc(x[0]) + '<small>' + fmt(x[1]) + 'm</small></span>'; }).join('') + '</div><div class="sv-pool"><svg viewBox="0 0 ' + (show * 60 + 2) + ' 38" aria-hidden="true">' + ps + '</svg><strong>50m 수영장 약 ' + one(pools) + '개 길이</strong></div></div>';
      }
      case 'photos': { // 폴라로이드 더미
        var n2 = Math.min(5, Math.max(2, Math.ceil(Math.log10((c.total || 1) + 1) * 2))), s2 = '', rot = [-6, 8, -4, 10, -2];
        for (var j = 0; j < n2; j++) s2 += '<g transform="translate(' + (16 + j * 34) + ' ' + (20 + (j % 2) * 8) + ') rotate(' + rot[j] + ')"><rect width="58" height="66" rx="3" class="pol"/><rect x="5" y="5" width="48" height="44" class="pic"/></g>';
        return wrap('<svg class="sv-pol" viewBox="0 0 230 110">' + s2 + '</svg>', '사진 ' + fmt(c.total) + '장');
      }
      case 'burst': { // 10분 시계: 1분 1칸, 메시지 점
        var cnt = c.count || 0, per2 = cnt / 10, s3 = '';
        for (var t = 0; t < 10; t++) { var a = (t / 10) * Math.PI * 2 - Math.PI / 2, x1 = 55 + Math.cos(a) * 44, y1 = 55 + Math.sin(a) * 44; s3 += '<circle cx="' + x1.toFixed(1) + '" cy="' + y1.toFixed(1) + '" r="' + Math.min(9, 2 + per2 / 3).toFixed(1) + '"/>'; }
        return wrap('<div class="sv-row"><svg class="sv-clock" viewBox="0 0 110 110"><circle cx="55" cy="55" r="44" class="ring"/>' + s3 + '<path d="M55 55V22M55 55l16 9" class="hand"/></svg><div class="sv-note">10분 동안<br><b>' + one(per2) + ' / 분</b></div></div>', '10분 동안 ' + fmt(cnt) + '개');
      }
      case 'drip': { // 반응한 사람 수만큼 웃는 얼굴
        var k2 = Math.min(12, c.count || 0), fc = '';
        for (var z = 0; z < k2; z++) fc += '<span class="sv-face" style="animation-delay:' + (z * 0.08) + 's">ㅋ</span>';
        return wrap('<div class="sv-faces">' + fc + '</div><div class="sv-ends"><span>2분 안에 웃은 사람</span><span>' + c.count + '명</span></div>', c.count + '명 반응');
      }
      case 'photoDay': return wrap(D.camera + '<div class="sv-meter"><i style="--w:' + Math.min(100, c.share || 0).toFixed(1) + '%"></i></div><div class="sv-ends"><span>이날 사진 ' + fmt(c.total) + '장</span><span>전체의 ' + one(c.share) + '%</span></div>', '사진이 가장 많았던 날');
      case 'percentile': return '<div class="sv sv-viz" role="img" aria-label="정규분포에서 상위 ' + one(c.topPercent) + '%">' + bell(c.topPercent) + '</div>';
      case 'continuous': return cmp(D.clock, '1분에 약', one(c.count / Math.max(1, c.minutes)) + '개', '예상 배터리 소모 약 ' + Math.round(c.minutes / 6) + '%p');
      case 'word': return cmp(D.cal, '하루 평균 약', one(c.count / Math.max(1, c.days || 1)) + '회', '대화 기록 ' + fmt(c.days || 1) + '일 기준');
      case 'shortLong': return wrap('<div class="sv-split"><i style="width:' + c.short + '%;opacity:1"></i><i style="width:' + c.middle + '%;opacity:.45"></i><i style="width:' + c.long + '%;opacity:.2"></i></div><div class="sv-legend"><span>단답 ' + one(c.short) + '%</span><span>중간 ' + one(c.middle) + '%</span><span>장문 ' + one(c.long) + '%</span></div>', '메시지 길이별 비율');
      case 'longest': { var sec = Math.round((c.v || 0) / 5); return cmp(D.voice, '음성 메시지로 읽으면', Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), '', '음성 메시지로 읽으면 약 ' + Math.floor(sec / 60) + '분 ' + (sec % 60) + '초'); }
      case 'median': {
        var ratio = c.longest && c.median ? c.longest / c.median : 0;
        return ratio ? cmp(D.bubbles, '최장 말풍선 1개에', '약 ' + one(ratio) + '개', '평소 말풍선(중앙값) 기준') : cmp(D.bubbles, '한 줄 20자 기준', one((c.median || 0) / 20) + '줄', '');
      }
      case 'silence': return cmp(D.film, '어벤져스: 엔드게임', '약 ' + one((c.minutes || 0) / 181) + '회', '1회 3시간 1분 기준');
      case 'settlement': return '<div class="sv sv-viz" role="img" aria-label="치킨 상자">' + D.chicken + '</div>';
      case 'tagged': return '<div class="sv sv-viz" role="img" aria-label="골뱅이">' + D.at + '</div>';
      case 'echo': case 'linker': case 'domain': { // 횟수 아이콘 줄
        var cnt2 = Math.min(30, c.count || 0), glyph = c.kind === 'echo' ? '“' : '↗', g = '';
        for (var y = 0; y < cnt2; y++) g += '<span>' + glyph + '</span>';
        return wrap('<div class="sv-tally">' + g + (c.count > 30 ? '<em>+' + fmt(c.count - 30) + '</em>' : '') + '</div>', fmt(c.count) + '회');
      }
      case 'english': return wrap(meter(c.share, esc(c.name) + ' ' + Math.round(c.share) + '%', '나머지'), '전체 영문자 중 비중');
      default: return '';
    }
  };
})();

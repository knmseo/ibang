/* 이방뭐야 통계 인포그래픽 키트 (디자인 담당)
   IB.viz.*  : 모든 통계 카드가 같이 쓰는 그래프 부품 9가지. 같은 색 · 굵기 · 글자 · 움직임 규칙.
     bars   가로 막대 순위      → 왼쪽에서 자라남 (위부터 차례로)
     duo    두 값 가로 막대     → 두 막대가 엇갈려 자라남
     cols   세로 막대 · 칸 쌓기 → 바닥에서 솟음 (왼쪽부터) / 칸이 하나씩 쌓임
     heat   요일 × 시간 칸      → 0시부터 23시로 하루가 지나가듯 켜짐
     line   꺾은선 (시간 흐름)  → 왼쪽부터 선이 그려지고, 선이 지나간 뒤 점 · 이름이 뜸
     meter  진행 막대           → 차오르고, 지나간 눈금이 차례로 켜짐
     split  100% 나눔 막대      → 한 칸씩 이어서 채워짐
     tiles  단위 타일 (n칸)     → 타일이 하나씩 톡톡 튀어나옴
     stack  상자 쌓기           → 위에서 하나씩 떨어져 아래부터 쌓임
     track  400m 트랙           → 바퀴마다 레인을 따라 선이 달리고, 끝에 러너 점
     ruler  거리 선 + 기준점    → 선이 뻗으며 지나간 기준점이 차례로 켜지고, 끝에 값
     timeline 시작 → 끝         → 선이 시간 순서로 뻗고, 지나는 자리마다 메시지 양 막대가 솟음
     map    2차원 지도 · 지나온 길 → 사람마다 길이 차례로 그려지고, 지금 위치 점 · 이름이 뜸
     ladder 기준 사이에 끼기     → 기준 막대가 자라고, '우리' 줄이 사이를 벌리며 들어와 막대가 자람
     matrix 짝 행렬              → 칸이 대각선 바깥으로 차례로 켜짐
     space3d 3D 공간(캔버스)     → 기간 순서로 길이 자라고 천천히 돎, 끌어서 돌림 (IB.viz.mount)
     bell   분포 곡선           → 곡선이 그려지고, 상위 구간이 칠해진 뒤 핀이 꽂힘
   움직임은 모두 .card.in 이 붙을 때의 transition이라 사진 저장 때는 끝 모습 그대로. 순서는 --d(ms).
   IB.statViz(card, ctx) → 카드 종류별 그래프. 카드가 이미 가진 숫자만 씀. */
(function () {
  var IB = window.IB = window.IB || {};
  var esc = function (s) { return IB.esc(s); };
  var fmt = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var one = function (n) { return (Math.round(n * 10) / 10).toLocaleString('ko-KR', { maximumFractionDigits: 1 }); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var r1 = function (n) { return (Math.round(n * 10) / 10).toFixed(1); };
  var box = function (cls, inner, label) { return '<div class="vz ' + cls + '"' + (label ? ' role="img" aria-label="' + esc(label) + '"' : '') + '>' + inner + '</div>'; };
  function cap(a, b) { return '<div class="vz-cap"><span>' + esc(a || '') + '</span><span>' + esc(b || '') + '</span></div>'; }

  /* 가로 막대: rows [{name, label, share 0–100, on}] (on이 없으면 첫 줄만 강조) */
  function bars(rows, o) {
    o = o || {};
    return box('vz-bars', rows.map(function (r, i) {
      return '<div class="vz-row' + (r.on || (r.on == null && i === 0) ? ' on' : '') + '" style="--d:' + i * 70 + 'ms"><div class="vz-lab"><span>' + esc(r.name) + '</span><b>' + esc(r.label) + '</b></div><div class="vz-trk"><i style="--v:' + r1(clamp(r.share, 0, 100)) + '%"></i></div></div>';
    }).join('') + (o.more ? '<div class="vz-more">' + esc(o.more) + '</div>' : ''), o.label);
  }
  /* 두 값 막대: heads [a, b, c], rows [{name, a, sa, b, sb, c}] */
  function duo(heads, rows, o) {
    o = o || {};
    var cell = function (v, s, d) { return '<span class="vz-trk"><i style="--v:' + r1(clamp(s, 0, 100)) + '%;--d:' + d + 'ms"></i></span><em>' + esc(v) + '</em>'; };
    return box('vz-duo', '<div class="vz-dh"><span></span><span>' + esc(heads[0]) + '</span><span>' + esc(heads[1]) + '</span><span>' + esc(heads[2]) + '</span></div>' + rows.map(function (r, i) {
      return '<div class="vz-dr' + (i ? '' : ' on') + '"><b>' + esc(r.name) + '</b><span class="vz-dc">' + cell(r.a, r.sa, i * 70) + '</span><span class="vz-dc">' + cell(r.b, r.sb, i * 70 + 140) + '</span><span class="vz-dp" style="--d:' + i * 70 + 'ms">' + esc(r.c) + '</span></div>';
    }).join(''), o.label);
  }
  /* 세로 막대: items [{label, v, on, text, title}]. o.units면 칸을 v개 쌓음, o.values면 막대 위에 값 */
  function cols(items, o) {
    o = o || {};
    var max = o.max || Math.max.apply(null, items.map(function (x) { return x.v || 0; })) || 1, any = items.some(function (x) { return x.on; });
    var body = items.map(function (x, i) {
      var inner = '';
      if (o.units) { for (var k = 0; k < (x.v || 0); k++) inner += '<i style="--d:' + (i * 50 + k * 90) + 'ms"></i>'; inner = '<span class="vz-units">' + inner + '</span>'; }
      else inner = (o.values ? '<em style="--d:' + i * 45 + 'ms">' + esc(x.text != null ? x.text : x.v) + '</em>' : '') + '<i style="--h:' + r1(x.v == null ? 0 : Math.max(x.v > 0 ? 3 : 0, x.v / max * 100)) + '%;--d:' + i * 45 + 'ms' + (x.a != null ? ';opacity:' + x.a.toFixed(2) : '') + '"></i>';
      return '<div class="vz-col' + (any && !x.on ? '' : ' on') + (x.v == null ? ' na' : '') + '"' + (x.title ? ' title="' + esc(x.title) + '"' : '') + '><div class="vz-bar">' + inner + '</div><small>' + esc(x.label) + '</small></div>';
    }).join('');
    return box('vz-cols' + (o.units ? ' vz-cols-u' : '') + (o.dense ? ' vz-cols-d' : ''), '<div class="vz-colrow" style="--h:' + (o.h || 76) + 'px">' + body + '</div>', o.label);
  }
  /* 요일 × 시간: grid[7][24], o.peak [요일, 시] */
  function heat(grid, o) {
    o = o || {};
    var W = ['일', '월', '화', '수', '목', '금', '토'], max = 1, s = '';
    grid.forEach(function (row) { row.forEach(function (v) { if (v > max) max = v; }); });
    grid.forEach(function (row, w) {
      s += '<b>' + W[w] + '</b>';
      row.forEach(function (v, h) { s += '<i style="--a:' + (v ? (.16 + .84 * Math.pow(v / max, .7)).toFixed(2) : 0) + ';--d:' + (h * 26 + w * 22) + 'ms"' + (o.peak && o.peak[0] === w && o.peak[1] === h ? ' class="pk"' : '') + ' title="' + W[w] + ' ' + h + '시 ' + v + '개"></i>'; });
    });
    var ticks = [0, 6, 12, 18].map(function (h) { return '<span style="grid-column:' + (h + 2) + '/span 6">' + h + '시</span>'; }).join('');
    return box('vz-heat', '<div class="vz-hg">' + s + ticks + '</div>', o.label || '요일별 시간대 메시지');
  }
  /* 꺾은선: series [{name, v:[…|null], on}]
     o {h, min, max, x:[{i,label}], zero, area, marks:[{s,i,cls}], tags:'end'|'peak', padR(오른쪽 이름 자리 %)} */
  /* 부드러운 곡선: 단조 3차 보간(Fritsch–Carlson). 점을 지나되 꼭대기 · 바닥을 넘어 출렁이지 않음 */
  function smooth(sg) {
    if (sg.length < 3) return sg.map(function (p, j) { return (j ? 'L' : 'M') + r1(p.x) + ' ' + r1(p.y); }).join('');
    var n = sg.length, dx = [], sl = [], m = [];
    for (var i = 0; i < n - 1; i++) { dx[i] = sg[i + 1].x - sg[i].x || 1e-6; sl[i] = (sg[i + 1].y - sg[i].y) / dx[i]; }
    m[0] = sl[0]; m[n - 1] = sl[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = sl[i - 1] * sl[i] <= 0 ? 0 : 3 * (dx[i - 1] + dx[i]) / ((2 * dx[i] + dx[i - 1]) / sl[i - 1] + (dx[i] + 2 * dx[i - 1]) / sl[i]);
    var d = 'M' + r1(sg[0].x) + ' ' + r1(sg[0].y);
    for (i = 0; i < n - 1; i++) d += 'C' + r1(sg[i].x + dx[i] / 3) + ' ' + r1(sg[i].y + m[i] * dx[i] / 3) + ' ' + r1(sg[i + 1].x - dx[i] / 3) + ' ' + r1(sg[i + 1].y - m[i + 1] * dx[i] / 3) + ' ' + r1(sg[i + 1].x) + ' ' + r1(sg[i + 1].y);
    return d;
  }
  var LID = 0;
  function line(series, o) {
    o = o || {};
    var n = Math.max.apply(null, series.map(function (s) { return s.v.length; })), all = [];
    series.forEach(function (s) { s.v.forEach(function (v) { if (v != null) all.push(v); }); });
    var min = o.min != null ? o.min : Math.min.apply(null, all), max = o.max != null ? o.max : Math.max.apply(null, all);
    if (max === min) max = min + 1;
    var h = o.h || 132, padR = o.padR || 0, X = function (i) { return n > 1 ? i / (n - 1) * (100 - padR) : (100 - padR) / 2; }, Y = function (v) { return 8 + (1 - (v - min) / (max - min)) * 84; };
    var paths = '', dots = '', tags = [], onD = [], id = ++LID, order = series.map(function (s, k) { return k; }).sort(function (a, b) { return (series[a].on ? 1 : 0) - (series[b].on ? 1 : 0); });
    var dot = function (p, cls) { return '<span class="vz-dot ' + cls + '" style="left:' + r1(p.x) + '%;top:' + r1(p.y) + '%;--d:' + Math.round(p.x * 12) + 'ms"></span>'; };
    if (o.zero != null) paths += '<path class="vz-zero" d="M0 ' + r1(Y(o.zero)) + 'H100"/>';
    order.forEach(function (k) {
      var s = series[k], segs = [], cur = null;
      s.v.forEach(function (v, i) { if (v == null) { if (o.gaps) cur = null; return; } if (!cur) segs.push(cur = []); cur.push({ i: i, v: v, x: X(i), y: Y(v) }); }); /* 빈 기간은 이어 그림 (o.gaps면 끊음) */
      var pts = [].concat.apply([], segs);
      if (!pts.length) return;
      segs.forEach(function (sg) {
        var d = smooth(sg);
        /* 강조 선 아래는 위에서 아래로 옅어지는 면(바닥까지) */
        if ((o.area || s.on) && o.area !== false && sg.length > 1) paths += '<path class="vz-area" fill="url(#vzg' + id + ')" d="' + d + 'L' + r1(sg[sg.length - 1].x) + ' 100L' + r1(sg[0].x) + ' 100Z"/>';
        if (sg.length > 1) { paths += '<path class="' + (s.on ? 'on' : '') + '" d="' + d + '"/>'; if (s.on) onD.push(d); }
      });
      var at = o.tags === 'peak' ? pts.reduce(function (a, b) { return b.v > a.v ? b : a; }) : pts[pts.length - 1];
      if (o.tags || pts.length === 1) dots += dot(at, s.on ? 'on' : '');
      if (o.tags) tags.push({ x: at.x, y: at.y / 100 * h, t: s.name, on: s.on });
    });
    (o.marks || []).forEach(function (m) { var v = series[m.s || 0].v[m.i]; if (v != null) dots += dot({ x: X(m.i), y: Y(v) }, m.cls || 'on'); });
    /* 이름표가 겹치지 않게 위아래로 벌림 (px) */
    tags.sort(function (a, b) { return a.y - b.y; });
    for (var k = 1; k < tags.length; k++) if (tags[k].y - tags[k - 1].y < 14 && (o.tags === 'end' || Math.abs(tags[k].x - tags[k - 1].x) < 24)) tags[k].y = tags[k - 1].y + 14;
    var over = tags.length ? tags[tags.length - 1].y - (h - 6) : 0; if (over > 0) tags.forEach(function (t) { t.y -= over; });
    var tagHtml = tags.map(function (t) {
      var side = o.tags === 'end' ? 'e' : t.x > 82 ? 'r' : t.x < 14 ? 'l' : 'c';
      return '<span class="vz-tag vz-t' + side + (t.on ? ' on' : '') + '" style="left:' + r1(t.x) + '%;top:' + Math.round(t.y) + 'px;--d:' + Math.round(t.x * 12) + 'ms">' + esc(t.t) + '</span>';
    }).join('');
    var xs = (o.x || []).map(function (t) { return '<span style="left:' + r1(X(t.i)) + '%">' + esc(t.label) + '</span>'; }).join('');
    /* 강조 기둥(o.focus {i, s, top, value, bottom}): 그 지점에 세로 띠, 띠 안의 선은 글자색, 점은 고리 */
    var col = '', defs = '<defs><linearGradient id="vzg' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--vz);stop-opacity:.42"/><stop offset="1" style="stop-color:var(--vz);stop-opacity:0"/></linearGradient>';
    if (o.focus && series[o.focus.s || 0].v[o.focus.i] != null) {
      var fx = X(o.focus.i), fy = Y(series[o.focus.s || 0].v[o.focus.i]), fw = Math.max(11, Math.min(18, 100 / Math.max(1, n) * 1.4));
      var cx = clamp(fx, fw / 2, 100 - fw / 2); /* 끝 점이면 기둥을 안쪽으로 붙임 */
      defs += '<clipPath id="vzc' + id + '"><rect x="' + r1(cx - fw / 2) + '" y="-10" width="' + r1(fw) + '" height="120"/></clipPath>';
      paths += onD.map(function (d) { return '<path class="vz-in" clip-path="url(#vzc' + id + ')" d="' + d + '"/>'; }).join('');
      dots += '<span class="vz-dot vz-fdot" style="left:' + r1(fx) + '%;top:' + r1(fy) + '%;--d:' + Math.round(fx * 12) + 'ms"></span>';
      col = '<div class="vz-col1 ' + (fy < 50 ? 'lo' : 'hi') + '" style="left:' + r1(cx) + '%;width:' + r1(fw) + '%;--d:' + Math.round(fx * 12) + 'ms"><small>' + esc(o.focus.top || '') + '</small><b>' + esc(o.focus.value || '') + '</b><small>' + esc(o.focus.bottom || '') + '</small></div>'; /* 글자는 점과 먼 쪽(위 · 아래)에 모음 */
    }
    defs += '</defs>';
    var side = o.side ? '<div class="vz-side" aria-hidden="true"><span>' + o.side[0] + '</span><span>' + o.side[1] + '</span></div>' : '';
    return box('vz-line' + (side ? ' has-side' : ''), side + '<div class="vz-plot" style="height:' + h + 'px">' + col + '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + defs + paths + '</svg>' + dots + tagHtml + '</div>' + (xs ? '<div class="vz-x">' + xs + '</div>' : ''), o.label);
  }
  /* 진행 막대: share 0–100, o {head:[왼, 오], a, b, ticks:[{at, label}]} */
  function meter(share, o) {
    o = o || {};
    share = clamp(+share || 0, 0, 100);
    var ticks = (o.ticks || []).map(function (t) { var side = t.at > 85 ? ' r' : t.at < 10 ? ' l' : ''; return '<span class="' + (t.at <= share ? 'on' : '') + side + '" style="left:' + r1(t.at) + '%;--d:' + Math.round(t.at * 10) + 'ms"><b></b>' + esc(t.label) + '</span>'; }).join('');
    return box('vz-meter', (o.head ? '<div class="vz-lab"><span>' + esc(o.head[0]) + '</span><b>' + esc(o.head[1]) + '</b></div>' : '') + '<div class="vz-trk"><i style="--v:' + r1(share) + '%"></i></div>' + (ticks ? '<div class="vz-ticks">' + ticks + '</div>' : '') + (o.a || o.b ? cap(o.a, o.b) : ''), o.label);
  }
  /* 100% 나눔: parts [{label, v}] */
  function split(parts, o) {
    o = o || {};
    var tot = parts.reduce(function (a, p) { return a + (p.v || 0); }, 0) || 1, at = 0;
    var seg = parts.map(function (p, i) { var w = p.v / tot * 100, d = Math.round(at * 9); at += w; return '<i class="s' + i + '" style="--v:' + r1(w) + '%;--d:' + d + 'ms;--t:' + Math.max(160, Math.round(w * 9)) + 'ms"></i>'; }).join('');
    var leg = parts.map(function (p, i) { return '<span class="s' + i + '"><b></b>' + esc(p.label) + ' ' + one(p.v / tot * 100) + '%</span>'; }).join('');
    return box('vz-split', '<div class="vz-seg">' + seg + '</div><div class="vz-leg">' + leg + '</div>', o.label);
  }
  /* 단위 타일: n칸 채움 (소수면 마지막 칸 일부). o {total(빈칸 포함), glyph, dense, a, b} */
  var G = {
    photo: '<rect x="3.5" y="6" width="17" height="13" rx="2.5"/><circle cx="15.5" cy="10" r="1.6"/><path d="m4 17 5-5 4 4 2-2 5 5"/>',
    track: '<rect x="2.5" y="6.5" width="19" height="11" rx="5.5"/><rect x="7" y="10.5" width="10" height="3" rx="1.5"/>',
    pool: '<path d="M3 9q2.25-2.5 4.5 0t4.5 0 4.5 0 4.5 0M3 15q2.25-2.5 4.5 0t4.5 0 4.5 0 4.5 0"/>',
    film: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="m10 9 5 3-5 3z"/>',
    bubble: '<path d="M5 5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-8l-4.5 3.5V16H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/>',
    floor: '<path d="M6 21V4h12v17M10 8h1m3 0h1m-5 4h1m3 0h1m-5 4h1m3 0h1"/>',
    bowl: '<path d="M3 11h18c0 4.4-3.6 8-8 8h-2c-4.4 0-8-3.6-8-8Z"/><path d="M8 4c-1 1.5 1 2.5 0 4M12 3c-1 1.5 1 2.5 0 4M16 4c-1 1.5 1 2.5 0 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    chicken: '<path d="M14.5 3.5c3.4 0 6 2.6 6 6 0 3.8-3.4 6.4-7.2 5.6l-3 3a2.1 2.1 0 1 1-2.9 2.5 2.1 2.1 0 1 1-2-2.9l3-3C7.6 10.9 10.6 3.5 14.5 3.5Z"/>'
  };
  var TEXT = { laugh: 'ㅋ', at: '@', echo: '\u201C' };
  function tiles(n, o) {
    o = o || {};
    var total = Math.max(1, o.total || Math.ceil(n)), s = '', step = o.dense ? clamp(Math.round(1100 / total), 2, 14) : clamp(Math.round(900 / total), 18, 60), g = o.glyph;
    var icon = G[g] ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + G[g] + '</svg>' : TEXT[g] ? '<b>' + TEXT[g] + '</b>' : '';
    for (var k = 0; k < total; k++) {
      var f = clamp(n - k, 0, 1);
      s += '<i class="' + (f >= 1 ? 'on' : f > 0 ? 'part' : 'off') + '" style="--d:' + k * step + 'ms' + (f > 0 && f < 1 ? ';--f:' + f.toFixed(2) : '') + '">' + (f > 0 ? icon : '') + '</i>';
    }
    return box('vz-tiles' + (o.dense ? ' dense' : '') + (o.big ? ' big' : ''), '<div class="vz-tg">' + s + '</div>' + (o.a || o.b ? cap(o.a, o.b) : ''), o.label);
  }
  /* 칸 하나의 크기: cap칸 안에 들도록 1 · 2 · 5 · 10 · 20 … */
  function unitFor(x, cap2) { var u = 1, k = 0; while (x / u > (cap2 || 30)) u = [1, 2, 5][++k % 3] * Math.pow(10, Math.floor(k / 3)); return u; }
  /* 분포 곡선: 상위 top% */
  function bell(top, o) {
    o = o || {};
    var p = clamp(top, .1, 99.9) / 100;
    function erf(x) { var t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
    var lo = -4, hi = 4; for (var k = 0; k < 40; k++) { var m = (lo + hi) / 2; if (1 - .5 * (1 + erf(m / Math.SQRT2)) > p) lo = m; else hi = m; }
    var z = clamp((lo + hi) / 2, -3, 3), X = function (q) { return (q + 3) / 6 * 100; }, Y = function (q) { return 92 - 80 * Math.exp(-q * q / 2); }, d = '', f = '';
    for (var q = -3; q <= 3.0001; q += .1) { d += (d ? 'L' : 'M') + r1(X(q)) + ' ' + r1(Y(q)); if (q >= z) f += 'L' + r1(X(q)) + ' ' + r1(Y(q)); }
    var zx = X(z);
    return box('vz-bell', '<div class="vz-plot" style="height:' + (o.h || 104) + 'px"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="vz-fill" d="M' + r1(zx) + ' 92L' + r1(zx) + ' ' + r1(Y(z)) + f + 'L100 92Z"/><path class="vz-zero" d="M0 92H100"/><path class="on" d="' + d + '"/></svg><span class="vz-pin' + (zx > 78 ? ' r' : '') + '" style="left:' + r1(zx) + '%;top:' + r1(Y(z)) + '%"><b>' + esc(o.text || ('상위 ' + one(top) + '%')) + '</b></span></div>' + cap(o.a || '적게', o.b || '많이'), '분포에서 상위 ' + one(top) + '%');
  }
  /* 쌓기: 말풍선 상자 n개를 아래부터 쌓음 (소수면 맨 위 상자 일부). 왼쪽 · 오른쪽 번갈아, 폭은 정해진 순서 */
  function stack(n, o) {
    o = o || {};
    var total = Math.max(1, Math.ceil(n)), W = [88, 64, 76, 56, 82, 60, 70, 52], s = '';
    for (var k = 0; k < total; k++) {
      var f = clamp(n - k, 0, 1);
      s += '<i class="' + (k % 2 ? 'r' : 'l') + '" style="--w:' + Math.round(W[k % W.length] * (f < 1 ? Math.max(.35, f) : 1)) + '%;--d:' + k * clamp(Math.round(1100 / total), 45, 110) + 'ms"></i>';
    }
    return box('vz-stack' + (o.many ? ' many' : ''), '<div class="vz-sk"><div class="vz-skt">' + s + '</div><div class="vz-skr"><b>' + esc(o.top || '') + '</b><span>' + esc(o.base || '') + '</span></div></div>' + (o.a || o.b ? cap(o.a, o.b) : ''), o.label);
  }
  /* 트랙: 400m 트랙 그림. 바퀴마다 레인 하나(바깥부터), 레인을 따라 선이 그려지고 끝에 러너 점 */
  /* 트랙: 400m 트랙 그림. 바퀴마다 레인 하나(바깥부터). 카드가 들어오면 바퀴 전체를 한 번의 부드러운 움직임
     (천천히 출발 → 빨라짐 → 천천히 멈춤)으로 이어 그리고, 러너 점이 레인을 따라 달림 (runTrack, requestAnimationFrame).
     움직임 없이 그려질 때(사진 저장 · 움직임 줄이기)는 끝 모습 그대로 */
  var TG = 10;
  function trackLane(k) { var a = 10 + k * TG, b = 290 - k * TG, t = 10 + k * TG, bt = 150 - k * TG, r = (bt - t) / 2, cx = 150; return { d: 'M' + cx + ' ' + bt + 'L' + (b - r) + ' ' + bt + 'A' + r + ' ' + r + ' 0 0 0 ' + (b - r) + ' ' + t + 'L' + (a + r) + ' ' + t + 'A' + r + ' ' + r + ' 0 0 0 ' + (a + r) + ' ' + bt + 'Z', a: a, b: b, t: t, bt: bt, r: r }; }
  function trackPoint(l, f) { /* 레인 위 f(0–1) 지점: 출발선(아래 가운데)에서 시계 반대 방향 */
    var st = l.b - l.r - 150, arc = Math.PI * l.r, top = l.b - l.a - 2 * l.r, tot = 2 * st + 2 * arc + top, d = clamp(f, 0, 1) * tot;
    if (d <= st) return [150 + d, l.bt]; d -= st;
    if (d <= arc) { var q = d / l.r; return [l.b - l.r + l.r * Math.sin(q), l.t + l.r + l.r * Math.cos(q)]; } d -= arc;
    if (d <= top) return [l.b - l.r - d, l.t]; d -= top;
    if (d <= arc) { var q2 = d / l.r; return [l.a + l.r - l.r * Math.sin(q2), l.t + l.r - l.r * Math.cos(q2)]; } d -= arc;
    return [l.a + l.r + d, l.bt];
  }
  /* 전체 진행 p(0 → n바퀴)에서 러너 위치. 새 레인에 들어설 때는 처음 6%에 걸쳐 안쪽으로 미끄러지듯 */
  function trackRunner(p, n, L) {
    var k = Math.min(L - 1, Math.floor(p)), f = p - k;
    if (p >= n) { k = Math.min(L - 1, Math.ceil(n) - 1); f = n - k; }
    var here = trackPoint(trackLane(k), f >= 1 ? .99999 : f);
    if (k > 0 && f < .06) { var prev = trackPoint(trackLane(k - 1), .99999), s = f / .06, e = s * s * (3 - 2 * s); here = [prev[0] + (here[0] - prev[0]) * e, prev[1] + (here[1] - prev[1]) * e]; }
    return here;
  }
  function track(laps, o) {
    o = o || {};
    var u = unitFor(laps, 6), n = laps / u, L = Math.max(1, Math.min(6, Math.ceil(n))), base = '', prog = '';
    n = Math.min(n, L);
    for (var k = 0; k < L; k++) {
      var l = trackLane(k), f = clamp(n - k, 0, 1);
      base += '<path d="' + l.d + '"/>';
      if (f > 0) prog += '<path class="on" pathLength="1" d="' + l.d + '" data-k="' + k + '" style="--f:' + f.toFixed(4) + '"/>';
    }
    var pt = trackRunner(n, n, L), dot = '<span class="vz-runner" style="left:' + r1(pt[0] / 3) + '%;top:' + r1(pt[1] / 1.6) + '%"></span>';
    var start = '<path class="vz-start" d="M150 ' + (trackLane(L - 1).bt - 5) + 'V156"/>';
    return box('vz-track', '<div class="vz-tk" data-n="' + n.toFixed(4) + '" data-l="' + L + '"><svg viewBox="0 0 300 160" aria-hidden="true"><g class="vz-tkb">' + base + '</g>' + start + '<g class="vz-tkp">' + prog + '</g></svg>' + dot + '<div class="vz-tkc"><b>' + esc(o.big || '') + '</b><span>' + esc(o.small || '') + '</span></div></div>' + (o.a || o.b ? cap(o.a, o.b) : ''), o.label);
  }
  function runTrack(tk) {
    if (tk.dataset.ran) return; tk.dataset.ran = '1';
    var n = +tk.dataset.n, L = +tk.dataset.l, paths = [].slice.call(tk.querySelectorAll('.vz-tkp path')), dot = tk.querySelector('.vz-runner');
    var T = Math.min(4000, 1500 + 600 * n), wait = 300, t0 = null, w = 0, h = 0;
    var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    function draw(p) {
      paths.forEach(function (pa) { var k = +pa.dataset.k; pa.style.strokeDashoffset = 1 - clamp(p - k, 0, Math.min(1, n - k)); });
      if (dot) { var q = trackRunner(p, n, L); dot.style.left = '0'; dot.style.top = '0'; dot.style.transform = 'translate3d(' + (q[0] / 300 * w).toFixed(1) + 'px,' + (q[1] / 160 * h).toFixed(1) + 'px,0)'; }
    }
    var L0 = dot && dot.style.left, T0 = dot && dot.style.top; /* 끝 위치(%)는 그대로 돌려놓음: 사진 저장 때 폭이 달라도 맞게 */
    function done() { paths.forEach(function (pa) { pa.style.strokeDashoffset = ''; }); if (dot) { dot.style.transform = ''; dot.style.left = L0; dot.style.top = T0; } }
    var r = tk.getBoundingClientRect(); w = r.width; h = r.width * 160 / 300;
    draw(0);
    requestAnimationFrame(function step(ts) {
      if (t0 == null) t0 = ts + wait;
      var t = clamp((ts - t0) / T, 0, 1);
      draw(ease(t) * n);
      if (t < 1) requestAnimationFrame(step); else done();
    });
  }
  /* 카드에 .in이 붙는 순간(그리기 전, 마이크로태스크) 트랙을 출발선으로 되돌리고 달리기 시작 */
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still) new MutationObserver(function (list) {
      list.forEach(function (m) { var c = m.target; if (c.classList && c.classList.contains('in')) [].forEach.call(c.querySelectorAll('.vz-tk:not([data-ran])'), runTrack); });
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'], subtree: true });
  }
  /* 거리 선: 값까지 선이 뻗어 가며 기준점(ms)을 지남. 지난 기준점은 켜지고, 끝에 값 표시 */
  function ruler(v, o) {
    o = o || {};
    var max = o.max || v * 1.1, dur = 1300, P = function (x) { return clamp(x / max * 100, 0, 100); }, end = P(v);
    var ends = [-99, -99]; /* 줄마다 마지막 이름표 끝(%, 카드 폭 300px 기준 추정) */
    var ms = (o.ms || []).filter(function (m) { return m.at <= max; }).map(function (m, i) {
      var x = P(m.at), on = m.at <= v, sub = /\dm/.test(m.label) ? '' : (m.sub || ''), lab = m.label, txt = lab + ' ' + sub, w = (txt.replace(/[^가-힣]/g, '').length * 11.5 + txt.replace(/[가-힣]/g, '').length * 6.5 + 6) / 3, lo = x < 12 ? x : x > 84 ? x - w : x - w / 2, row = lo > ends[0] + 1 ? 0 : lo > ends[1] + 1 ? 1 : -1;
      if (row < 0) { row = 1; lab = ''; } else ends[row] = lo + w; /* 두 줄 다 자리가 없으면 점만 */
      return '<span class="' + (on ? 'on ' : '') + (row ? 'r2' : 'r1') + (x > 84 ? ' r' : x < 12 ? ' l' : '') + '" style="left:' + r1(x) + '%;--d:' + Math.round(on ? m.at / v * dur : dur + 200) + 'ms"><i></i>' + (lab ? '<b>' + esc(lab) + (sub ? ' <em>' + esc(sub) + '</em>' : '') + '</b>' : '') + '</span>';
    }).join('');
    return box('vz-ruler', '<div class="vz-rl"><div class="vz-rlt"><i style="--v:' + r1(end) + '%"></i></div>' + ms + '<div class="vz-rle' + (end > 80 ? ' r' : '') + '" style="left:' + r1(end) + '%"><b>' + esc(o.end || '') + '</b></div></div>' + (o.a || o.b ? cap(o.a, o.b) : ''), o.label);
  }
  /* 길이 기준점 (m) */
  var LANDMARKS = [[11, '버스 1대'], [25, '수영장'], [50, '올림픽 수영장'], [100, '100m 달리기'], [105, '축구장'], [249, '63빌딩'], [330, '에펠탑'], [400, '트랙 1바퀴'], [555, '롯데월드타워'], [828, '부르즈 할리파'], [1000, '1km'], [2000, '2km'], [5000, '5km'], [10000, '10km'], [42195, '마라톤']];
  function landmarks(v) {
    var up = LANDMARKS.filter(function (l) { return l[0] >= v * 1.08; })[0], max = up ? up[0] : v * 1.12;
    var list = LANDMARKS.filter(function (l) { return l[0] <= max && l[0] >= max * .09; }).filter(function (l, i, A) { return !i || l[0] / A[i - 1][0] >= 1.3; }).slice(-5); /* 너무 붙은 기준점은 하나만 */
    return { max: max, ms: list.map(function (l) { return { at: l[0], label: l[1], sub: l[0] >= 1000 ? '' : l[0] + 'm' }; }) };
  }
  /* 타임라인: 시작 → 끝 선 위에 칸마다 메시지 양. o {a(시작), b(끝), ticks:[{at, label}]} */
  function timeline(hist, o) {
    o = o || {};
    var max = Math.max.apply(null, hist) || 1, n = hist.length, dur = 1200;
    var bars = hist.map(function (v, i) { return '<i style="--h:' + r1(v ? Math.max(8, v / max * 100) : 0) + '%;--d:' + Math.round((i + .5) / n * dur) + 'ms"></i>'; }).join('');
    var ticks = (o.ticks || []).map(function (t) { return '<span style="left:' + r1(t.at) + '%;--d:' + Math.round(t.at / 100 * dur) + 'ms">' + esc(t.label) + '</span>'; }).join('');
    return box('vz-time', '<div class="vz-tmh">' + bars + '</div><div class="vz-tmt"><i></i><b class="s"></b><b class="e"></b></div><div class="vz-tmx">' + ticks + '</div>' + cap(o.a, o.b), o.label);
  }
  /* 지도: 사람마다 기간 순서대로 지나온 길(300 × 200 칸, 가로 · 세로 같은 비율). 가까울수록 닮음.
     people [{name, pts:[[x,y]|null], on}] → 길이 그려지고, 지금 위치 점 · 이름이 뜸 */
  function map(people, o) {
    o = o || {};
    var paths = '', dots = '', mids = '', tags = [], order = people.map(function (p, k) { return k; }).sort(function (a, b) { return (people[a].on ? 1 : 0) - (people[b].on ? 1 : 0); });
    order.forEach(function (k, n) {
      var p = people[k], pts = p.pts.filter(Boolean), d0 = n * 120;
      if (!pts.length) return;
      if (pts.length > 1) paths += '<path class="' + (p.on ? 'on' : '') + '" pathLength="1" d="M' + pts.map(function (q) { return q[0] + ' ' + q[1]; }).join('L') + '" style="--d:' + d0 + 'ms"/>';
      /* 중간 점들은 한 묶음(g.mpd)으로 한 번에 나타남: 점마다 애니메이션이면 수백 개 (Hans 12-22 버벅임) */
      pts.slice(0, -1).forEach(function (q, i) { mids += '<circle class="' + (p.on ? 'on ' : '') + (i ? 'mid' : 'st') + '" cx="' + q[0] + '" cy="' + q[1] + '" r="' + (i ? 1.8 : 3) + '"/>'; });
      var e = pts[pts.length - 1];
      dots += '<circle class="end' + (p.on ? ' on' : '') + '" cx="' + e[0] + '" cy="' + e[1] + '" r="' + (p.on ? 6 : 4.5) + '" style="--d:' + (d0 + 1300) + 'ms"/>';
      tags.push({ x: e[0], y: e[1], t: p.name, on: p.on, d: d0 + 1350 });
    });
    /* 이름표 겹침 피하기: 위 · 아래 번갈아, 가까우면 아래로 */
    tags.sort(function (a, b) { return a.y - b.y; });
    var placed = [];
    var tagHtml = tags.map(function (t) {
      var dy = -11; placed.forEach(function (q) { if (Math.abs(q.x - t.x) < 40 && Math.abs(q.y - (t.y + dy)) < 11) dy = 13; }); placed.push({ x: t.x, y: t.y + dy });
      var side = t.x > 255 ? ' r' : t.x < 45 ? ' l' : '';
      return '<span class="vz-tag' + (t.on ? ' on' : '') + side + '" style="left:' + r1(t.x / 3) + '%;top:' + r1((t.y + dy) / 2) + '%;--d:' + t.d + 'ms">' + esc(t.t) + '</span>';
    }).join('');
    return box('vz-map', '<div class="vz-mp"><svg viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">' + paths + '<g class="mpd">' + mids + '</g>' + dots + '</svg>' + tagHtml + '</div>' + cap(o.a || '○ 처음 → ● 지금', o.b || '가까울수록 말투가 닮음'), o.label);
  }
  /* 사다리: 기준들(책 등) 사이에 '우리' 막대가 끼어 들어감. rows [{name, v, label, done, us}] (짧은 것부터).
     막대 눈금은 다음 기준과, 우리 값의 3배 안에 드는 기준까지 담고, 그보다 긴 기준은 끊김 표시로 잘라 그림.
     → 기준 막대가 차례로 자라고, 마지막에 '우리' 줄이 사이를 벌리며 들어와 막대가 자람 */
  function ladder(rows, o) {
    o = o || {};
    var us = rows.filter(function (r) { return r.us; })[0], ahead = rows.filter(function (r) { return !r.us && r.v > (us ? us.v : 0); }).map(function (r) { return r.v; }), uv = us ? us.v : 0, max = Math.max(uv, ahead[0] || 0, Math.max.apply(null, [0].concat(ahead.filter(function (v) { return v <= uv * 3; })))) * 1.04 || 1, k = 0; /* 눈금은 우리 값의 3배 안에 드는 기준까지(최소 다음 기준) */
    return box('vz-ladder', rows.map(function (r) {
      var cut = r.v > max, w = cut ? 100 : r.v / max * 100, d = r.us ? 0 : (k++) * 90;
      return '<div class="vz-lr' + (r.us ? ' us' : '') + (r.done ? ' done' : '') + (cut ? ' cut' : '') + '" style="--d:' + d + 'ms"><div class="vz-lri"><div class="vz-lab"><span>' + (r.done ? '<i aria-hidden="true">✓</i>' : '') + esc(r.name) + '</span><b>' + esc(r.label) + '</b></div><div class="vz-trk"><i style="--v:' + r1(w) + '%"></i></div></div></div>';
    }).join(''), o.label);
  }
  /* 짝 행렬: names × names, val(i,j) 0–100 (없으면 null). 칸 색이 진할수록 큼 → 칸이 대각선 바깥으로 차례로 켜짐 */
  function matrix(names, val, o) {
    o = o || {};
    var n = names.length, s = '<span></span>' + names.map(function (nm) { return '<b class="h">' + esc(nm) + '</b>'; }).join('');
    for (var i = 0; i < n; i++) {
      s += '<b>' + esc(names[i]) + '</b>';
      for (var j = 0; j < n; j++) {
        var v = i === j ? null : val(i, j);
        s += '<i class="' + (i === j ? 'dg' : v == null ? 'na' : '') + '" style="--a:' + (v == null ? 0 : (v / 100).toFixed(2)) + ';--d:' + (Math.abs(i - j) * 90 + Math.min(i, j) * 30) + 'ms">' + (i === j ? '' : v == null ? '–' : v) + '</i>';
      }
    }
    return box('vz-mx', '<div class="vz-mxg" style="grid-template-columns:minmax(44px,auto) repeat(' + n + ',minmax(0,1fr));max-width:' + (60 + n * 72) + 'px">' + s + '</div>' + (o.a || o.b ? cap(o.a, o.b) : ''), o.label);
  }
  /* 3D 공간: people [{name, on, pts3:[[x,y,z]|null]}] (-1 … 1). 캔버스에 그려 천천히 돌고, 끌어서 돌려 봄(IB.viz.mount) */
  function space3d(people, o) {
    o = o || {};
    var data = people.map(function (p) { return { n: p.name, on: !!p.on, p: p.pts3 }; });
    return box('vz-3d', '<div class="vz-3dw"><canvas data-v3d="' + esc(JSON.stringify(data)) + '"></canvas><span class="vz-3dh">끌어서 돌려 보기</span></div>' + (o.a || o.b ? cap(o.a, o.b) : ''), o.label);
  }
  function mount(root) {
    [].forEach.call((root || document).querySelectorAll('canvas[data-v3d]:not([data-on])'), function (cv) {
      cv.dataset.on = '1';
      var data = JSON.parse(cv.dataset.v3d), wrap = cv.parentNode, cs = getComputedStyle(wrap), hot = cs.getPropertyValue('--vz').trim() || '#4A86FF', ink = cs.getPropertyValue('--ink').trim() || '#F4F1EA';
      var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, yaw = -.6, pitch = .38, drag = null, idleUntil = 0, dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0, t0 = performance.now();
      var ctx = cv.getContext('2d');
      function size() { W = wrap.clientWidth; H = Math.round(W * .78); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
      size();
      function proj(v) { var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), x = v[0] * cy - v[2] * sy, z = v[0] * sy + v[2] * cy, y = v[1] * cp - z * sp; z = v[1] * sp + z * cp; var f = 3.4 / (3.4 + z), R = Math.min(W, H) * .34; return [W / 2 + x * f * R, H / 2 + y * f * R, z, f]; }
      function line(a, b, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      function alpha(c, a) { if (c[0] !== '#') return c; var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
      /* 처음 2초 동안 기간 순서대로 길이 자라남 */
      function draw(now) {
        if (!cv.isConnected) return;
        var grow = still ? 1 : Math.min(1, (now - t0) / 2200);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        /* 상자 · 바닥 격자 */
        var C = [-1, 1], corner = []; C.forEach(function (x) { C.forEach(function (y) { C.forEach(function (z) { corner.push([x, y, z]); }); }); });
        [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]].forEach(function (e) { line(proj(corner[e[0]]), proj(corner[e[1]]), alpha(ink, .13), 1); });
        for (var g = -1; g <= 1.001; g += .5) { line(proj([g, 1, -1]), proj([g, 1, 1]), alpha(ink, .07), 1); line(proj([-1, 1, g]), proj([1, 1, g]), alpha(ink, .07), 1); }
        var ends = [];
        data.forEach(function (d) {
          var pts = d.p.filter(Boolean), k = Math.max(1, Math.round(pts.length * grow)), shown = pts.slice(0, k).map(proj), col = d.on ? hot : alpha(ink, .5);
          for (var i = 1; i < shown.length; i++) line(shown[i - 1], shown[i], d.on ? hot : alpha(ink, .28), d.on ? 2.4 : 1.2);
          shown.slice(0, -1).forEach(function (q, i) { ctx.fillStyle = d.on ? alpha(hot.length === 7 ? hot : '#4A86FF', .7) : alpha(ink, .35); ctx.beginPath(); ctx.arc(q[0], q[1], (i ? 1.8 : 3) * q[3], 0, 7); ctx.fill(); });
          var e = shown[shown.length - 1]; ends.push({ e: e, d: d, col: col });
        });
        ends.sort(function (a, b) { return b.e[2] - a.e[2]; }).forEach(function (x) {
          ctx.fillStyle = x.d.on ? hot : alpha(ink, .75); ctx.beginPath(); ctx.arc(x.e[0], x.e[1], (x.d.on ? 6 : 4.5) * x.e[3], 0, 7); ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = '#1C1C1C'; ctx.stroke();
          ctx.font = (x.d.on ? '800 12px' : '700 11px') + ' "Noto Sans KR",sans-serif'; ctx.fillStyle = x.d.on ? ink : alpha(ink, .75); ctx.textAlign = 'center'; ctx.fillText(x.d.n, x.e[0], x.e[1] - 10 * x.e[3]);
        });
        if (!drag && !still && now > idleUntil) yaw += .0035;
        if (on) requestAnimationFrame(draw); else run = false;
      }
      /* 화면 밖에선 그리기를 멈추고, 다시 보이면 이어서 돌림 (계속 돌면 다른 애니메이션이 끊김) */
      var on = true, run = true;
      if (window.IntersectionObserver) new IntersectionObserver(function (es) { on = es[0].isIntersecting; if (on && !run) { run = true; requestAnimationFrame(draw); } }).observe(cv);
      cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, yaw: yaw, pitch: pitch }; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', function (e) { if (!drag) return; yaw = drag.yaw + (e.clientX - drag.x) * .01; pitch = Math.max(-1.2, Math.min(1.2, drag.pitch + (e.clientY - drag.y) * .01)); });
      ['pointerup', 'pointercancel'].forEach(function (t) { cv.addEventListener(t, function () { drag = null; idleUntil = performance.now() + 2500; }); });
      window.addEventListener('resize', size);
      requestAnimationFrame(draw);
    });
  }
  /* ---------- 새 부품 (Hans 12-23) ---------- */
  var PAL = ['var(--vz)', '#F4F1EA', '#9AA3AD', '#6C7480', '#4A5059', '#353A41', '#2A2E34'];
  /* 원그래프(도넛): rows [{label, v}] → 조각이 차례로 그려짐, 옆에 이름 · % */
  function pie(rows, o) {
    o = o || {};
    var tot = rows.reduce(function (a, x) { return a + (x.v || 0); }, 0) || 1, R = 15.9155, acc = 0, seg = '', leg = '';
    var top = rows.slice(0, 6), rest = rows.slice(6).reduce(function (a, x) { return a + (x.v || 0); }, 0);
    if (rest > 0) top = top.concat([{ label: '그 밖', v: rest }]);
    top.forEach(function (x, i) {
      var sh = (x.v || 0) / tot * 100, col = PAL[Math.min(i, PAL.length - 1)];
      if (sh > 0) seg += '<circle r="' + R + '" cx="21" cy="21" style="stroke:' + col + ';--s:' + r1(sh) + ';--o:' + r1(-acc) + ';--d:' + (i * 140) + 'ms"/>';
      acc += sh;
      leg += '<li><i style="background:' + col + '"></i><b>' + esc(x.label) + '</b><em>' + one(sh) + '%</em></li>';
    });
    return box('vz-pie', '<svg viewBox="0 0 42 42" aria-hidden="true">' + seg + '</svg>' + (o.center ? '<span class="vz-pie-c">' + esc(o.center) + '</span>' : '') + '<ul>' + leg + '</ul>', o.label);
  }
  /* 주가처럼: 달마다 쌓인 값(누적) 선 + 오른쪽 끝 가격표 + 처음 대비 몇 배 */
  function stock(values, o) {
    o = o || {};
    var cum = [], s0 = 0; values.forEach(function (v) { s0 += v || 0; cum.push(s0); });
    var n = cum.length, max = cum[n - 1] || 1, X = function (i) { return n > 1 ? i / (n - 1) * 100 : 50; }, Y = function (v) { return 96 - v / max * 88; };
    var d = cum.map(function (v, i) { return (i ? 'L' : 'M') + r1(X(i)) + ' ' + r1(Y(v)); }).join(''), area = d + 'L100 100L0 100Z';
    var first = cum.find(function (v) { return v > 0; }) || 1, mult = max / first;
    var x = (o.x || []).map(function (t) { return '<span style="left:' + r1(X(t.i)) + '%">' + esc(t.label) + '</span>'; }).join('');
    return box('vz-stock', '<div class="vz-sk-h"><b>' + esc(o.value || fmt(max)) + '</b><em>▲ ' + (mult >= 10 ? fmt(mult) : one(mult)) + '배</em><small>' + esc(o.since || '') + '</small></div>' +
      '<div class="vz-plot" style="height:' + (o.h || 150) + 'px"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="vz-sk-a" d="' + area + '"/><path class="on" d="' + d + '"/></svg><span class="vz-sk-tag" style="top:' + r1(Y(max)) + '%">' + esc(o.tag || fmt(max)) + '</span></div><div class="vz-x">' + x + '</div>', o.label);
  }
  /* 12달 달력 칸: 칸 = 한 달, 진할수록 많음. 칸 안에 달 · 횟수 */
  function monthHeat(arr, o) {
    o = o || {};
    var mx = Math.max.apply(null, arr) || 1;
    return box('vz-mh', arr.map(function (v, i) { var a = v ? .18 + .82 * v / mx : 0; return '<div class="vz-mh-c' + (v === mx && v ? ' pk' : '') + '" style="--a:' + a.toFixed(2) + ';--d:' + (i * 45) + 'ms"><small>' + (i + 1) + '월</small><b>' + esc(o.unit ? v + o.unit : v) + '</b></div>'; }).join(''), o.label);
  }
  /* 1년 날짜 칸(GitHub 잔디처럼): daily = 1월 1일부터 하루씩. 열 = 주, 행 = 요일 */
  function yearHeat(daily, o) {
    o = o || {};
    var y = o.year || 2026, start = new Date(Date.UTC(y, 0, 1)).getUTCDay(), mx = Math.max.apply(null, daily) || 1, cells = '', M = '';
    for (var k = 0; k < start; k++) cells += '<i class="e"></i>';
    daily.forEach(function (v, i) { var a = v ? .15 + .85 * Math.sqrt(v / mx) : 0, dt = new Date(Date.UTC(y, 0, 1 + i)); cells += '<i style="--a:' + a.toFixed(2) + '"' + (v === mx ? ' class="pk"' : '') + ' title="' + (dt.getUTCMonth() + 1) + '/' + dt.getUTCDate() + ' · ' + fmt(v) + (o.unit || '') + '"></i>'; });
    for (var m = 0; m < 12; m++) { var doy = Math.round((Date.UTC(y, m, 1) - Date.UTC(y, 0, 1)) / 864e5); var wk = Math.floor((doy + start) / 7) + 1; M += '<span style="grid-column:' + wk + ';--w:' + wk + '">' + (m + 1) + '<b>월</b></span>'; }
    return box('vz-yh', '<div class="vz-yh-d">' + ['일', '월', '화', '수', '목', '금', '토'].map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div><div class="vz-yh-g">' + cells + '</div><div class="vz-yh-m">' + M + '</div>' + cap(o.a || '', o.b || '적음 ░ ▓ 많음'), o.label);
  }
  /* 와플: 100칸을 사람마다 몫만큼 칠함 */
  function waffle(rows, o) {
    o = o || {};
    var tot = rows.reduce(function (a, x) { return a + x.v; }, 0) || 1, n = rows.map(function (x) { return Math.floor(x.v / tot * 100); }), left = 100 - n.reduce(function (a, b) { return a + b; }, 0);
    rows.map(function (x, i) { return [x.v / tot * 100 - n[i], i]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, left).forEach(function (q) { n[q[1]]++; });
    var cells = '', leg = '', k = 0;
    rows.forEach(function (x, i) { var col = PAL[Math.min(i, PAL.length - 1)]; for (var j = 0; j < n[i]; j++) cells += '<i style="background:' + col + ';--d:' + (k++ * 9) + 'ms"></i>'; leg += '<li><i style="background:' + col + '"></i><b>' + esc(x.label) + '</b><em>' + esc(x.text != null ? x.text : n[i] + '칸') + '</em></li>'; });
    return box('vz-waf', '<div class="vz-waf-g">' + cells + '</div><ul>' + leg + '</ul>', o.label);
  }
  /* 책장: 책마다 높이 = 분량, 우리 방 글자 수만큼 아래에서부터 칠해짐(넘은 책은 꽉 참 ✓) */
  function books(list, total, o) {
    o = o || {};
    var mx = Math.max.apply(null, list.map(function (b) { return b.chars; })), lg = function (v) { return Math.log10(Math.max(10, v)); }, lo = lg(Math.min.apply(null, list.map(function (b) { return b.chars; }))) - .35, hi = lg(mx);
    var shelf = list.map(function (b, i) {
      var h = 34 + (lg(b.chars) - lo) / (hi - lo) * 66, fill = Math.min(1, total / b.chars), done = fill >= 1;
      return '<div class="vz-bk' + (done ? ' ok' : '') + (o.next === b.name ? ' nx' : '') + '" style="--bh:' + r1(h) + '%;--f:' + (fill * 100).toFixed(1) + '%;--d:' + (i * 120) + 'ms"><small>' + (done ? '✓ ' + one(total / b.chars) + '권' : one(fill * 100) + '%') + '</small><div class="vz-bk-b"><i></i></div><span class="vz-bk-n">' + esc(b.name) + '</span></div>';
    }).join('');
    return box('vz-books', '<div class="vz-shelf" style="height:' + (o.h || 150) + 'px">' + shelf + '</div>' + cap(o.a || '칠한 만큼 = 우리 방 글자 수', o.b || '높이 = 책 분량'), o.label);
  }
  /* 수영장: 물이 정산액까지 차오름, 벽에 비싼 물건 눈금 */
  function pool(v, marks, o) {
    o = o || {};
    var cap2 = Math.max(v, marks.length ? marks[marks.length - 1].v : v) * 1.12, lv = v / cap2 * 100;
    var mk = marks.map(function (m, i) { var at = m.v / cap2 * 100; return '<div class="vz-pl-m' + (m.v <= v ? ' ok' : '') + '" style="bottom:' + r1(at) + '%;--d:' + (300 + i * 120) + 'ms"><span>' + esc(m.label) + '</span><em>' + esc(m.text) + '</em></div>'; }).join('');
    return box('vz-pool', '<div class="vz-pl" style="height:' + (o.h || 220) + 'px"><div class="vz-pl-w" style="--lv:' + r1(lv) + '%"><svg viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 5Q25 0 50 5T100 5T150 5T200 5V10H0Z"/></svg></div>' + mk + '<b class="vz-pl-v' + (lv > 78 ? ' in' : '') + '" style="--lv:' + r1(lv) + '%">' + esc(o.value || fmt(v)) + '</b></div>' + cap(o.a || '', o.b || ''), o.label);
  }
  /* 점유율 트리맵 (Hans 12-24): 넓이 = 비율. 큰 것부터 짧은 변을 따라 줄 세우는 squarify. rows [{label,v}] */
  function treemap(rows, o) {
    o = o || {};
    var tot = rows.reduce(function (a, x) { return a + (x.v || 0); }, 0) || 1, W = 160, H = 100;
    var items = rows.filter(function (x) { return x.v > 0; }).map(function (x, i) { return { label: x.label, v: x.v, sh: x.v / tot * 100, i: i }; }).sort(function (a, b) { return b.v - a.v; });
    var out = [], box0 = { x: 0, y: 0, w: W, h: H }, left = items.slice(), area = function (x) { return x.v / tot * W * H; };
    var worst = function (row, side) { var sm = 0, mx = 0, mn = Infinity; row.forEach(function (r) { var a = area(r); sm += a; mx = Math.max(mx, a); mn = Math.min(mn, a); }); return Math.max(side * side * mx / (sm * sm), sm * sm / (side * side * mn)); };
    while (left.length) {
      var side = box0.w >= box0.h * 1.6 ? box0.h : box0.w, row = [left.shift()]; /* 가로로 긴 판: 짧은 변을 따라 */
      while (left.length && worst(row.concat([left[0]]), side) <= worst(row, side)) row.push(left.shift());
      var sm = row.reduce(function (a, r) { return a + area(r); }, 0), th = sm / side, at = 0;
      row.forEach(function (r) {
        var len = area(r) / th;
        if (side === box0.w) out.push({ r: r, x: box0.x + at, y: box0.y, w: len, h: th }); else out.push({ r: r, x: box0.x, y: box0.y + at, w: th, h: len });
        at += len;
      });
      if (side === box0.w) { box0.y += th; box0.h -= th; } else { box0.x += th; box0.w -= th; }
    }
    var cells = out.map(function (q, k) {
      var col = PAL[Math.min(q.r.i, PAL.length - 1)], dark = q.r.i > 0 && q.r.i < 2, small = q.w < 34 || q.h < 26, xs = q.w < 14 || q.h < 14; /* 아주 작은 칸은 글씨 없이 (마우스를 올리면 이름 · 비율) */
      return '<div class="vz-tm-c' + (q.r.i === 0 ? ' on' : '') + (small ? ' sm' : '') + (xs ? ' xs' : '') + '" style="left:' + r1(q.x / W * 100) + '%;top:' + r1(q.y) + '%;width:' + r1(q.w / W * 100) + '%;height:' + r1(q.h) + '%;background:' + col + ';--d:' + (k * 70) + 'ms"' + (dark ? ' data-l' : '') + ' title="' + esc(q.r.label + ' ' + one(q.r.sh) + '%') + '"><b>' + esc(q.r.label) + '</b><em>' + one(q.r.sh) + '%</em></div>';
    }).join('');
    return box('vz-tm', '<div class="vz-tm-g" style="--h:' + (o.h || 190) + 'px">' + cells + '</div>', o.label);
  }
  IB.viz = { treemap: treemap, bars: bars, pie: pie, stock: stock, monthHeat: monthHeat, yearHeat: yearHeat, waffle: waffle, books: books, pool: pool, stack: stack, matrix: matrix, space3d: space3d, mount: mount, ladder: ladder, map: map, timeline: timeline, track: track, ruler: ruler, duo: duo, cols: cols, heat: heat, line: line, meter: meter, split: split, tiles: tiles, bell: bell, cap: cap, unitFor: unitFor };

  /* 카드 종류별 그래프 (통계 카드가 이미 가진 숫자만) */
  var tileCount = function (x, glyph, unit, total) { var u = unitFor(x, 30); return tiles(x / u, { glyph: glyph, a: '1칸 = ' + unit.replace('{n}', fmt(u)), b: total, label: total }); };
  IB.statViz = function (c, ctx) {
    ctx = ctx || {};
    switch (c.kind) {
      case 'opening': {
        /* 첫 메시지 대화가 있으면 작은 1년 띠(1월–12월, 처음 말한 날부터 오늘까지)만 */
        if (ctx.chat) { var ym = /(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/.exec(c.asOf || ''), today = ym ? Math.round((Date.UTC(+ym[1], ym[2] - 1, +ym[3]) - Date.UTC(+ym[1], 0, 1)) / 864e5) : 364, st = Math.max(0, today - (c.dplus || 0)), M = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
          return box('vz-year', '<div class="vy-bar"><i style="left:' + r1(st / 365 * 100) + '%;width:' + r1((today - st) / 365 * 100) + '%"></i>' + M.map(function (m, k) { return '<b style="left:' + r1(m / 365 * 100) + '%"></b>'; }).join('') + '</div><div class="vy-lab">' + M.map(function (m, k) { return '<span style="left:' + r1(m / 365 * 100) + '%">' + (k + 1) + '</span>'; }).join('') + '</div>', '1년 중 이 방이 있던 날'); }
        var d = Math.min(365, c.dplus || 0); return tiles(d, { total: 365, dense: true, a: '1칸 = 하루', b: d + ' / 365일', label: '1년 365일 중 ' + d + '일' }); }
      case 'peakPeriod':
        if (c.period === 'day' && c.around) { var pi = c.around.findIndex(function (r) { return r.on; }), far = Math.max(pi, c.around.length - 1 - pi) || 1; /* 최다 활동일에서 멀어질수록 옅게 (Hans 12-23) */
          return cols(c.around.map(function (r, i) { return { label: r.label, v: r.chars, on: true, a: pi < 0 ? null : 1 - .82 * Math.abs(i - pi) / far, title: (r.date || r.label) + ' · ' + fmt(r.chars) + '자' }; }), { dense: true, label: '최다 활동일 전후 4주 글자 수' }); }
        return cols((c.monthlyChars || []).map(function (v, i) { return { label: String(i + 1), v: v, on: c.label === (i + 1) + '월', title: (i + 1) + '월 · ' + fmt(v) + '자' }; }), { dense: true, label: '달마다 글자 수' });
      case 'total': { var fl = Math.max(1, Math.round(c.total * 0.0091 / 3)), u = fl > 80 ? unitFor(fl, 80) : 1; /* 높이는 예전대로(말풍선 한 줄 0.91cm, 층당 3m), 칸 하나 = 1층 (Hans 12-23) */
        return stack(fl / u, { top: '약 ' + fmt(fl) + '층', base: '1층', many: fl / u > 30, a: u > 1 ? '칸 1개 = ' + fmt(u) + '층' : '칸 1개 = 1층', b: '아파트 약 ' + fmt(fl) + '층 높이', label: '말풍선을 쌓으면 아파트 약 ' + fmt(fl) + '층' }); }
      case 'chars': { var laps = c.total * 0.01 / 400, /* 한 글자 10mm (Hans 12-23) */ lu = unitFor(laps, 6); return track(laps, { big: one(laps) + '바퀴', small: '400m 트랙', a: lu > 1 ? '레인 1줄 = ' + fmt(lu) + '바퀴' : '레인 1줄 = 1바퀴', b: '400m 트랙 약 ' + one(laps) + '바퀴', label: '400m 트랙 약 ' + one(laps) + '바퀴' }); }
      case 'laugh': { var lmM = (c.total || 0) * 0.012, LM = [{ at: 12, label: '버스', sub: '12m' }, { at: 50, label: '수영장', sub: '50m' }, { at: 249, label: '63빌딩', sub: '249m' }], passed = LM.filter(function (m) { return m.at <= lmM; }).pop(); /* ㅋ 한 글자 12mm, 기준점 버스 · 수영장 · 63빌딩 (Hans 12-23) */
        return ruler(lmM, { max: Math.max(lmM, 249) * 1.12, ms: LM, end: one(lmM) + 'm', b: passed ? passed.label + ' 넘음' : '', label: 'ㅋ를 이으면 ' + one(lmM) + 'm' }); }
      case 'photos': { /* 달마다 사진 + 누가 찍었나 */
        var pm = c.byMonth, hi = pm ? pm.indexOf(Math.max.apply(null, pm)) : -1;
        if (!pm) return tileCount(c.total || 0, 'photo', '사진 {n}장', '사진 ' + fmt(c.total) + '장');
        return cols(pm.map(function (v, i) { return { label: String(i + 1), v: v, on: i === hi, title: (i + 1) + '월 · 사진 ' + fmt(v) + '장' }; }), { dense: true, label: '달마다 사진' }) +
          (c.by && c.by.length > 1 ? split(c.by.map(function (x) { return { label: x.name, v: x.v }; }), { label: '누가 사진을 올렸나' }) : ''); }
      case 'burst': { /* 10분을 1분씩: 분마다 메시지 + 누가 터뜨렸나 */
        if (!c.mins) { var cnt = c.count || 0, u = unitFor(cnt, 80); return tiles(cnt / u, { dense: true, a: '1칸 = 메시지 ' + fmt(u) + '개' }); }
        /* 1분마다 막대는 뺌(Hans 12-23): 상세보기에서 꺾은선으로 */
        return (c.by && c.by.length > 1 ? split(c.by.map(function (x) { return { label: x.name, v: x.v }; }), { label: '누가 보냈나' }) : ''); }
      case 'drip': { /* 웃은 사람: 방 사람 수만큼 칸, 웃은 사람만 ㅋ */
        return ''; } /* 웃은 사람 칸은 뺌: 맨 위 '따라온 ㅋ'와 인용으로 (Hans 12-23) */
      case 'photoDay': { /* 그날 시간대별 사진 */
        if (!c.hours) return meter(c.share, { a: '이날 사진 ' + fmt(c.total) + '장', b: '전체의 ' + one(c.share) + '%', label: '전체 사진 중 이날' });
        var hm = Math.max.apply(null, c.hours);
        return cols(c.hours.map(function (v, h) { return { label: h % 6 === 0 ? h + '시' : '', v: v, on: v === hm && v > 0, title: h + '시 · 사진 ' + v + '장' }; }), { dense: true, label: '그날 시간대별 사진' }) +
          cap('전체 사진의 ' + one(c.share) + '%', '가장 많이 ' + c.hours.indexOf(hm) + '시'); }
      case 'percentile': return bell(c.topPercent);
      case 'continuous': {
        if (!c.hist) return '';
        var t0 = c.start, mins = Math.max(1, c.minutes), clk = function (t) { var m = ((t % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }, step = mins > 360 ? 120 : mins > 150 ? 60 : 30, tk = [];
        for (var t = Math.ceil(t0 / step) * step; t < t0 + mins; t += step) { var at = (t - t0) / mins * 100; if (at > 12 && at < 88) tk.push({ at: at, label: clk(t) }); }
        return timeline(c.hist, { a: '시작 ' + clk(t0), b: '끝 ' + clk(t0 + c.minutes), ticks: tk, label: clk(t0) + '부터 ' + clk(t0 + c.minutes) + '까지 ' + fmt(c.count) + '개' });
      }
      case 'longest': { var sec = Math.round((c.v || 0) / 5), full = Math.max(60, Math.ceil(sec / 60) * 60), ts = function (s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }; return meter(sec / full * 100, { head: ['소리 내어 읽으면', ts(sec)], a: '0:00', b: ts(full), label: '소리 내어 읽으면 약 ' + ts(sec) }); }
      case 'silence': { var mv = (c.minutes || 0) / 181; return tileCount(mv, 'film', '영화 {n}편', ''); } /* 몇 편인지는 카드 맨 위 큰 글자 */
      case 'settlement': return c.cur === '円' ? tileCount(c.units || 0, 'bowl', '{n}그릇', '라멘 ' + fmt(c.units) + '그릇') : tileCount(c.units || 0, 'chicken', '{n}마리', '뿌링클 순살 ' + fmt(c.units) + '마리'); /* 일본어 방은 엔 · 라멘 한 그릇 1,000円 */
      case 'tagged': return tileCount(c.count || 0, 'at', '{n}번', '불린 횟수 ' + fmt(c.count) + '번');
      case 'english': return ''; /* 원그래프는 카드에서 (Hans 12-23) */
      case 'englishOld': { /* 사람마다 영어 지분 */
        if (c.people && c.people.length > 1) return bars(c.people.map(function (x) { return { name: x.name, label: one(x.share) + '%', share: x.share }; }), { label: '사람마다 영문자 비율' });
        return meter(c.share, { a: c.name + ' ' + one(c.share) + '%', b: '나머지 ' + one(100 - c.share) + '%', label: '전체 영문자 중 ' + c.name }); }
      default: return '';
    }
  };
})();

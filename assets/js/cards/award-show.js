/* 2026 이 방 시상식: 올해의 듀오 · 이 방의 방장 · 생사확인 필요를 한 화면에 상자 셋으로 (Hans 12-24).
   IB.awardShow({ awards, text, people }) → { count, open(onDone) }
   - awards: result.awards (숫자 · 사람 번호), text: 기기 안 인용(quotes._awards), people: 이름 목록
   - 아래 큰 버튼 · 건너뛰기 · Esc로 닫으면 onDone (세부 수치로 등) */
(function () {
  'use strict';
  var IB = window.IB = window.IB || {};
  var esc = function (s) { return IB.esc(s); };
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var num = function (n) { return Number(n || 0).toLocaleString('ko-KR'); };
  var initial = function (n) { /* 예전 원 안 글자용. 지금은 안 씀 */ return Array.from(String(n || '?').replace(/^[김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용](?=[가-힣]{2}$)/, ''))[0] || '?'; };
  var cnt = function (n) { return '<b class="aw-c" data-to="' + (Number(n) || 0) + '">' + (reduce ? num(n) : '0') + '</b>'; };

  /* 세 상을 한 화면에 나란히 (Hans 12-24): 가운데에 상자 셋. 상자마다 한 줄 평이 주인공, 그림은 작게 옆에.
     짙은 단색 바탕 · 가는 선 · 절제된 움직임은 그대로 */
  var CSS = [
    '.aw-ov{position:fixed;inset:0;z-index:95;background:#07080B;color:#fff;overflow-y:auto;overscroll-behavior:contain;font-family:"Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere;-webkit-tap-highlight-color:transparent}',
    '.aw-ov[hidden]{display:none}',
    '.aw-wrap{min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:26px;padding:64px 24px calc(40px + env(safe-area-inset-bottom))}',
    '.aw-h{margin:0;text-align:center}.aw-h small{display:block;font-size:11px;font-weight:500;letter-spacing:.32em;color:rgba(255,255,255,.5);text-transform:uppercase}.aw-h b{display:block;margin-top:8px;font-size:clamp(26px,4vw,40px);font-weight:800;letter-spacing:-.03em}',
    '.aw-grid{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,380px));gap:18px;width:100%;justify-content:center}',
    '.aw-b{--ac:#5B8CFF;position:relative;display:flex;flex-direction:column;gap:14px;padding:24px 22px 20px;border-radius:22px;background:var(--bg,#0D111C);border:1px solid rgba(255,255,255,.1);opacity:0;transform:translateY(14px);animation:aw-up .8s cubic-bezier(.2,.7,.2,1) both}',
    '.aw-b:nth-child(2){animation-delay:.15s}.aw-b:nth-child(3){animation-delay:.3s}',
    '@keyframes aw-up{to{opacity:1;transform:none}}',
    '.aw-k{margin:0;font-size:14px;font-weight:800;letter-spacing:.02em;color:#fff}',
    '.aw-n{margin:-4px 0 0;font-size:clamp(32px,3.4vw,46px);font-weight:900;letter-spacing:-.03em;line-height:1.1;color:var(--ac)}.aw-n em{font-style:normal;color:rgba(255,255,255,.6);margin:0 .25em;font-weight:300}',
    '.aw-q{margin:-2px 0 0;font-size:clamp(17px,1.7vw,20px);font-weight:800;line-height:1.45;color:#fff}.aw-q::before{content:"“";color:var(--ac);margin-right:2px}.aw-q::after{content:"”";color:var(--ac);margin-left:2px}',
    '.aw-row{margin-top:auto;padding-top:14px;border-top:1px solid rgba(255,255,255,.08)}',
    '.aw-top{display:flex;align-items:center;justify-content:space-between;gap:14px}.aw-tt{display:flex;flex-direction:column;gap:8px;min-width:0}',
    '.aw-fig{flex:none;width:104px;height:104px;position:relative}',
    '.aw-fig svg{display:block;width:100%;height:100%;overflow:visible}',
    '.aw-st{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;font-size:13px;color:rgba(255,255,255,.6);line-height:1.4}',
    '.aw-st b{color:#fff;font-weight:700;font-variant-numeric:tabular-nums}',
    '.aw-c{font-variant-numeric:tabular-nums}',
    '.aw-bar{display:flex;align-items:center;gap:16px}',
    '.aw-next{min-height:64px;padding:0 34px;border:0;border-radius:34px;background:#F86227;color:#1D1D1F;font:900 19px "Noto Sans KR",sans-serif;box-shadow:0 8px 28px rgba(248,98,39,.35);cursor:pointer}',
    '.aw-next:hover{background:#FF7A42}.aw-next:active{transform:translateY(2px)}',
    '.aw-ov button:focus:not(:focus-visible){outline:none}.aw-ov button:focus-visible{outline:3px solid #FFE45C;outline-offset:3px;box-shadow:0 0 0 2px #07080B}',
    '.aw-skip{position:absolute;top:calc(16px + env(safe-area-inset-top));right:18px;z-index:4;background:none;border:0;color:rgba(255,255,255,.55);font-size:13px;min-height:36px;padding:0 6px;cursor:pointer}',
    /* 듀오: 깔끔한 원형 관계도 (Hans 12-24: 겹치던 굽은 화살표 대신). 곧은 선 하나 = 두 사람 사이 답장, 굵기 = 횟수. 듀오 선만 밝게 */
    '.aw-duo{--bg:#0A0F1F;--ac:#5B8CFF}',
    '.aw-duo .aw-n{font-size:clamp(24px,2.4vw,34px)}', '.aw-nm{white-space:nowrap}.aw-n em:first-child{margin-left:0}.aw-host .aw-n,.aw-ghost .aw-n{white-space:nowrap}', /* 두 사람 이름이 한 줄에 */
    '.net-e{stroke:rgba(255,255,255,.16);stroke-linecap:round}.net-e.duo{stroke:var(--ac)}',
    '.net-n{fill:#2A3550}.net-n.duo{fill:var(--ac);stroke:#fff;stroke-width:1.5}',
    '.aw-ov .net-l{font:700 11px "Noto Sans KR",sans-serif;fill:#fff}',
    /* 방장: 가는 선 왕관 */
    '.aw-host{--bg:#110F0A;--ac:#D8B46A}',
    '.host-crown path{fill:none;stroke:var(--ac);stroke-width:2.4;stroke-linejoin:round;stroke-dasharray:420;stroke-dashoffset:420;animation:aw-draw 1.6s cubic-bezier(.5,0,.2,1) .4s forwards}',
    '.host-crown circle{fill:none;stroke:rgba(216,180,106,.2)}',
    '@keyframes aw-draw{to{stroke-dashoffset:0}}',
    /* 생사확인: 가는 선 소나 */
    '.aw-ghost{--bg:#07120F;--ac:#6FD3A6}',
    '.son{position:absolute;inset:0;border-radius:50%;border:1px solid rgba(111,211,166,.35);overflow:hidden}',
    '.son i.r{position:absolute;left:50%;top:50%;border:1px solid rgba(111,211,166,.18);border-radius:50%;transform:translate(-50%,-50%)}',
    '.son-sweep{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,rgba(111,211,166,.3),transparent 60deg);animation:aw-spin 4s linear infinite}',
    '@keyframes aw-spin{to{transform:rotate(360deg)}}',
    '.son-dot{position:absolute;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:var(--ac);opacity:.7}',
    '.son-miss{position:absolute;left:72%;top:68%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:1px dashed rgba(255,255,255,.6)}',
    '@media(max-width:899px){.aw-grid{grid-template-columns:minmax(0,440px)}.aw-wrap{justify-content:flex-start;gap:18px;padding-top:56px}.aw-b{padding:18px 18px 16px;gap:10px}.aw-fig{width:80px;height:80px}.aw-next{width:100%;max-width:440px}}',
    '@media(prefers-reduced-motion:reduce){.aw-ov *{animation:none!important;transition:none!important}.aw-b{opacity:1;transform:none}.host-crown path{stroke-dashoffset:0}}',
    /* 페이지 안: 다시 보기 */
    '.aw-replay{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}',
    '.aw-chip{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:600;font-size:14px;min-height:40px}',
    '.aw-chip small{font-weight:400;opacity:.7;margin-left:6px}'
  ].join('\n');

  /* 관계도 이름표: 괄호 · 띄어쓴 뒷말은 떼고 네 글자까지 (Hans 12-24: '김…'으로 잘림) */
  var short = function (s) { s = String(s || '').replace(/\s*[(\[].*$/, '').trim(); var w = s.split(/\s+/)[0]; s = Array.from(w || s); return s.length > 4 ? s.slice(0, 4).join('') + '…' : s.join(''); };

  /* 듀오 관계도: 원 위에 같은 크기 점, 두 사람 사이 곧은 선 하나(굵기 = 주고받은 답장). 약한 선은 뺌.
     이름은 듀오 두 사람만 → 작은 그림에서도 겹치지 않음 */
  function network(d, P) {
    var net = d.net, nodes = net && net.nodes ? net.nodes.map(function (x) { return Array.isArray(x) ? x[0] : x; }) : [d.a, d.b];
    if (nodes.indexOf(d.a) < 0) nodes.push(d.a); if (nodes.indexOf(d.b) < 0) nodes.push(d.b);
    nodes = nodes.slice(0, 10);
    var S = 100, c = 50, R = 36, n = nodes.length, pos = {};
    /* 듀오가 위쪽 양옆에 오도록 돌림 */
    var ia = nodes.indexOf(d.a); nodes = nodes.slice(ia).concat(nodes.slice(0, ia));
    nodes.forEach(function (i, k) { var a = -Math.PI / 2 - Math.PI / n + k * 2 * Math.PI / n; pos[i] = [c + R * Math.cos(a), c + R * Math.sin(a)]; });
    var E = (net && net.edges || []).map(function (e) { return [e[0], e[1], e.length >= 5 ? e[2] + e[3] : e[2]]; }), mx = 1;
    E.forEach(function (e) { mx = Math.max(mx, e[2]); });
    var isDuo = function (e) { return (e[0] === d.a && e[1] === d.b) || (e[0] === d.b && e[1] === d.a); };
    if (!E.some(isDuo)) E.push([d.a, d.b, mx]);
    var keep = E.filter(function (e) { return isDuo(e) || e[2] >= mx * .25; }).sort(function (x, y) { return isDuo(x) - isDuo(y) || x[2] - y[2]; });
    var lines = keep.map(function (e) { var p = pos[e[0]], q = pos[e[1]]; if (!p || !q) return ''; var duo = isDuo(e);
      return '<line class="net-e' + (duo ? ' duo' : '') + '" x1="' + p[0].toFixed(1) + '" y1="' + p[1].toFixed(1) + '" x2="' + q[0].toFixed(1) + '" y2="' + q[1].toFixed(1) + '" stroke-width="' + (duo ? 3.4 : (.6 + 2 * e[2] / mx)).toFixed(2) + '"/>'; }).join('');
    var dots = nodes.map(function (i) { var p = pos[i], duo = i === d.a || i === d.b;
      return '<circle class="net-n' + (duo ? ' duo' : '') + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (duo ? 5 : 3.2) + '"/>' +
        (duo ? '<text class="net-l" x="' + (p[0] < c - 2 ? p[0] - 6 : p[0] > c + 2 ? p[0] + 6 : p[0]).toFixed(1) + '" y="' + (p[1] - 9).toFixed(1) + '" text-anchor="' + (p[0] < c - 2 ? 'start' : p[0] > c + 2 ? 'end' : 'middle') + '">' + esc(short(P[i])) + '</text>' : ''); }).join('');
    return '<svg viewBox="0 0 ' + S + ' ' + S + '" role="img" aria-label="누가 누구와 답장을 주고받는지">' + lines + dots + '</svg>';
  }

  /* 상마다 한 줄 평 (Hans 12-23). 이름 뒤에는 조사가 필요 없는 말로 */
  function line(list, key) { var h = 0; for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0; return list[h % list.length]; }
  function panels(A, T, P) {
    var out = [];
    var st = function (items) { items = items.filter(Boolean); return '<ul class="aw-st">' + items.map(function (x) { return '<li>' + x[0] + ' <b>' + x[1] + '</b></li>'; }).join('') + '</ul>'; };
    if (A.duo) {
      var d = A.duo, a = P[d.a], b = P[d.b];
      out.push({ k: 'duo', title: '올해의 듀오', who: a + ' × ' + b,
        name: '<span class="aw-nm">' + esc(a) + '</span> <span class="aw-nm"><em>×</em>' + esc(b) + '</span>', /* 이름 가운데서 줄이 바뀌지 않게, 바뀌면 × 앞에서 */
        quip: line(['둘만 있어도 이 방은 돌아갑니다.', '한 명이 말하면 한 명이 받는, 올해의 핑퐁 콤비.', '둘이 조용하면 방 전체가 조용해져요.', '서로의 메시지 알림은 꺼 둘 수 없는 사이.'], a + b),
        fig: network(d, P),
        stats: st([['주고받은 답장', cnt(d.n) + '번'], d.lift >= 1.5 ? ['다른 사람보다', d.lift + '배 잘 이어짐'] : null, d.days ? ['둘만 떠든 날', d.days + '일'] : null, T.duo && T.duo.rally ? ['최장 핑퐁', T.duo.rally + '번'] : null]) });
    }
    if (A.host) {
      var h = A.host, nm = P[h.i], q = T.host;
      out.push({ k: 'host', title: '이 방의 방장', who: nm, name: esc(nm),
        quip: line(['조용한 방에 불을 켜는 사람.', '이 사람이 말을 걸어야 방이 깨어나요.', '대화의 시작 버튼, 올해도 이 사람.', '아무도 말 안 할 때 먼저 말하는 용기.'], nm),
        fig: '<svg class="host-crown" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56"/><circle cx="60" cy="60" r="40"/><path d="M22 84 L28 42 L46 62 L60 30 L74 62 L92 42 L98 84 Z M22 84 H98"/></svg>',
        stats: st([['먼저 말 건 횟수', cnt(h.starts) + '번'], ['30분 안에 답이 온 비율', Math.round(100 * h.ok / Math.max(1, h.starts)) + '%'], q ? ['‘' + esc(q.q) + '’로 연 대화', q.k + '번'] : null, h.called >= 5 ? ['이름 불린 횟수', num(h.called) + '번'] : null]) });
    }
    if (A.ghost) {
      var g = A.ghost, gn = P[g.i], dots = '';
      [[30, 34], [62, 26], [40, 70], [70, 48], [24, 56]].forEach(function (xy, j) { if (j < P.length - 1) dots += '<span class="son-dot" style="left:' + xy[0] + '%;top:' + xy[1] + '%"></span>'; });
      out.push({ k: 'ghost', title: '생사확인 필요', who: gn, name: esc(gn),
        quip: g.mode === 'quiet' ? line(['읽고만 있는 걸로 믿겠습니다.', '살아 있다면 ㅋ 하나만 보내 주세요.', '다들 걱정하고 있어요. 조금은요.'], gn) : line(['1년에 몇 번 안 나타나는 희귀종.', '나타날 때마다 작은 이벤트예요.', '이 방의 전설로 남을 사람.'], gn),
        fig: '<div class="son"><i class="r" style="width:33%;height:33%"></i><i class="r" style="width:66%;height:66%"></i><div class="son-sweep"></div>' + dots + '<span class="son-miss"></span></div>',
        stats: g.mode === 'quiet'
          ? st([['소식 없음', cnt(g.days) + '일째'], ['그사이 쌓인 메시지', num(g.after) + '개'], T.ghost && T.ghost.q ? ['마지막 말', '‘' + esc(T.ghost.q) + '’'] : null])
          : st([['나타난 날', cnt(g.present) + '일'], ['생사 불명', num(g.roomDays - g.present) + '일'], ['메시지', num(g.msgs) + '개']]) });
    }
    return out;
  }

  function countUp(root) {
    root.querySelectorAll('.aw-c').forEach(function (el) {
      var to = Number(el.dataset.to) || 0, t0 = performance.now(), dur = 1200;
      if (reduce) { el.textContent = num(to); return; }
      (function step(t) { var u = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - u, 3); el.textContent = num(Math.round(to * e)); if (u < 1) requestAnimationFrame(step); })(t0);
    });
  }

  IB.awardShow = function (o) {
    var A = (o && o.awards) || {}, T = (o && o.text) || {}, P = (o && o.people) || [];
    var list = panels(A, T, P);
    if (!document.getElementById('aw-css')) { var stl = document.createElement('style'); stl.id = 'aw-css'; stl.textContent = CSS; document.head.appendChild(stl); }
    var ov = document.getElementById('awShow');
    if (!ov) { ov = document.createElement('div'); ov.id = 'awShow'; ov.className = 'aw-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '2026 이 방 시상식'); document.body.appendChild(ov); }
    var paint = function () {
      ov.innerHTML = '<div class="aw-wrap"><h2 class="aw-h"><small>2026 Awards</small><b>이 방 시상식</b></h2>' +
        '<div class="aw-grid" style="--n:' + Math.max(1, list.length) + '">' + list.map(function (p) {
          /* 위: 상 이름(흰색) · 받는 사람(가장 크게), 그 오른쪽에 그림 → 한 줄 평 → 숫자 (Hans 12-24) */
          return '<section class="aw-b aw-' + p.k + '" data-k="' + p.k + '" aria-label="' + esc(p.title) + '"><div class="aw-top"><div class="aw-tt"><p class="aw-k">' + esc(p.title) + '</p><p class="aw-n">' + p.name + '</p></div><div class="aw-fig">' + p.fig + '</div></div><p class="aw-q">' + esc(p.quip) + '</p>' +
            '<div class="aw-row">' + p.stats + '</div></section>';
        }).join('') + '</div>' +
        '<div class="aw-bar"><button type="button" class="aw-next" id="awNext">' + esc(o.lastLabel || '통계자료 보기') + ' →</button></div></div>' +
        ''; /* 건너뛰기는 없앰 (Hans 12-24: 위 단계 막대와 겹침). 닫기는 아래 버튼 · Esc · 뒤로 */
      ov.querySelector('#awNext').addEventListener('click', function (e) { e.stopPropagation(); close(); });
    };
    var done = null, layer = null;
    function close() { if (layer) { var l = layer; layer = null; l.close(); } ov.hidden = true; document.documentElement.style.overflow = ''; var f = done; done = null; if (f) f(); }
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    return {
      count: list.length, list: list,
      hide: function () { if (ov.hidden) return; done = null; close(); }, /* onDone 없이 닫기 (단계 막대에서 '칭호') */
      /* 세 상을 한꺼번에 (at은 예전 호환: 무시) */
      open: function (onDone) {
        if (!list.length) { if (onDone) onDone(); return; }
        done = onDone || null; paint(); ov.hidden = false; ov.scrollTop = 0; document.documentElement.style.overflow = 'hidden';
        countUp(ov);
        /* 이름이 칸보다 길면 넘치지 않을 때까지 글자를 줄임(18px까지) — 이름 가운데서 줄바꿈 · 잘림 없음 (Hans 12-24) */
        var fitN = function () { [].forEach.call(ov.querySelectorAll('.aw-n'), function (n) { n.style.fontSize = ''; var f = parseFloat(getComputedStyle(n).fontSize); for (var k = 0; k < 24 && n.scrollWidth > n.clientWidth + 1 && f > 18; k++) { f -= 1.5; n.style.fontSize = f + 'px'; } }); };
        fitN(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitN);
        /* 뒤 화면은 inert, 뒤로 = 닫기 (점검 A-01 · N-01) */
        if (!layer && IB.layer) layer = IB.layer(ov, function () { layer = null; close(); });
        ov.querySelector('#awNext').focus({ preventScroll: true });
      }
    };
  };
})();

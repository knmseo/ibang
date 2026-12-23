/* 2026 이 방 시상식: 올해의 듀오 · 이방의 방장 · 생사확인필요를 카드가 아니라 한 장씩 전체 화면으로 보여 줌.
   IB.awardShow({ awards, text, people }) → { count, open(onDone) }
   - awards: result.awards (숫자 · 사람 번호), text: 기기 안 인용(quotes._awards), people: 이름 목록
   - 화면을 누르거나 '다음'으로 넘김. 마지막 장 뒤에 onDone (팩 열기 등) */
(function () {
  'use strict';
  var IB = window.IB = window.IB || {};
  var esc = function (s) { return IB.esc(s); };
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var num = function (n) { return Number(n || 0).toLocaleString('ko-KR'); };
  var initial = function (n) { /* 예전 원 안 글자용. 지금은 안 씀 */ return Array.from(String(n || '?').replace(/^[김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용](?=[가-힣]{2}$)/, ''))[0] || '?'; };
  var cnt = function (n) { return '<b class="aw-c" data-to="' + (Number(n) || 0) + '">' + (reduce ? num(n) : '0') + '</b>'; };

  /* 프리미엄 톤(Hans 12-23): 짙은 단색 바탕, 가는 선, 절제된 움직임. 굵은 테두리 · 딱딱한 그림자 · 스티커 없음 */
  var CSS = [
    '.aw-ov{position:fixed;inset:0;z-index:95;background:#07080B;color:#fff;overflow:hidden;font-family:"Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere;-webkit-tap-highlight-color:transparent}',
    '.aw-ov[hidden]{display:none}',
    '.aw-p{position:absolute;inset:0;display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;padding:64px 24px 112px;text-align:center;background:var(--bg);color:#fff;opacity:0;visibility:hidden;transition:opacity .6s,visibility 0s .6s}',
    '.aw-p.on{opacity:1;visibility:visible;transition:opacity .6s}',
    '.aw-in{margin:auto 0;width:100%;display:flex;flex-direction:column;align-items:center;gap:14px}',
    '.aw-in>*{opacity:0;transform:translateY(10px)}',
    '.on .aw-in>*{animation:aw-up .8s cubic-bezier(.2,.7,.2,1) both}',
    '.on .aw-in>:nth-child(2){animation-delay:.08s}.on .aw-in>:nth-child(3){animation-delay:.2s}.on .aw-in>:nth-child(4){animation-delay:.35s}.on .aw-in>:nth-child(5){animation-delay:.5s}.on .aw-in>:nth-child(6){animation-delay:.65s}.on .aw-in>:nth-child(7){animation-delay:.8s}',
    '@keyframes aw-up{to{opacity:1;transform:none}}',
    '.aw-k{margin:0;font-size:11px;font-weight:500;letter-spacing:.32em;color:var(--ac);text-transform:uppercase}',
    '.aw-t{margin:0;font-weight:700;font-size:clamp(38px,10vw,84px);line-height:1.05;letter-spacing:-.035em}',
    '.aw-n{margin:0;font-weight:400;font-size:clamp(20px,5.4vw,32px);letter-spacing:-.01em;color:rgba(255,255,255,.86)}',
    '.aw-n em{font-style:normal;color:var(--ac);margin:0 .35em;font-weight:300}',
    '.aw-q{margin:4px 0 0;max-width:520px;padding:12px 18px;border-radius:14px;background:rgba(255,255,255,.07);font-size:clamp(15px,4vw,18px);font-weight:700;line-height:1.5;color:#fff}.aw-q::before{content:"한 줄 평";display:block;margin-bottom:3px;font-size:11px;font-weight:800;color:var(--ac,#5B8CFF);letter-spacing:.02em}',
    '.aw-s{margin:0;max-width:520px;font-size:clamp(14px,3.8vw,17px);font-weight:400;line-height:1.7;color:rgba(255,255,255,.62)}',
    '.aw-c{font-weight:600;color:#fff;font-variant-numeric:tabular-nums}',
    '.aw-st{display:flex;flex-wrap:wrap;justify-content:center;margin:6px 0 0;padding:0;list-style:none;font-size:13px;color:rgba(255,255,255,.55)}',
    '.aw-st li{padding:0 14px;border-left:1px solid rgba(255,255,255,.16)}.aw-st li:first-child{border-left:0}',
    '.aw-st b{color:#fff;font-weight:600;margin-left:6px;font-variant-numeric:tabular-nums}',
    '.aw-rule{width:28px;height:1px;background:var(--ac);opacity:.8}',
    '.aw-g{position:relative;width:min(520px,100%);height:clamp(170px,30vh,260px);margin:4px 0}',
    '.aw-fig{width:min(520px,100%);margin:4px 0 0;text-align:left}',
    '.aw-fig h3{margin:0 0 8px;font-size:12px;font-weight:500;letter-spacing:.06em;color:rgba(255,255,255,.5)}',
    '.aw-fig svg{display:block;width:100%;height:auto;overflow:visible}',
    '.aw-fig text{font:400 10px "Noto Sans KR",sans-serif;fill:rgba(255,255,255,.45)}',
    '.aw-lg{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:8px;font-size:12px;color:rgba(255,255,255,.6)}',
    '.aw-lg i{display:inline-block;width:14px;height:2px;margin-right:6px;vertical-align:3px}',
    '.aw-lg b{font-weight:600;color:#fff;margin-left:4px;font-variant-numeric:tabular-nums}',
    '.aw-bar{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 24px calc(20px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--bgb,#07080B) 40%);z-index:3}',
    '.aw-dots{display:flex;gap:6px}.aw-dots i{width:18px;height:2px;background:rgba(255,255,255,.22)}.aw-dots i.on{background:#fff}',
    '.aw-next{min-height:46px;padding:0 22px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;font-weight:500;font-size:15px;border-radius:999px;letter-spacing:.01em}',
    '.aw-next:active{background:rgba(255,255,255,.08)}',
    '.aw-ov button:focus:not(:focus-visible){outline:none}.aw-ov button:focus-visible{outline:3px solid #FFE45C;outline-offset:3px;box-shadow:0 0 0 2px #07080B}',
    '.aw-prev{min-height:46px;padding:0 18px;border:0;background:transparent;color:rgba(255,255,255,.7);font-weight:500;font-size:15px;border-radius:999px}.aw-prev[hidden]{display:block;visibility:hidden}',
    '.aw-skip{position:absolute;top:calc(16px + env(safe-area-inset-top));right:18px;z-index:4;background:none;border:0;color:rgba(255,255,255,.55);font-size:13px;min-height:36px;padding:0 6px}',
    /* 듀오: 숨은 1:1 지도 + 읽씹 확률 곡선 */
    '.aw-duo{--bg:#070B18;--ac:#5B8CFF}',
    '.net-e{fill:none;stroke-linecap:round}',
    '.on .net-e[style]{stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:aw-draw 1.2s cubic-bezier(.5,0,.2,1) forwards}',
    '.on .net-e.duo{animation-duration:1.6s}',
    '.net-r{list-style:none;margin:6px 0 0;padding:0;counter-reset:r;font-size:13px}',
    '.net-r li{display:flex;align-items:baseline;gap:10px;padding:7px 0;border-top:1px solid rgba(255,255,255,.08);counter-increment:r;color:rgba(255,255,255,.75)}',
    '.net-r li::before{content:"0" counter(r);font-size:11px;color:var(--ac);letter-spacing:.1em}',
    '.net-r span{flex:1}.net-r b{font-weight:600;color:#fff;font-variant-numeric:tabular-nums}.net-r small{color:rgba(255,255,255,.4);font-variant-numeric:tabular-nums;min-width:52px;text-align:right}',
    '@keyframes aw-draw{to{stroke-dashoffset:0}}',
    '.net-n{fill:#0B1022;stroke:rgba(255,255,255,.45);stroke-width:1}.net-n.duo{fill:var(--ac);stroke:#fff;stroke-width:1.5}',
    '.aw-fig text.net-l{fill:rgba(255,255,255,.7);font-size:11px}.aw-fig text.net-l.duo{fill:#fff;font-weight:600}',
    /* 방장: 가는 선 왕관 */
    '.aw-host{--bg:#0B0A08;--ac:#D8B46A}',
    '.host-ring{position:absolute;left:50%;top:50%;border:1px solid rgba(216,180,106,.18);border-radius:50%;transform:translate(-50%,-50%)}',
    '.host-crown{position:absolute;left:50%;top:50%;width:clamp(120px,32vw,180px);transform:translate(-50%,-56%)}',
    '.host-crown path{fill:none;stroke:var(--ac);stroke-width:1.6;stroke-linejoin:round;stroke-dasharray:420;stroke-dashoffset:420}',
    '.on .host-crown path{animation:aw-draw 1.8s cubic-bezier(.5,0,.2,1) .3s forwards}',
    '.host-op{position:absolute;left:0;right:0;bottom:2%;display:flex;justify-content:center;gap:18px;flex-wrap:wrap}',
    '.host-op p{margin:0;font-size:13px;color:rgba(255,255,255,.5);opacity:0}',
    '.on .host-op p{animation:aw-up .8s both}',
    /* 생사확인: 가는 선 소나 */
    '.aw-ghost{--bg:#050D0C;--ac:#6FD3A6}',
    '.son{position:absolute;left:50%;top:50%;width:min(240px,58vw,28vh);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:1px solid rgba(111,211,166,.35);overflow:hidden}',
    '.son i.r{position:absolute;left:50%;top:50%;border:1px solid rgba(111,211,166,.18);border-radius:50%;transform:translate(-50%,-50%)}',
    '.son i.x{position:absolute;background:rgba(111,211,166,.14)}.son i.x.h{left:0;right:0;top:50%;height:1px}.son i.x.v{top:0;bottom:0;left:50%;width:1px}',
    '.son-sweep{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,rgba(111,211,166,.28),transparent 60deg)}',
    '.on .son-sweep{animation:aw-spin 4s linear infinite}',
    '@keyframes aw-spin{to{transform:rotate(360deg)}}',
    '.son-dot{position:absolute;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:var(--ac);opacity:.2}',
    '.on .son-dot{animation:son-ping 4s ease-out infinite}',
    '@keyframes son-ping{0%{opacity:1}60%{opacity:.25}100%{opacity:.2}}',
    '.son-miss{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:1px dashed rgba(255,255,255,.55)}',
    '.son-tag{position:absolute;left:50%;bottom:0;transform:translateX(-50%);font-size:12px;letter-spacing:.12em;color:var(--ac);white-space:nowrap}',
    '@media(max-height:680px){.aw-g{height:150px}.aw-t{font-size:clamp(32px,9vw,64px)}.aw-p{padding-top:52px}}',
    '@media(prefers-reduced-motion:reduce){.aw-ov *{animation:none!important;transition:none!important}.aw-in>*,.host-op p{opacity:1!important;transform:none!important}.net-e.duo,.host-crown path{stroke-dashoffset:0!important}}',
    /* 페이지 안: 다시 보기 */
    '.aw-replay{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}',
    '.aw-chip{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:600;font-size:14px;min-height:40px}',
    '.aw-chip small{font-weight:400;opacity:.7;margin-left:6px}'
  ].join('\n');

  var short = function (s) { s = Array.from(String(s || '').replace(/\s*[(\[].*$/, '')); return s.length > 5 ? s.slice(0, 4).join('') + '…' : s.join(''); };

  /* 숨은 1:1 지도: 원 위 최대 12명. 점 크기 = 메시지 수, 두 사람 사이 굽은 선 두 개 = 방향별 답장(굵기),
     색 = 예상 대비 배수(1.3배 이상 파랑, 듀오는 가장 밝게, 0.8배 미만 점선). 아래 순위 = 듀오 말고 숨은 1:1 */
  function network(d, P) {
    var net = d.net; if (!net || !net.nodes || net.nodes.length < 3) return '';
    var nodes = net.nodes.map(function (x) { return Array.isArray(x) ? x : [x, 1]; });
    var W = 340, H = 300, cx = W / 2, cy = H / 2, R = 118, n = nodes.length, pos = {}, maxE = 1, maxM = 1;
    nodes.forEach(function (x, k) { var a = -Math.PI / 2 + k * 2 * Math.PI / n; pos[x[0]] = [cx + R * Math.cos(a), cy + R * .92 * Math.sin(a)]; if (x[1] > maxM) maxM = x[1]; });
    var rad = {}; nodes.forEach(function (x) { rad[x[0]] = 3 + 7 * Math.sqrt(x[1] / maxM); });
    var E = net.edges.map(function (e) { return e.length >= 5 ? e : [e[0], e[1], Math.ceil(e[2] / 2), Math.floor(e[2] / 2), e[3]]; });
    E.forEach(function (e) { maxE = Math.max(maxE, e[2], e[3]); });
    var duoE = function (e) { return (e[0] === d.a && e[1] === d.b) || (e[0] === d.b && e[1] === d.a); };
    var arc = function (p, q, bend) { var mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, k = bend * Math.min(28, L * .12);
      return 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' Q' + (mx - dy / L * k).toFixed(1) + ' ' + (my + dx / L * k).toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); };
    var order = E.slice().sort(function (x, y) { return (duoE(x) - duoE(y)) || (x[4] - y[4]); }), body = '';
    order.forEach(function (e, j) {
      var p = pos[e[0]], q = pos[e[1]]; if (!p || !q) return;
      var duo = duoE(e), hot = e[4] >= 1.3, cold = e[4] < .8;
      var col = duo ? 'var(--ac)' : hot ? 'rgba(91,140,255,' + Math.min(.85, .3 + (e[4] - 1.3) * .35).toFixed(2) + ')' : 'rgba(255,255,255,' + (cold ? .1 : .18) + ')';
      [[p, q, e[2], e[1]], [q, p, e[3], e[0]]].forEach(function (z) {
        if (!z[2]) return;
        /* 화살촉이 점에 가리지 않게 끝을 받는 사람 점 바깥까지만 */
        var to = z[1], dx0 = to[0] - z[0][0], dy0 = to[1] - z[0][1], L0 = Math.hypot(dx0, dy0) || 1, cut = (rad[z[3]] || 4) + 3;
        z = [z[0], [to[0] - dx0 / L0 * cut, to[1] - dy0 / L0 * cut], z[2]];
        var w = (.4 + 3.6 * Math.sqrt(z[2] / maxE)).toFixed(2), len = (Math.hypot(z[1][0] - z[0][0], z[1][1] - z[0][1]) * 1.06).toFixed(0);
        body += '<path class="net-e' + (duo ? ' duo' : '') + '" d="' + arc(z[0], z[1], 1) + '" stroke="' + col + '" stroke-width="' + w + '"' + (cold ? ' stroke-dasharray="2 3"' : ' style="--len:' + len + ';animation-delay:' + (.3 + j * .04).toFixed(2) + 's"') + ' marker-end="url(#aw-ar' + (duo ? 'd' : hot ? 'h' : 'n') + ')"/>';
      });
    });
    var dots = nodes.map(function (x) {
      var i = x[0], p = pos[i], duo = i === d.a || i === d.b, rr = rad[i].toFixed(1), dy = p[1] - cy, dx = p[0] - cx;
      var tx = p[0] + (dx / R) * 16, ty = p[1] + (dy / R) * 18 + 4, anchor = Math.abs(dx) < 20 ? 'middle' : dx > 0 ? 'start' : 'end';
      return '<circle class="net-n' + (duo ? ' duo' : '') + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + rr + '"/>' +
        '<text class="net-l' + (duo ? ' duo' : '') + '" x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="' + anchor + '">' + esc(short(P[i])) + '</text>';
    }).join('');
    var mk = function (id, c) { return '<marker id="aw-ar' + id + '" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L6 3L0 6z" fill="' + c + '"/></marker>'; };
    var rank = E.filter(function (e) { return !duoE(e) && e[4] >= 1.3 && e[2] + e[3] >= 6; }).sort(function (x, y) { return y[4] - x[4]; }).slice(0, 3);
    var list = rank.length ? '<ol class="net-r">' + rank.map(function (e) { var one = e[2] >= e[3] ? [e[0], e[1], e[2], e[3]] : [e[1], e[0], e[3], e[2]];
      return '<li><span>' + esc(short(P[one[0]])) + ' ⇄ ' + esc(short(P[one[1]])) + '</span><b>' + e[4] + '배</b><small>' + one[2] + ' : ' + one[3] + '</small></li>'; }).join('') + '</ol>' : '';
    return '<div class="aw-fig"><h3>숨은 1:1</h3><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="누가 누구에게 답하는지"><defs>' + mk('d', '#5B8CFF') + mk('h', 'rgba(91,140,255,.7)') + mk('n', 'rgba(255,255,255,.3)') + '</defs>' + body + dots + '</svg>' + list + '</div>';
  }

  /* 상마다 한 줄 평 (Hans 12-23). 이름 뒤에는 조사가 필요 없는 말로 */
  function line(list, key) { var h = 0; for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0; return list[h % list.length]; }
  function aq(t) { return '<p class="aw-q">' + esc(t) + '</p>'; }
  function panels(A, T, P) {
    var out = [], n = 0, total = ['duo', 'host', 'ghost'].filter(function (k) { return A[k]; }).length;
    var head = function (t) { n++; return '<p class="aw-k">2026 Awards · 0' + n + ' / 0' + total + '</p><h2 class="aw-t">' + t + '</h2>'; };
    var st = function (items) { items = items.filter(Boolean); return items.length ? '<ul class="aw-st">' + items.map(function (x) { return '<li>' + x[0] + '<b>' + x[1] + '</b></li>'; }).join('') + '</ul>' : ''; };
    if (A.duo) {
      var d = A.duo, a = P[d.a], b = P[d.b];
      out.push({ k: 'duo', title: '올해의 듀오', who: a + ' × ' + b, html: head('올해의 듀오') +
        '<p class="aw-n">' + esc(a) + '<em>×</em>' + esc(b) + '</p>' +
        '<p class="aw-s">서로 주고받은 답장 ' + cnt(d.n) + '번' + (d.lift >= 1.5 ? ' · 다른 사람과보다 ' + d.lift + '배 잘 이어짐' : '') + '</p>' +
        aq(line(['둘만 있어도 이 방은 돌아갑니다.', '한 명이 말하면 한 명이 받는, 올해의 핑퐁 콤비.', '둘이 조용하면 방 전체가 조용해져요.', '서로의 메시지 알림은 꺼 둘 수 없는 사이.'], a + b)) +
        network(d, P) +
        st([d.days ? ['둘만 떠든 날', d.days + '일'] : null, T.duo && T.duo.rally ? ['최장 핑퐁', T.duo.rally + '번'] : null]) });
    }
    if (A.host) {
      var h = A.host, nm = P[h.i], q = T.host;
      out.push({ k: 'host', title: '이방의 방장', who: nm, html: head('이방의 방장') +
        '<div class="aw-g"><i class="host-ring" style="width:150px;height:150px"></i><i class="host-ring" style="width:230px;height:230px"></i>' +
        '<svg class="host-crown" viewBox="0 0 120 84" aria-hidden="true"><path d="M10 70 L16 24 L38 46 L60 10 L82 46 L104 24 L110 70 Z M10 70 H110"/></svg>' +
        (q ? '<div class="host-op">' + [0, 1, 2].map(function (i) { return '<p style="animation-delay:' + (1.4 + i * .35) + 's">‘' + esc(q.q) + '’</p>'; }).join('') + '</div>' : '') + '</div>' +
        '<p class="aw-n">' + esc(nm) + '</p><span class="aw-rule"></span>' +
        '<p class="aw-s">조용한 방에 먼저 말을 건 ' + cnt(h.starts) + '번 · 그중 ' + Math.round(100 * h.ok / Math.max(1, h.starts)) + '%는 30분 안에 답이 옴</p>' + aq(line(['조용한 방에 불을 켜는 사람.', '이 사람이 말을 걸어야 방이 깨어나요.', '대화의 시작 버튼, 올해도 이 사람.', '아무도 말 안 할 때 먼저 말하는 용기.'], nm)) +
        st([q ? ['‘' + esc(q.q) + '’로 연 대화', q.k + '번'] : null, h.called >= 5 ? ['이름 불린 횟수', num(h.called) + '번'] : null]) });
    }
    if (A.ghost) {
      var g = A.ghost, gn = P[g.i];
      var others = P.map(function (_, k) { return k; }).filter(function (k) { return k !== g.i; }).slice(0, 7), dots = '', seed = 7;
      others.forEach(function (k, j) { var ang = (j * 360 / Math.max(1, others.length) + 25 + (seed = (seed * 37 + k * 11) % 50)) % 360, r = 18 + (j * 13 + k * 7) % 22, x = 50 + r * Math.sin(ang * Math.PI / 180), y = 50 - r * Math.cos(ang * Math.PI / 180);
        dots += '<span class="son-dot" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;animation-delay:' + (ang / 360 * 4 - 4).toFixed(2) + 's"></span>'; });
      out.push({ k: 'ghost', title: '생사확인필요', who: gn, html: head('생사확인필요') +
        '<div class="aw-g"><div class="son"><i class="r" style="width:33%;height:33%"></i><i class="r" style="width:66%;height:66%"></i><i class="x h"></i><i class="x v"></i><div class="son-sweep"></div>' + dots +
        '<span class="son-miss" style="left:74%;top:70%"></span></div><span class="son-tag">NO SIGNAL</span></div>' +
        '<p class="aw-n">' + esc(gn) + '</p><span class="aw-rule"></span>' +
        (g.mode === 'quiet'
          ? '<p class="aw-s">' + cnt(g.days) + '일째 소식 없음 · 그사이 메시지 ' + num(g.after) + '개</p>' + aq(line(['읽고만 있는 걸로 믿겠습니다.', '살아 있다면 ㅋ 하나만 보내 주세요.', '다들 걱정하고 있어요. 조금은요.'], gn)) + st([T.ghost && T.ghost.q ? ['마지막 말', '‘' + esc(T.ghost.q) + '’'] : null, g.called >= 2 ? ['그사이 이름 불린 횟수', g.called + '번'] : null])
          : '<p class="aw-s">올해 이 방에 나타난 날 ' + cnt(g.present) + '일 · 나머지 ' + num(g.roomDays - g.present) + '일은 생사 불명</p>' + aq(line(['1년에 몇 번 안 나타나는 희귀종.', '나타날 때마다 작은 이벤트예요.', '이 방의 전설로 남을 사람.'], gn)) + st([['메시지', num(g.msgs) + '개']])) });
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
    if (!document.getElementById('aw-css')) { var st = document.createElement('style'); st.id = 'aw-css'; st.textContent = CSS; document.head.appendChild(st); }
    var ov = document.getElementById('awShow');
    if (!ov) { ov = document.createElement('div'); ov.id = 'awShow'; ov.className = 'aw-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '2026 이 방 시상식'); document.body.appendChild(ov); }
    ov.innerHTML = list.map(function (p) { return '<section class="aw-p aw-' + p.k + '" data-k="' + p.k + '"><div class="aw-in">' + p.html + '</div></section>'; }).join('') +
      '<button type="button" class="aw-skip" id="awSkip">건너뛰기</button>' +
      '<div class="aw-bar"><button type="button" class="aw-prev" id="awPrev" hidden>이전</button><div class="aw-dots">' + list.map(function () { return '<i></i>'; }).join('') + '</div><button type="button" class="aw-next" id="awNext">다음</button></div>';
    var ps = ov.querySelectorAll('.aw-p'), dots = ov.querySelectorAll('.aw-dots i'), cur = -1, done = null, layer = null, lastGo = 0;
    function go(i, force) {
      /* 빠르게 여러 번 눌러도 한 장씩 (점검 C-01) */
      var now = Date.now(); if (!force && now - lastGo < 300) return; lastGo = now;
      if (i < 0) return;
      if (i >= ps.length) { close(); return; }
      if (cur >= 0) { ps[cur].classList.remove('on'); ps[cur].classList.add('off'); }
      cur = i; ps[i].classList.remove('off'); ps[i].scrollTop = 0; ov.style.setProperty('--bgb', getComputedStyle(ps[i]).backgroundColor);
      void ps[i].offsetWidth; ps[i].classList.add('on');
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      ov.querySelector('#awNext').textContent = i === ps.length - 1 ? (o.lastLabel || '인증서 보러 가기') : '다음';
      ov.querySelector('#awPrev').hidden = i === 0;
      countUp(ps[i]);
    }
    function close() { if (layer) { var l = layer; layer = null; l.close(); } ov.hidden = true; document.documentElement.style.overflow = ''; var f = done; done = null; if (f) f(); }
    ov.querySelector('#awNext').addEventListener('click', function (e) { e.stopPropagation(); go(cur + 1); });
    ov.querySelector('#awSkip').addEventListener('click', function (e) { e.stopPropagation(); close(); });
    ov.querySelector('#awPrev').addEventListener('click', function (e) { e.stopPropagation(); go(cur - 1); });
    /* 넘김은 버튼 · 방향키 · 옆으로 쓸기로만 (점검 C-01): 그림을 누르는 것만으로는 넘어가지 않음 */
    var sx = null, sy = 0;
    ov.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; sx = e.clientX; sy = e.clientY; });
    ov.addEventListener('pointerup', function (e) { if (sx == null) return; var dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(cur + (dx < 0 ? 1 : -1)); });
    ov.addEventListener('pointercancel', function () { sx = null; });
    ov.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } else if (e.key === 'Escape') close(); });
    return {
      count: list.length, list: list,
      open: function (onDone, at) {
        if (!list.length) { if (onDone) onDone(); return; }
        done = onDone || null; ov.hidden = false; document.documentElement.style.overflow = 'hidden';
        ps.forEach(function (p) { p.classList.remove('on', 'off'); }); cur = -1; go(at || 0, true);
        /* 뒤 화면은 inert, 뒤로 = 닫기 (점검 A-01 · N-01) */
        if (!layer && IB.layer) layer = IB.layer(ov, function () { layer = null; close(); });
        ov.querySelector('#awNext').focus();
      }
    };
  };
})();

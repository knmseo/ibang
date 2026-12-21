/* 2026 이 방 시상식: 올해의 듀오 · 이방의 방장 · 생사확인필요를 카드가 아니라 한 장씩 전체 화면으로 보여 줌.
   IB.awardShow({ awards, text, people }) → { count, open(onDone) }
   - awards: result.awards (숫자 · 사람 번호), text: 기기 안 인용(quotes._awards), people: 이름 목록
   - 화면을 누르거나 '다음'으로 넘김. 마지막 장 뒤에 onDone (팩 열기 등) */
(function () {
  'use strict';
  var IB = window.IB = window.IB || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var num = function (n) { return Number(n || 0).toLocaleString('ko-KR'); };
  var initial = function (n) { return Array.from(String(n || '?').replace(/^[김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용](?=[가-힣]{2}$)/, ''))[0] || '?'; };
  var cnt = function (n) { return '<b class="aw-c" data-to="' + (Number(n) || 0) + '">' + (reduce ? num(n) : '0') + '</b>'; };

  /* 이방뭐야 만화풍: 단색 배경, 검은 테두리, 딱딱한 그림자. 빛 번짐 · 그라데이션 없음 */
  var INK = '#1A1A1A';
  var CSS = [
    '.aw-ov{position:fixed;inset:0;z-index:95;background:' + INK + ';color:#fff;overflow:hidden;font-family:"Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:break-word;-webkit-tap-highlight-color:transparent}',
    '.aw-ov[hidden]{display:none}',
    '.aw-p{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:72px 22px 108px;text-align:center;background:var(--bg);color:var(--fg);opacity:0;visibility:hidden;transform:translateY(24px);transition:opacity .4s,transform .4s,visibility 0s .4s}',
    '.aw-p.on{opacity:1;visibility:visible;transform:none;transition:opacity .4s,transform .4s}',
    '.aw-p.off{transform:translateY(-24px)}',
    '.aw-k{margin:0;display:inline-block;font-size:13px;font-weight:900;letter-spacing:.04em;background:#fff;color:' + INK + ';border:2.5px solid ' + INK + ';border-radius:999px;padding:4px 12px}',
    '.aw-t{margin:0;font-weight:900;font-size:clamp(44px,12vw,112px);line-height:1.02;letter-spacing:-.05em}',
    '.aw-n{margin:0;font-weight:900;font-size:clamp(26px,7vw,56px);letter-spacing:-.04em;line-height:1.1}',
    '.aw-s{margin:0;max-width:560px;font-size:clamp(16px,4.2vw,22px);font-weight:800;line-height:1.45}',
    '.aw-c{font-weight:900;background:var(--hl);color:' + INK + ';padding:0 6px;border-radius:6px}',
    '.aw-st{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:2px 0 0;padding:0;list-style:none}',
    '.aw-st li{background:#fff;color:' + INK + ';border:2.5px solid ' + INK + ';border-radius:999px;padding:5px 12px;font-size:13px;font-weight:800;box-shadow:3px 3px 0 ' + INK + '}',
    '.aw-g{position:relative;width:min(560px,100%);height:clamp(180px,32vh,280px);margin:4px 0}',
    '.aw-bar{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px calc(18px + env(safe-area-inset-bottom))}',
    '.aw-dots{display:flex;gap:6px}.aw-dots i{width:10px;height:10px;border-radius:50%;background:#fff;border:2px solid ' + INK + '}.aw-dots i.on{background:' + INK + '}',
    '.aw-next{min-height:52px;padding:0 22px;border:2.5px solid ' + INK + ';background:#fff;color:' + INK + ';font-weight:900;font-size:17px;border-radius:999px;box-shadow:4px 4px 0 ' + INK + '}',
    '.aw-next:active{transform:translate(3px,3px);box-shadow:1px 1px 0 ' + INK + '}',
    '.aw-skip{position:absolute;top:calc(14px + env(safe-area-inset-top));right:16px;z-index:2;background:#fff;border:2.5px solid ' + INK + ';border-radius:999px;color:' + INK + ';font-size:13px;font-weight:800;min-height:36px;padding:0 12px}',
    '@keyframes aw-pop{from{opacity:0;transform:scale(.6)}70%{transform:scale(1.08)}to{opacity:1;transform:none}}',
    /* 듀오: 두 사람을 굵은 선으로 잇고 함께 빙글빙글 */
    '.aw-duo{--bg:#004BFA;--fg:#fff;--hl:#FFE45C}',
    '.duo-orbit{position:absolute;left:50%;top:50%;width:min(170px,40vw,22vh);height:0;margin-left:calc(min(170px,40vw,22vh)/-2)}',
    '.on .duo-orbit{animation:aw-pop .7s cubic-bezier(.3,1.4,.5,1) both}',
    '.aw-p>:not(.aw-g){position:relative;z-index:2}',
    '.duo-spin{position:absolute;inset:0}',
    '.on .duo-spin{animation:duo-spin 5s linear .7s infinite}',
    '@keyframes duo-spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}',
    '.duo-line{position:absolute;left:0;right:0;top:-5px;height:10px;background:#fff;border:3px solid ' + INK + ';border-radius:6px}',
    '.duo-av{position:absolute;top:0;width:clamp(70px,18vw,96px);height:clamp(70px,18vw,96px);margin-top:calc(clamp(70px,18vw,96px)/-2);border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:clamp(28px,7.5vw,44px);color:' + INK + ';border:3.5px solid ' + INK + ';box-shadow:5px 5px 0 ' + INK + '}',
    '.duo-av.a{left:calc(clamp(70px,18vw,96px)/-2);background:#FFE45C}.duo-av.b{right:calc(clamp(70px,18vw,96px)/-2);background:#F86227}',
    '.on .duo-av{animation:duo-spin 5s linear .7s infinite reverse}',
    '.duo-mid{position:absolute;left:50%;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:#fff;border:3px solid ' + INK + ';display:grid;place-items:center;font-weight:900;font-size:16px;color:#F86227}',
    /* 방장: 만화 햇살 + 떨어지는 왕관 */
    '.aw-host{--bg:#FFE45C;--fg:' + INK + ';--hl:#fff}',
    '.host-rays{position:absolute;left:50%;top:50%;width:600px;height:600px;margin:-300px 0 0 -300px;border-radius:50%;background:repeating-conic-gradient(#FFD83A 0 10deg,transparent 10deg 20deg)}',
    '.on .host-rays{animation:duo-spin 24s linear infinite}',
    '.host-crown{position:absolute;left:50%;top:4%;width:clamp(100px,26vw,150px);margin-left:calc(clamp(100px,26vw,150px)/-2)}',
    '.on .host-crown{animation:host-drop 1s cubic-bezier(.3,1.4,.5,1) .2s both}',
    '@keyframes host-drop{from{transform:translateY(-70vh) rotate(-25deg)}70%{transform:translateY(6px) rotate(4deg)}to{transform:none}}',
    '.host-seat{position:absolute;left:50%;bottom:10%;transform:translateX(-50%);padding:10px 24px;border-radius:999px;background:' + INK + ';color:#fff;font-weight:900;font-size:clamp(20px,5.4vw,30px);white-space:nowrap;box-shadow:5px 5px 0 #F86227}',
    '.host-op{position:absolute;right:2%;top:14%;display:flex;flex-direction:column;align-items:flex-end;gap:6px}',
    '.host-op p{margin:0;padding:6px 12px;border-radius:14px 14px 4px 14px;background:#fff;border:2.5px solid ' + INK + ';color:' + INK + ';font-size:13px;font-weight:800;opacity:0;white-space:nowrap}',
    '.on .host-op p{animation:aw-pop .4s cubic-bezier(.3,1.4,.5,1) both}',
    /* 생사확인: 소나. 다른 사람은 점으로 잡히는데 이 사람만 신호가 없음 */
    '.aw-ghost{--bg:#0E2A2F;--fg:#fff;--hl:#7CE0A8}',
    '.son{position:absolute;left:50%;top:50%;width:min(260px,62vw,30vh);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:#1E9E5A;border:4px solid ' + INK + ';box-shadow:6px 6px 0 #000;overflow:hidden}',
    '.son i.r{position:absolute;left:50%;top:50%;border:2.5px solid #0E5F37;border-radius:50%;transform:translate(-50%,-50%)}',
    '.son i.x{position:absolute;background:#0E5F37}.son i.x.h{left:0;right:0;top:50%;height:2.5px;margin-top:-1px}.son i.x.v{top:0;bottom:0;left:50%;width:2.5px;margin-left:-1px}',
    '.son-sweep{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,#7CE0A8 0 46deg,transparent 46deg)}',
    '.on .son-sweep{animation:duo-spin 3s linear infinite}',
    '.son-dot{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#fff;border:2.5px solid ' + INK + ';opacity:0}',
    '.on .son-dot{animation:son-ping 3s steps(1) infinite}',
    '@keyframes son-ping{0%{opacity:1;transform:scale(1.4)}8%{transform:scale(1)}70%{opacity:1}71%,100%{opacity:.25}}',
    '.son-miss{position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:' + INK + ';border:3px dashed #FFE45C;color:#FFE45C;z-index:1;display:grid;place-items:center;font-weight:900;font-size:18px}',
    '.on .son-miss{animation:son-blink 1s steps(2) infinite}@keyframes son-blink{50%{opacity:.5}}',
    '.son-tag{position:absolute;left:50%;bottom:-2%;transform:translateX(-50%) rotate(-2deg);background:#FFE45C;color:' + INK + ';border:3px solid ' + INK + ';border-radius:10px;padding:5px 12px;font-weight:900;font-size:clamp(14px,3.6vw,17px);white-space:nowrap;box-shadow:4px 4px 0 #000;opacity:0}',
    '.on .son-tag{animation:aw-pop .5s cubic-bezier(.3,1.4,.5,1) 1.2s both}',
    '@media(max-height:640px){.aw-g{height:160px}.aw-t{font-size:clamp(36px,10vw,80px)}}',
    '@media(prefers-reduced-motion:reduce){.aw-ov *{animation:none!important;transition:none!important}.host-op p,.son-tag,.son-dot{opacity:1!important}}',
    /* 페이지 안: 다시 보기 */
    '.aw-replay{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}',
    '.aw-chip{border:2px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:800;font-size:14px;min-height:40px}',
    '.aw-chip small{font-weight:500;opacity:.7;margin-left:6px}'
  ].join('\n');

  function panels(A, T, P) {
    var out = [], n = 0, total = ['duo', 'host', 'ghost'].filter(function (k) { return A[k]; }).length;
    var head = function (t) { n++; return '<p class="aw-k">2026 이 방 시상식 · ' + n + ' / ' + total + '</p><h2 class="aw-t">' + t + '</h2>'; };
    if (A.duo) {
      var d = A.duo, a = P[d.a], b = P[d.b];
      out.push({ k: 'duo', title: '올해의 듀오', who: a + ' × ' + b, html: head('올해의 듀오') +
        '<div class="aw-g"><div class="duo-orbit"><div class="duo-spin"><div class="duo-line"></div><span class="duo-mid">♥</span>' +
        '<span class="duo-av a">' + esc(initial(a)) + '</span><span class="duo-av b">' + esc(initial(b)) + '</span></div></div></div>' +
        '<p class="aw-n">' + esc(a) + ' × ' + esc(b) + '</p>' +
        '<p class="aw-s">서로 주고받은 답장 ' + cnt(d.n) + '번' + (d.lift >= 1.5 ? '<br>다른 사람과 이어질 때보다 ' + d.lift + '배 잘 이어졌어요' : '') + '</p>' +
        '<ul class="aw-st">' + (d.days ? '<li>둘만 떠든 날 ' + d.days + '일</li>' : '') + (T.duo && T.duo.rally ? '<li>최장 핑퐁 ' + T.duo.rally + '번</li>' : '') + '</ul>' });
    }
    if (A.host) {
      var h = A.host, nm = P[h.i], q = T.host;
      out.push({ k: 'host', title: '이방의 방장', who: nm, html: head('이방의 방장') +
        '<div class="aw-g"><div class="host-rays"></div>' +
        '<svg class="host-crown" viewBox="0 0 120 84" aria-hidden="true"><path d="M8 72 L14 24 L38 48 L60 10 L82 48 L106 24 L112 72 Z" fill="#F86227" stroke="#1A1A1A" stroke-width="5" stroke-linejoin="round"/><rect x="8" y="66" width="104" height="12" rx="3" fill="#fff" stroke="#1A1A1A" stroke-width="5"/><circle cx="14" cy="22" r="7" fill="#fff" stroke="#1A1A1A" stroke-width="4"/><circle cx="60" cy="10" r="7" fill="#004BFA" stroke="#1A1A1A" stroke-width="4"/><circle cx="106" cy="22" r="7" fill="#fff" stroke="#1A1A1A" stroke-width="4"/></svg>' +
        (q ? '<div class="host-op">' + [0, 1, 2].map(function (i) { return '<p style="animation-delay:' + (1.2 + i * .3) + 's">' + esc(q.q) + '</p>'; }).join('') + '</div>' : '') +
        '<div class="host-seat">' + esc(nm) + '</div></div>' +
        '<p class="aw-s">조용한 방에 먼저 말을 건 ' + cnt(h.starts) + '번<br>그중 ' + Math.round(100 * h.ok / Math.max(1, h.starts)) + '%는 30분 안에 답이 왔어요</p>' +
        '<ul class="aw-st">' + (q ? '<li>‘' + esc(q.q) + '’로 연 대화 ' + q.k + '번</li>' : '') + (h.called >= 5 ? '<li>이름 불린 횟수 ' + num(h.called) + '번</li>' : '') + '</ul>' });
    }
    if (A.ghost) {
      var g = A.ghost, gn = P[g.i];
      /* 다른 사람(최대 7명)은 점: 소나 바늘이 지나갈 때 깜빡. 이 사람 자리는 노란 점선 물음표 */
      var others = P.map(function (_, k) { return k; }).filter(function (k) { return k !== g.i; }).slice(0, 7), dots = '', seed = 7;
      others.forEach(function (k, j) { var ang = (j * 360 / Math.max(1, others.length) + 25 + (seed = (seed * 37 + k * 11) % 50)) % 360, r = 18 + (j * 13 + k * 7) % 22, x = 50 + r * Math.sin(ang * Math.PI / 180), y = 50 - r * Math.cos(ang * Math.PI / 180);
        dots += '<span class="son-dot" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;animation-delay:' + (ang / 360 * 3 - 3).toFixed(2) + 's"></span>'; });
      out.push({ k: 'ghost', title: '생사확인필요', who: gn, html: head('생사확인필요') +
        '<div class="aw-g"><div class="son"><i class="r" style="width:33%;height:33%"></i><i class="r" style="width:66%;height:66%"></i><i class="x h"></i><i class="x v"></i><div class="son-sweep"></div>' + dots +
        '<span class="son-miss" style="left:76%;top:72%">?</span></div><span class="son-tag">' + esc(gn) + ' · 신호 없음</span></div>' +
        (g.mode === 'quiet'
          ? '<p class="aw-s">' + cnt(g.days) + '일째 소식 없음<br>그사이 메시지 ' + num(g.after) + '개가 쌓였어요</p><ul class="aw-st">' + (T.ghost && T.ghost.q ? '<li>마지막 말 ‘' + esc(T.ghost.q) + '’</li>' : '') + (g.called >= 2 ? '<li>그사이 이름 불린 횟수 ' + g.called + '번</li>' : '') + '</ul>'
          : '<p class="aw-s">올해 이 방에 나타난 날 ' + cnt(g.present) + '일<br>나머지 ' + num(g.roomDays - g.present) + '일은 생사 불명</p><ul class="aw-st"><li>메시지 ' + num(g.msgs) + '개</li></ul>') });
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
    ov.innerHTML = list.map(function (p) { return '<section class="aw-p aw-' + p.k + '" data-k="' + p.k + '">' + p.html + '</section>'; }).join('') +
      '<button type="button" class="aw-skip" id="awSkip">건너뛰기</button>' +
      '<div class="aw-bar"><div class="aw-dots">' + list.map(function () { return '<i></i>'; }).join('') + '</div><button type="button" class="aw-next" id="awNext">다음</button></div>';
    var ps = ov.querySelectorAll('.aw-p'), dots = ov.querySelectorAll('.aw-dots i'), cur = -1, done = null;
    function go(i) {
      if (i >= ps.length) { close(); return; }
      if (cur >= 0) { ps[cur].classList.remove('on'); ps[cur].classList.add('off'); }
      cur = i; ps[i].classList.remove('off');
      void ps[i].offsetWidth; ps[i].classList.add('on');
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      ov.querySelector('#awNext').textContent = i === ps.length - 1 ? (o.lastLabel || '인증서 보러 가기') : '다음';
      countUp(ps[i]);
    }
    function close() { ov.hidden = true; document.documentElement.style.overflow = ''; var f = done; done = null; if (f) f(); }
    ov.querySelector('#awNext').addEventListener('click', function (e) { e.stopPropagation(); go(cur + 1); });
    ov.querySelector('#awSkip').addEventListener('click', function (e) { e.stopPropagation(); close(); });
    ov.addEventListener('click', function (e) { if (!e.target.closest('button')) go(cur + 1); });
    ov.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(cur + 1); } else if (e.key === 'Escape') close(); });
    return {
      count: list.length, list: list,
      open: function (onDone, at) {
        if (!list.length) { if (onDone) onDone(); return; }
        done = onDone || null; ov.hidden = false; document.documentElement.style.overflow = 'hidden';
        ps.forEach(function (p) { p.classList.remove('on', 'off'); }); cur = -1; go(at || 0);
        ov.querySelector('#awNext').focus();
      }
    };
  };
})();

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

  var CSS = [
    '.aw-ov{position:fixed;inset:0;z-index:95;background:#0B0B0B;color:#fff;overflow:hidden;font-family:"Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:break-word;-webkit-tap-highlight-color:transparent}',
    '.aw-ov[hidden]{display:none}',
    '.aw-p{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:72px 22px 108px;text-align:center;opacity:0;visibility:hidden;transform:translateY(24px);transition:opacity .45s,transform .45s,visibility 0s .45s}',
    '.aw-p.on{opacity:1;visibility:visible;transform:none;transition:opacity .45s,transform .45s}',
    '.aw-p.off{transform:translateY(-24px)}',
    '.aw-k{margin:0;font-size:13px;font-weight:800;letter-spacing:.08em;color:rgba(255,255,255,.55)}',
    '.aw-t{margin:0;font-weight:900;font-size:clamp(44px,12vw,112px);line-height:1.02;letter-spacing:-.05em}',
    '.aw-n{margin:0;font-weight:900;font-size:clamp(26px,7vw,56px);letter-spacing:-.04em;line-height:1.1}',
    '.aw-s{margin:0;max-width:560px;font-size:clamp(16px,4.2vw,22px);font-weight:700;line-height:1.45;color:rgba(255,255,255,.86)}',
    '.aw-s b,.aw-c{color:var(--ac);font-weight:900}',
    '.aw-st{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:2px 0 0;padding:0;list-style:none}',
    '.aw-st li{border:1.5px solid rgba(255,255,255,.22);border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;color:rgba(255,255,255,.8)}',
    '.aw-g{position:relative;width:min(560px,100%);height:clamp(170px,30vh,260px);margin:4px 0}',
    '.aw-bar{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px calc(18px + env(safe-area-inset-bottom))}',
    '.aw-dots{display:flex;gap:6px}.aw-dots i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.25)}.aw-dots i.on{background:#fff}',
    '.aw-next{min-height:52px;padding:0 22px;border:2.5px solid #fff;background:#fff;color:#111;font-weight:900;font-size:17px;border-radius:999px}',
    '.aw-skip{position:absolute;top:calc(14px + env(safe-area-inset-top));right:16px;background:none;border:0;color:rgba(255,255,255,.6);font-size:14px;font-weight:700;min-height:40px;text-decoration:underline}',
    '.aw-in{animation:aw-in .6s cubic-bezier(.2,.9,.3,1.2) both}',
    '@keyframes aw-in{from{opacity:0;transform:scale(.85)}to{opacity:1;transform:none}}',
    /* 듀오: 양쪽에서 들어오는 두 사람, 가운데 핑퐁 말풍선, 오가는 공 */
    '.aw-duo{--ac:#FFB27A;background:radial-gradient(120% 70% at 0% 50%,rgba(143,162,255,.28),transparent 60%),radial-gradient(120% 70% at 100% 50%,rgba(255,138,92,.28),transparent 60%)}',
    '.duo-av{position:absolute;top:50%;width:clamp(70px,18vw,104px);height:clamp(70px,18vw,104px);margin-top:calc(clamp(70px,18vw,104px)/-2);border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:clamp(28px,7vw,42px);color:#111}',
    '.duo-av.a{left:0;background:#8FA2FF}.duo-av.b{right:0;background:#FF8A5C}',
    '.on .duo-av.a{animation:duo-l .8s cubic-bezier(.2,.9,.3,1.15) both}.on .duo-av.b{animation:duo-r .8s cubic-bezier(.2,.9,.3,1.15) both}',
    '@keyframes duo-l{from{transform:translateX(-60vw)}to{transform:none}}@keyframes duo-r{from{transform:translateX(60vw)}to{transform:none}}',
    '.duo-rally{position:absolute;left:clamp(80px,21vw,118px);right:clamp(80px,21vw,118px);top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:7px}',
    '.duo-b{max-width:88%;margin:0;padding:7px 12px;border-radius:16px;font-size:clamp(13px,3.4vw,16px);font-weight:700;line-height:1.3;color:#111;opacity:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.duo-b.l{align-self:flex-start;background:#C9D2FF;border-bottom-left-radius:4px}.duo-b.r{align-self:flex-end;background:#FFC8B0;border-bottom-right-radius:4px}',
    '.on .duo-b{animation:aw-in .45s cubic-bezier(.2,.9,.3,1.3) both}',
    '.duo-ball{position:absolute;left:clamp(70px,18vw,104px);right:clamp(70px,18vw,104px);top:8%;height:0}',
    '.duo-ball i{position:absolute;left:0;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 14px #fff}',
    '.on .duo-ball i{animation:duo-x 1.1s ease-in-out .9s infinite alternate}',
    '.duo-ball i::after{content:"";}',
    '@keyframes duo-x{0%{left:0;transform:translateY(40px)}50%{transform:translateY(-6px)}100%{left:calc(100% - 14px);transform:translateY(40px)}}',
    /* 방장: 빛줄기 + 떨어지는 왕관 + 첫마디 말풍선 더미 */
    '.aw-host{--ac:#FFD84D;background:radial-gradient(80% 60% at 50% 45%,rgba(255,216,77,.22),transparent 70%)}',
    '.host-rays{position:absolute;left:50%;top:50%;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;background:repeating-conic-gradient(rgba(255,216,77,.16) 0 8deg,transparent 8deg 22deg);-webkit-mask:radial-gradient(circle,#000 20%,transparent 68%);mask:radial-gradient(circle,#000 20%,transparent 68%)}',
    '.on .host-rays{animation:host-spin 18s linear infinite}@keyframes host-spin{to{transform:rotate(360deg)}}',
    '.host-crown{position:absolute;left:50%;top:6%;width:clamp(96px,24vw,140px);margin-left:calc(clamp(96px,24vw,140px)/-2)}',
    '.on .host-crown{animation:host-drop 1s cubic-bezier(.3,1.4,.5,1) .2s both}',
    '@keyframes host-drop{from{transform:translateY(-70vh) rotate(-25deg)}70%{transform:translateY(6px) rotate(4deg)}to{transform:none}}',
    '.host-seat{position:absolute;left:50%;bottom:10%;transform:translateX(-50%);padding:10px 22px;border-radius:999px;background:#FFD84D;color:#111;font-weight:900;font-size:clamp(20px,5.4vw,30px);white-space:nowrap}',
    '.host-op{position:absolute;right:2%;top:16%;display:flex;flex-direction:column;align-items:flex-end;gap:5px}',
    '.host-op p{margin:0;padding:6px 11px;border-radius:14px 14px 4px 14px;background:#FFF1B8;color:#111;font-size:13px;font-weight:800;opacity:0;white-space:nowrap}',
    '.on .host-op p{animation:aw-in .4s cubic-bezier(.2,.9,.3,1.3) both}',
    /* 생사확인: 심전도가 그려지다 평평해지고, 실종 전단이 붙음 */
    '.aw-ghost{--ac:#7CFFB2;background:radial-gradient(90% 60% at 50% 40%,rgba(124,255,178,.12),transparent 70%)}',
    '.gh-ecg{position:absolute;left:0;right:0;top:4%;width:100%;height:42%}',
    '.gh-ecg path{fill:none;stroke:#7CFFB2;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:900;stroke-dashoffset:900;filter:drop-shadow(0 0 6px #7CFFB2)}',
    '.on .gh-ecg path{animation:gh-draw 2.4s linear .2s forwards}@keyframes gh-draw{to{stroke-dashoffset:0}}',
    '.gh-flat{position:absolute;right:2%;top:2%;font-size:12px;font-weight:900;letter-spacing:.1em;color:#FF6B6B;opacity:0}',
    '.on .gh-flat{animation:gh-blink 1s steps(2) 2.4s 4 both}@keyframes gh-blink{0%{opacity:1}100%{opacity:0}}',
    '.gh-post{position:absolute;left:50%;bottom:0;width:min(250px,72%);transform:translateX(-50%) rotate(-3deg);background:#F4EFE3;color:#111;padding:12px 14px 14px;border-radius:4px;box-shadow:0 10px 30px rgba(0,0,0,.5);opacity:0}',
    '.on .gh-post{animation:gh-pin .7s cubic-bezier(.3,1.4,.5,1) 1.6s both}',
    '@keyframes gh-pin{from{opacity:0;transform:translateX(-50%) translateY(40px) rotate(8deg)}to{opacity:1;transform:translateX(-50%) rotate(-3deg)}}',
    '.gh-post b{display:block;font-size:20px;font-weight:900;letter-spacing:.2em;color:#C92A2A}',
    '.gh-post span{display:block;margin-top:4px;font-size:22px;font-weight:900}',
    '.gh-post small{display:block;margin-top:6px;font-size:12.5px;font-weight:700;color:#555;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '@media(max-height:640px){.aw-g{height:150px}.aw-t{font-size:clamp(36px,10vw,80px)}}',
    '@media(prefers-reduced-motion:reduce){.aw-ov *{animation:none!important;transition:none!important}.duo-b,.host-op p,.gh-post,.gh-flat{opacity:1!important}.gh-ecg path{stroke-dashoffset:0!important}}',
    /* 페이지 안: 다시 보기 */
    '.aw-replay{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}',
    '.aw-chip{border:2px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:800;font-size:14px;min-height:40px}',
    '.aw-chip small{font-weight:500;opacity:.7;margin-left:6px}'
  ].join('\n');

  function panels(A, T, P) {
    var out = [], n = 0, total = ['duo', 'host', 'ghost'].filter(function (k) { return A[k]; }).length;
    var head = function (t) { n++; return '<p class="aw-k">2026 이 방 시상식 · ' + String(n).padStart(2, '0') + ' / ' + String(total).padStart(2, '0') + '</p><h2 class="aw-t">' + t + '</h2>'; };
    if (A.duo) {
      var d = A.duo, a = P[d.a], b = P[d.b], L = (T.duo && T.duo.lines) || [];
      out.push({ k: 'duo', title: '올해의 듀오', who: a + ' × ' + b, html: head('올해의 듀오') +
        '<div class="aw-g"><div class="duo-ball"><i></i></div><span class="duo-av a">' + esc(initial(a)) + '</span><span class="duo-av b">' + esc(initial(b)) + '</span>' +
        '<div class="duo-rally">' + L.slice(0, 4).map(function (l, i) { return '<p class="duo-b ' + (l.who === d.a ? 'l' : 'r') + '" style="animation-delay:' + (.9 + i * .45) + 's">' + esc(l.text) + '</p>'; }).join('') + '</div></div>' +
        '<p class="aw-n">' + esc(a) + ' × ' + esc(b) + '</p>' +
        '<p class="aw-s">서로 주고받은 답장 ' + cnt(d.n) + '번' + (d.lift >= 1.5 ? '<br>다른 사람과 이어질 때보다 ' + d.lift + '배 잘 이어졌어요' : '') + '</p>' +
        '<ul class="aw-st">' + (d.days ? '<li>둘만 떠든 날 ' + d.days + '일</li>' : '') + (T.duo && T.duo.rally ? '<li>최장 핑퐁 ' + T.duo.rally + '번</li>' : '') + '</ul>' });
    }
    if (A.host) {
      var h = A.host, nm = P[h.i], q = T.host;
      out.push({ k: 'host', title: '이방의 방장', who: nm, html: head('이방의 방장') +
        '<div class="aw-g"><div class="host-rays"></div>' +
        '<svg class="host-crown" viewBox="0 0 120 80" aria-hidden="true"><path d="M8 70 L14 22 L38 46 L60 8 L82 46 L106 22 L112 70 Z" fill="#FFD84D" stroke="#111" stroke-width="4" stroke-linejoin="round"/><circle cx="14" cy="20" r="6" fill="#FF8A5C" stroke="#111" stroke-width="3"/><circle cx="60" cy="8" r="6" fill="#8FA2FF" stroke="#111" stroke-width="3"/><circle cx="106" cy="20" r="6" fill="#7CFFB2" stroke="#111" stroke-width="3"/></svg>' +
        (q ? '<div class="host-op">' + [0, 1, 2].map(function (i) { return '<p style="animation-delay:' + (1.2 + i * .3) + 's">' + esc(q.q) + '</p>'; }).join('') + '</div>' : '') +
        '<div class="host-seat">' + esc(nm) + '</div></div>' +
        '<p class="aw-s">조용한 방에 먼저 말을 건 ' + cnt(h.starts) + '번<br>그중 ' + Math.round(100 * h.ok / Math.max(1, h.starts)) + '%는 30분 안에 답이 왔어요</p>' +
        '<ul class="aw-st">' + (q ? '<li>‘' + esc(q.q) + '’로 연 대화 ' + q.k + '번</li>' : '') + (h.called >= 5 ? '<li>이름 불린 횟수 ' + num(h.called) + '번</li>' : '') + '</ul>' });
    }
    if (A.ghost) {
      var g = A.ghost, gn = P[g.i], last = T.ghost && T.ghost.q;
      out.push({ k: 'ghost', title: '생사확인필요', who: gn, html: head('생사확인필요') +
        '<div class="aw-g"><svg class="gh-ecg" viewBox="0 0 320 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50 H40 L48 50 L56 22 L64 76 L72 50 H104 L112 50 L120 30 L128 66 L136 50 H168 L174 50 L180 40 L186 58 L192 50 H320"/></svg><span class="gh-flat">SIGNAL LOST</span>' +
        '<div class="gh-post"><b>찾습니다</b><span>' + esc(gn) + '</span><small>' + (last ? '마지막 말 ‘' + esc(last) + '’' : '마지막 목격: ' + g.days + '일 전') + '</small></div></div>' +
        (g.mode === 'quiet'
          ? '<p class="aw-s">' + cnt(g.days) + '일째 소식 없음<br>그사이 메시지 ' + num(g.after) + '개가 쌓였어요</p><ul class="aw-st">' + (g.called >= 2 ? '<li>그사이 이름 불린 횟수 ' + g.called + '번</li>' : '') + '<li>올해 출석 ' + g.present + '일</li></ul>'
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

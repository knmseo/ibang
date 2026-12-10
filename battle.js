/* 이방뭐야 1:1 대결 화면 (디자인 담당)
   IB.battle(el, battle, names, extra)
   - battle: Engine verdict 결과 { rounds, sa, sb, ra, rb, combo, winner }
   - names: [A, B], extra: { msgs: [A 메시지 수, B 메시지 수] }
   화면: VS → 라운드 8개 (숫자 경쟁 · 줄다리기 · 도장) → 최종 판정 */
(function () {
  var IB = window.IB = window.IB || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var SUB = {
    chars: '누가 더 많이 썼을까? 원고지로 쌓아 봤어요', start: '대화를 먼저 연 횟수', reply: '답장까지 걸린 시간 중앙값 · 짧을수록 승',
    kk: 'ㅋ를 한 줄로 이으면 얼마나 길까', dawn: '새벽 0시~5시에 보낸 메시지', long: '장문 비율이 높은 쪽이 끌어당겨요',
    maxLen: '한 번에 보낸 가장 긴 말풍선', silence: '사흘 넘는 침묵을 먼저 깬 횟수'
  };
  var josa = function (n, a, b) { var c = String(n).charCodeAt(String(n).length - 1) - 0xAC00; return n + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  var txt = function (r, side) { var k = side ? 'showB' : 'showA', v = side ? r.b : r.a; return r[k] != null ? String(r[k]) : r.show ? String(r.show(v)) : String(v); };

  var pctTxt = function (v) { return (Math.round(v * 10) / 10) + '%'; };
  function cmpRow(label, ta, tb, a, b) {
    var sum = (+a || 0) + (+b || 0), fa = sum ? (+a || 0) / sum * 100 : 50;
    return '<div class="bt-cmprow"><em class="a" data-n="' + esc(ta || '–') + '"></em><div><small>' + esc(label) + '</small><div class="bt-split"><i class="a" style="--w:' + fa.toFixed(1) + '%"></i><i class="b"></i></div></div><em class="b" data-n="' + esc(tb || '–') + '"></em></div>';
  }
  // "670장", "210.7m", "4.6%" 같은 문자열의 숫자만 0부터 올라가게
  function countUp(el, final, ms, delay) {
    var m = /^(.*?)(-?[\d,]*\.?\d+)(.*)$/.exec(final);
    if (!m || reduce) { el.textContent = final; return; }
    var num = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, comma = m[2].indexOf(',') >= 0 || num >= 10000;
    var fmt = function (v) { var s = v.toFixed(dec); if (comma) { var p = s.split('.'); p[0] = Number(p[0]).toLocaleString('ko-KR'); s = p.join('.'); } return m[1] + s + m[3]; };
    el.textContent = fmt(0);
    var t0 = null;
    setTimeout(function () {
      requestAnimationFrame(function f(t) {
        if (!el.isConnected) return; if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(num * e); if (p < 1) requestAnimationFrame(f); else el.textContent = final;
      });
    }, delay || 0);
  }

  IB.battle = function (root, b, names, extra) {
    extra = extra || {};
    var A = names[0], B = names[1], rounds = b.rounds, n = rounds.length, i = -1, timer = 0;
    root.innerHTML = '<div class="bt"><div class="bt-stage" tabindex="0" aria-roledescription="1:1 대결" aria-live="polite"></div>' +
      '<div class="bt-nav"><button type="button" class="bt-prev" aria-label="이전">←</button><button type="button" class="bt-next">경기 시작 →</button><button type="button" class="bt-skip">결과 바로 보기</button></div></div>';
    var stage = root.querySelector('.bt-stage'), next = root.querySelector('.bt-next'), prev = root.querySelector('.bt-prev'), skip = root.querySelector('.bt-skip');
    var score = function (upto) { var a = 0, c = 0; for (var j = 0; j <= upto; j++) { if (rounds[j].res === 'A') a++; else if (rounds[j].res === 'B') c++; } return [a, c]; };
    var segs = function (cur) { return '<div class="bt-segs">' + rounds.map(function (r, j) { return '<span class="' + (j < cur ? (r.res === 'A' ? 'a' : r.res === 'B' ? 'b' : 't') : j === cur ? 'now' : '') + '"></span>'; }).join('') + '</div>'; };

    function vs() {
      stage.innerHTML = '<div class="bt-top"><span>1:1 대결</span><span>8라운드 · 이긴 쪽 1점</span></div>' +
        '<div class="bt-vs"><div class="bt-half a"></div><div class="bt-half b"></div>' +
        '<div class="bt-p a"><small>PLAYER 1</small><b>' + esc(A) + '</b>' + (extra.msgs ? '<span>말풍선 ' + Number(extra.msgs[0]).toLocaleString('ko-KR') + '개</span>' : '') + '</div>' +
        '<div class="bt-p b"><small>PLAYER 2</small><b>' + esc(B) + '</b>' + (extra.msgs ? '<span>말풍선 ' + Number(extra.msgs[1]).toLocaleString('ko-KR') + '개</span>' : '') + '</div>' +
        '<div class="bt-vsb">VS</div></div>' +
        '<p class="bt-hint">라운드마다 숫자가 올라가고, 이긴 쪽에 도장이 찍혀요.</p>';
    }

    function round(j) {
      var r = rounds[j], sc = score(j - 1), aw = r.res === 'A', bw = r.res === 'B', ta = txt(r, 0), tb = txt(r, 1);
      var head = '<div class="bt-top"><span>ROUND ' + (j + 1) + ' / ' + n + '</span><span class="bt-score"><i class="a">' + sc[0] + '</i> : <i class="b">' + sc[1] + '</i></span></div>' + segs(j) +
        '<div class="bt-title"><h3>' + esc(r.name) + '</h3><p>' + esc(SUB[r.k] || r.anim || '') + '</p></div>';
      var body;
      if (r.res === 'skip') {
        body = '<div class="bt-skipped">데이터가 부족해서<br>이번 라운드는 건너뛰어요</div>';
      } else if (r.k === 'long') {
        var off = (r.rel ? Math.max(20, Math.min(62, r.rel * 120)) : 0) * (aw ? -1 : bw ? 1 : 0);
        body = '<div class="bt-tug" style="--off:' + off.toFixed(0) + 'px"><div class="bt-rope"></div><div class="bt-mid"></div>' +
          '<div class="bt-knot"><i></i><b class="a">' + esc(A) + '</b><b class="b">' + esc(B) + '</b></div></div>' +
          '<div class="bt-cmp">' + cmpRow('장문 비율 · 60자 이상', ta, tb, r.a, r.b) +
          // TODO(func): 단답 비율(5자 이하)도 라운드 데이터에 shortA/shortB(숫자, %)로 넣어 주면 아래 줄이 나타남
          (r.shortA != null && r.shortB != null ? cmpRow('단답 비율 · 5자 이하', pctTxt(r.shortA), pctTxt(r.shortB), r.shortA, r.shortB) : '') + '</div>';
      } else {
        var mx = Math.max(r.a, r.b) || 1, ha = Math.max(4, r.a / mx * 100), hb = Math.max(4, r.b / mx * 100);
        body = '<div class="bt-race">' +
          '<div class="bt-col a' + (bw ? ' lose' : '') + '"><em data-n="' + esc(ta) + '"></em><div class="bt-well"><div class="bt-bar" style="--h:' + ha.toFixed(1) + '%"></div></div><b>' + esc(A) + '</b></div>' +
          '<div class="bt-col b' + (aw ? ' lose' : '') + '"><em data-n="' + esc(tb) + '"></em><div class="bt-well"><div class="bt-bar" style="--h:' + hb.toFixed(1) + '%"></div></div><b>' + esc(B) + '</b></div></div>';
      }
      var stamp = r.res === 'skip' ? '' : '<div class="bt-stamp ' + (aw ? 'a' : bw ? 'b' : 't') + '">' + (r.res === 'tie' ? '무승부' : 'WIN') + '</div>';
      var line = r.res === 'skip' ? '' : r.res === 'tie' ? '막상막하! 둘 다 점수 없음' : (aw ? josa(A, '이', '가') : josa(B, '이', '가')) + ' 가져갔어요';
      stage.innerHTML = head + '<div class="bt-arena">' + body + stamp + '</div><p class="bt-line">' + esc(line) + '</p>';
      stage.querySelectorAll('[data-n]').forEach(function (el) { countUp(el, el.dataset.n, 1300, 250); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { stage.classList.add('go'); }); });
    }

    function final() {
      var w = b.winner == null ? '환상의 균형' : (b.winner === 0 ? A : B) + ' 승';
      stage.innerHTML = '<div class="bt-top"><span>최종 판정</span></div>' +
        '<div class="bt-final"><div class="bt-big"><i class="a" data-n="' + b.sa + '"></i><span> : </span><i class="b" data-n="' + b.sb + '"></i></div><div class="bt-who">' + esc(w) + '</div></div>' +
        '<div class="bt-chips">' + rounds.map(function (r) { var c = r.res === 'A' ? 'a' : r.res === 'B' ? 'b' : 't', ch = r.res === 'A' ? A[0] : r.res === 'B' ? B[0] : r.res === 'tie' ? '=' : '–'; return '<div><span class="' + c + '">' + esc(ch) + '</span><small>' + esc(r.name) + '</small></div>'; }).join('') + '</div>' +
        '<div class="bt-combo"><small>둘의 조합 유형</small><b>' + esc(b.combo) + '</b><div class="bt-roles"><div class="a"><small>' + esc(A) + '</small>' + esc(b.ra) + '</div><span>×</span><div class="b"><small>' + esc(B) + '</small>' + esc(b.rb) + '</div></div></div>';
      stage.querySelectorAll('[data-n]').forEach(function (el, k) { countUp(el, el.dataset.n, 700, 200 + k * 150); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { stage.classList.add('go'); }); });
    }

    function show(k) {
      clearTimeout(timer); i = Math.max(-1, Math.min(n, k)); stage.classList.remove('go');
      if (i < 0) vs(); else if (i < n) round(i); else final();
      prev.disabled = i < 0; skip.hidden = i >= n;
      next.textContent = i < 0 ? '경기 시작 →' : i < n - 1 ? '다음 라운드 →' : i === n - 1 ? '최종 판정 →' : '처음부터 다시 보기';
      if (i < 0) requestAnimationFrame(function () { requestAnimationFrame(function () { stage.classList.add('go'); }); });
    }
    next.addEventListener('click', function () { show(i >= n ? -1 : i + 1); });
    prev.addEventListener('click', function () { show(i - 1); });
    skip.addEventListener('click', function () { show(n); });
    stage.addEventListener('click', function () { if (i < n) show(i + 1); });
    stage.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); });
    show(-1);
  };
})();

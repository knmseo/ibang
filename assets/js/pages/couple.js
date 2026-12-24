/* 커플 모드 (/couple, Hans 12-24): 분홍 화면. 한 화면에 하나씩 — 스크롤 없이 톡 · 쓸기 · 저절로 넘김.
   흐름: 첫 화면 → (대화 올리기 · 사귄 날) → 표지 → 주고받은 말 → 칭호 둘 → 누가 더(맞대결) → 부르는 말 → 기록 → 끝(공유).
   계산은 couple-stats.js(기기 안). 공유 링크는 주소 # 뒤에 숫자와 이름만 담음(대화 인용 없음, 서버 저장 없음). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, e = function (s) { return IB.esc(s); }, num = function (n) { return Number(n).toLocaleString('ko-KR'); };
  var qs = new URLSearchParams(location.search), room = qs.get('room'), hash = location.hash.match(/^#s=([A-Za-z0-9_-]+)$/);
  var home = $('cpHome'), load = $('cpLoad'), story = $('cpStory'), SINCE = 'ibang-couple-since';
  var toast = function (msg) { var t = $('cpToast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2600); };
  var heart = '<svg class="hrt" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="currentColor"/></svg>';
  [].forEach.call(document.querySelectorAll('[data-mark]'), function (n) { n.innerHTML = IB.mark(+n.dataset.mark || 28); });

  /* ── 공유 링크: 결과를 주소에 담음 ── */
  var pack = function (R) { var s = unescape(encodeURIComponent(JSON.stringify(R))); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var unpack = function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(escape(atob(s)))); };

  /* ── 장면 만들기 ── */
  function build(R, mode) {
    var A = R.names[0], B = R.names[1], S = [];
    var sl = function (theme, k, big, sub, viz, quip, cls) {
      S.push('<section class="sl t-' + theme + (cls ? ' ' + cls : '') + '"><p class="sl-k">' + k + '</p><div class="sl-big">' + big + '</div>' + (sub ? '<p class="sl-sub">' + sub + '</p>' : '') + (viz ? '<div class="sl-viz">' + viz + '</div>' : '') + (quip ? '<p class="sl-q">' + quip + '</p>' : '') + '</section>');
    };
    /* 표지 */
    S.push('<section class="sl t-pink sl-cover"><p class="sl-k">2026 우리 연애 결산</p><div class="cv-n"><b>' + e(A) + '</b>' + heart + '<b>' + e(B) + '</b></div><div class="sl-big">' + (R.dday ? 'D+' + num(R.dday) : '함께 떠든 ' + num(R.days) + '일') + '</div><p class="sl-q">' + e(R.line) + '</p></section>');
    /* 주고받은 말 */
    var pa = Math.round(R.per[0] / R.total * 100);
    sl('cream', '올해 주고받은 말', num(R.total) + '<small>개</small>', '하루 평균 ' + num(R.perDay) + '개 · 대화한 날 ' + num(R.days) + '일',
      '<div class="sp"><div class="sp-b"><i style="width:' + pa + '%"></i></div><div class="sp-l"><span><b>' + e(A) + '</b> ' + pa + '%</span><span>' + (100 - pa) + '% <b>' + e(B) + '</b></span></div></div>',
      Math.abs(pa - 50) <= 5 ? '주거니 받거니, 딱 반반.' : e(pa > 50 ? A : B) + ', 이야기보따리 담당.');
    /* 칭호 */
    R.titles.forEach(function (t, i) { sl(i ? 'plum' : 'rose', e(R.names[i]) + '의 칭호', '<span class="ttl">' + e(t.title) + '</span>', '', '<div class="why">' + heart + e(t.why) + '</div>', '', 'sl-title'); });
    /* 누가 더 */
    var vs = function (key, q, unit, min, line, lessWins, fmt) {
      var v = R[key]; if (!v || v[0] == null || v[1] == null) return;
      if (!lessWins && v[0] + v[1] < min) return;
      var w = v[0] === v[1] ? -1 : (lessWins ? v[0] < v[1] : v[0] > v[1]) ? 0 : 1, sum = v[0] + v[1] || 1;
      var near = !lessWins && Math.abs(v[0] - v[1]) / sum < .06;
      var col = function (i) { var sh = lessWins ? (w === i ? 1 : .62) : Math.max(.3, v[i] / Math.max(v[0], v[1])); return '<div class="vs-c' + (w === i ? ' win' : '') + '" style="--s:' + sh.toFixed(2) + '"><span class="vs-n">' + e(R.names[i]) + '</span><b>' + (fmt ? fmt(v[i]) : num(v[i]) + '<small>' + unit + '</small>') + '</b>' + (w === i ? '<span class="vs-w">' + heart + '</span>' : '') + '</div>'; };
      S.push('<section class="sl t-' + ['pink', 'cream', 'rose', 'plum'][vsN++ % 4] + ' sl-vs"><p class="sl-k">누가 더</p><div class="sl-big vs-q">' + q + '</div><div class="sl-viz vs">' + col(0) + col(1) + '</div><p class="sl-q">' + (w < 0 || near ? '막상막하, 우열을 가릴 수 없어요.' : line.replace('{w}', e(R.names[w]))) + '</p></section>');
    };
    var vsN = 0;
    vs('starts', '먼저 연락하는 사람', '번', 10, '{w}의 “뭐 해?”가 하루를 엽니다.');
    vs('love', '사랑한다고 더 말한 사람', '번', 6, '{w}, 사랑은 아끼지 않는 편.');
    vs('miss', '더 보고 싶어 한 사람', '번', 6, '{w}의 보고 싶다는 진심이에요.');
    vs('reply', '답장이 더 빠른 사람', '', 0, '{w}의 답장은 기다릴 틈이 없어요.', true, function (m) { return CoupleStats.mins(m); });
    vs('hearts', '하트를 더 보낸 사람', '개', 20, '{w}의 하트는 무한 리필.');
    vs('late', '새벽까지 안 자는 사람', '개', 20, '{w}, 잠보다 대화가 좋은 사람.');
    if (vsN < 6) vs('sorry', '먼저 미안하다고 한 사람', '번', 8, '{w}, 먼저 손 내미는 사람.');
    if (vsN < 6) vs('laugh', '더 잘 웃는 사람', '번', 30, '{w}, 이 연애의 웃음 담당.');
    /* 부르는 말 */
    if (R.pet && (R.pet[0] || R.pet[1])) {
      var pc = function (i) { var p = R.pet[i]; return '<div class="pt' + (p ? '' : ' none') + '"><span>' + e(R.names[i]) + '의 말버릇</span><b>' + (p ? '“' + e(p[0]) + '”' : '이름 그대로') + '</b>' + (p ? '<small>' + num(p[1]) + '번</small>' : '') + '</div>'; };
      sl('cream', '서로를 부르는 말', '', '', '<div class="pts">' + pc(0) + pc(1) + '</div>', '부르는 말에 마음이 묻어 있어요.', 'sl-pet');
    }
    /* 기록 */
    if (R.streak >= 3) sl('pink', '하루도 안 빠지고', num(R.streak) + '<small>일</small>', '올해 가장 길게 이어진 대화', '<div class="dots">' + Array(Math.min(R.streak, 60) + 1).join('<i></i>') + '</div>', R.streak >= 30 ? '매일이 서로의 일과였어요.' : '끊길 듯 안 끊기는 사이.');
    var bd = R.busy.date;
    sl('plum', '가장 많이 떠든 날', bd[1] + '월 ' + bd[2] + '일', '일월화수목금토'[bd[3]] + '요일 · 하루에 ' + num(R.busy.n) + '개', '', '그날, 할 말이 참 많았나 봐요.');
    var h = R.peakHour, mx = Math.max.apply(null, R.hours || [1]) || 1;
    sl('rose', '우리의 시간', (h < 5 ? '새벽 ' : h < 12 ? '오전 ' : h === 12 ? '낮 ' : h < 18 ? '오후 ' : '밤 ') + (h % 12 || 12) + '시', '이 시간에 가장 많이 떠들어요',
      '<div class="hrs">' + (R.hours || []).map(function (v, i) { return '<i' + (i === h ? ' class="on"' : '') + ' style="height:' + Math.max(4, Math.round(v / mx * 100)) + '%"></i>'; }).join('') + '</div><div class="hrs-l"><span>0시</span><span>6시</span><span>12시</span><span>18시</span><span>24시</span></div>',
      h >= 22 || h < 5 ? '하루의 끝은 늘 서로예요.' : h < 10 ? '눈 뜨자마자 생각나는 사람.' : '틈만 나면 서로를 찾아요.');
    /* 끝 */
    S.push('<section class="sl t-pink sl-end"><a class="end-logo" href="./" aria-label="이방뭐야 홈">' + IB.mark(30) + '<span>이방뭐야</span></a><div class="cv-n"><b>' + e(A) + '</b>' + heart + '<b>' + e(B) + '</b></div>' +
      (mode === 'shared' ? '<a class="cp-btn go" href="couple.html">우리도 해 보기 →</a>' : '<button type="button" class="cp-btn go" id="cpShare">결과 공유하기</button><p class="end-note">링크에는 숫자와 이름만 담겨요. 대화 내용은 들어가지 않아요.</p>') +
      (mode === 'upload' ? '<a class="cp-link" href="stats.html?room=upload">이 대화 전체 통계도 보기</a>' : '') +
      (mode === 'shared' ? '' : '<a class="cp-link" href="couple.html">' + (mode === 'sample' ? '우리 대화로 해 보기' : '다른 대화로 다시 하기') + '</a>') + '</section>');
    return S;
  }

  /* ── 이야기 넘기기 ── */
  function play(R, mode) {
    var S = build(R, mode), stage = $('cpStage'), prog = $('cpProg'), i = 0, ms = 0, last = 0, hold = false, n = S.length, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage.innerHTML = S.join(''); prog.innerHTML = Array(n + 1).join('<span><i></i></span>');
    var els = [].slice.call(stage.children), bars = [].slice.call(prog.children);
    var show = function (k) {
      i = Math.max(0, Math.min(n - 1, k)); ms = 0;
      els.forEach(function (x, j) { x.classList.toggle('on', j === i); x.inert = j !== i; });
      bars.forEach(function (b, j) { b.firstChild.style.transform = 'scaleX(' + (j < i ? 1 : 0) + ')'; });
      document.documentElement.dataset.cp = els[i].className.match(/t-(\w+)/)[1];
      $('cpPrev').disabled = i === 0; $('cpNext').disabled = i === n - 1;
    };
    var dur = function () { return i === n - 1 ? 0 : i === 0 ? 4500 : 6500; };
    (function loop(now) {
      requestAnimationFrame(loop);
      var dt = last ? Math.min(100, now - last) : 0; last = now;
      if (reduce || hold || document.hidden || story.hidden) return; var d = dur(); if (!d) return;
      ms += dt; bars[i].firstChild.style.transform = 'scaleX(' + Math.min(1, ms / d) + ')';
      if (ms >= d) show(i + 1);
    })(0);
    stage.addEventListener('click', function (ev) { if (ev.target.closest('a,button')) return; var r = stage.getBoundingClientRect(); show(i + ((ev.clientX - r.left) < r.width * .3 ? -1 : 1)); });
    var x0 = null;
    stage.addEventListener('touchstart', function (ev) { hold = true; x0 = ev.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (ev) { hold = false; if (x0 == null) return; var dx = ev.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) { ev.preventDefault(); show(i + (dx < 0 ? 1 : -1)); } });
    stage.addEventListener('touchcancel', function () { hold = false; x0 = null; }, { passive: true });
    stage.addEventListener('mousedown', function () { hold = true; }); addEventListener('mouseup', function () { hold = false; });
    $('cpPrev').onclick = function () { show(i - 1); }; $('cpNext').onclick = function () { show(i + 1); };
    addEventListener('keydown', function (ev) { if (story.hidden) return; if (ev.key === 'ArrowRight' || ev.key === ' ') { ev.preventDefault(); show(i + 1); } else if (ev.key === 'ArrowLeft') show(i - 1); });
    var sh = $('cpShare');
    if (sh) sh.onclick = function () {
      var o = JSON.parse(JSON.stringify(R)); var url = location.origin + location.pathname + '#s=' + pack(o), title = R.names[0] + ' ♥ ' + R.names[1] + ' · 우리 연애 결산';
      var done = function (how) { if (window.ibTrack) ibTrack('couple_share', { how: how }); };
      if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ url: url, title: title }).then(function () { done('shared'); }, function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast('링크를 복사했어요'); done('copied'); }, function () { toast('링크를 복사하지 못했어요'); });
      else toast('이 브라우저에서는 공유할 수 없어요');
    };
    home.hidden = true; load.hidden = true; story.hidden = false; document.documentElement.classList.add('cp-on'); show(0);
    if (window.ibTrack) ibTrack('couple_view', { mode: mode });
  }
  function fail(msg, link, label) {
    home.hidden = true; story.hidden = true; load.hidden = false; load.classList.add('err');
    load.innerHTML = '<p class="ld-t">' + e(msg) + '</p>' + (link ? '<a class="cp-btn go" href="' + link + '">' + e(label) + '</a>' : '') + '<a class="cp-link" href="couple.html">커플 모드 처음으로</a>';
  }
  var WHY = { many: ['커플 모드는 둘만의 대화용이에요. 이 대화는 단톡방으로 볼 수 있어요.', 'stats.html?room=upload', '단톡방 결산으로 보기'], few: ['한 사람의 메시지만 있어요. 둘이 나눈 대화를 올려 주세요.'], short: ['대화가 너무 짧아요. 메시지가 30개는 넘어야 해요.'] };
  function run(chat, mode) {
    var since = null; try { since = mode === 'upload' ? sessionStorage.getItem(SINCE) : null; } catch (x) {}
    var R = CoupleStats.compute(chat, { since: mode === 'sample' ? '2026-01-05' : since });
    if (R.error) { var w = WHY[R.error] || WHY.short; fail(w[0], w[1], w[2]); return; }
    setTimeout(function () { play(R, mode); }, 1300);
  }

  /* ── 어느 화면으로 시작할지 ── */
  if (hash) { try { var shared = unpack(hash[1]); if (!shared || !shared.names || !shared.titles) throw 0; play(shared, 'shared'); } catch (x) { fail('링크가 올바르지 않아요.'); } return; }
  if (room === 'sample') { home.hidden = true; load.hidden = false; run(CoupleStats.sample(), 'sample'); return; }
  if (room === 'upload') {
    home.hidden = true; load.hidden = false;
    IB.readSession().then(function (row) { if (!row || !row.raw) throw 0; run(row.raw, 'upload'); }).catch(function () { fail('대화를 다시 올려 주세요. 올린 대화는 이 브라우저에 하루만 남아요.'); });
    return;
  }

  /* ── 첫 화면: 대화 올리기 ── */
  var dlg = $('pick'), input = $('uploadFiles'), go = $('uploadGo'), status = $('uploadStatus'), list = $('fileList'), since = $('cpSince'), threadsBox = $('cpThreads'), form = $('cpForm');
  var files = [], paths = [], worker = null;
  var setFiles = function (f, p) { files = Array.from(f || []); paths = Array.from(p || []); list.textContent = files.length ? files.map(function (x) { return x.name; }).join(', ') : ''; $('drop').classList.toggle('got', !!files.length); go.disabled = !files.length; status.textContent = ''; };
  window.IBUpload = { setFiles: setFiles, paths: function () { return paths; } };
  [].forEach.call(document.querySelectorAll('[data-open]'), function (b) { b.onclick = function () { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }; });
  $('pickX').onclick = function () { dlg.close(); };
  dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });
  input.onchange = function () { setFiles(input.files, []); };
  try { since.max = new Date().toISOString().slice(0, 10); since.value = sessionStorage.getItem(SINCE) || ''; } catch (x) {}
  var stop = function (msg) { if (worker) worker.terminate(); worker = null; go.disabled = !files.length; go.textContent = '분석 시작 →'; status.textContent = msg || ''; threadsBox.hidden = true; form.hidden = false; };
  var finish = function (chat) {
    IB.storeChat(chat).then(function () { try { if (since.value) sessionStorage.setItem(SINCE, since.value); else sessionStorage.removeItem(SINCE); } catch (x) {} if (window.ibTrack) ibTrack('couple_start', {}); location.assign('couple.html?room=upload'); },
      function () { stop('대화를 저장할 수 없어요. 브라우저의 사이트 저장 공간 설정을 확인해 주세요.'); });
  };
  go.onclick = function () {
    if (!files.length) return; go.disabled = true; go.textContent = '대화 정리 중…'; status.textContent = '';
    var saved = window.IBRecent ? Promise.race([IBRecent.save(), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
    saved.then(function () {
      try {
        worker = new Worker('assets/js/parse/parse-worker.js?v=c1351c17');
        worker.onerror = function () { stop('파일을 읽는 중 오류가 났어요.'); };
        worker.onmessage = function (m) {
          var d = m.data;
          if (d.error) { stop(d.error); return; }
          if (d.threads) { /* 방이 여러 개(인스타그램 ZIP 등): 하나 고르기 */
            form.hidden = true; threadsBox.hidden = false;
            threadsBox.innerHTML = '<p class="th-t">어느 대화인가요?</p><ul>' + d.threads.filter(function (t) { return t.state !== 'bad'; }).slice(0, 60).map(function (t) { return '<li><button type="button" data-id="' + e(t.id) + '">' + e(t.title || '대화') + '</button></li>'; }).join('') + '</ul>';
            threadsBox.onclick = function (ev) { var b = ev.target.closest('[data-id]'); if (!b) return; threadsBox.innerHTML = '<p class="th-t">대화 정리 중…</p>'; worker.postMessage({ thread: b.dataset.id }); };
            return;
          }
          if (d.chat) { worker.terminate(); finish(d.chat); }
        };
        worker.postMessage({ files: files, paths: paths, chooseInstagram: true, format: 'auto', order: 'auto' });
      } catch (x) { stop('이 브라우저에서는 파일을 읽을 수 없어요.'); }
    });
  };
})();

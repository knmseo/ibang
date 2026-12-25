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
  /* 기존 통계 카드를 커플 말투로 (Hans 12-24): 제목 · 한 줄을 바꾸고, '단톡방 · 우리 방' 같은 말을 고침. 그림은 statviz 그대로 */
  var ST_T = { opening: '우리 대화, 언제부터?', initiative: '대화를 먼저 여는 사람', mood: '달마다 우리 기분', hours: '우리가 떠드는 요일 · 시간', meetups: '우리가 만난 횟수', roomRank: '다른 대화방과 비교하면', continuous: '쉬지 않고 제일 길게 떠든 날', burst: '메시지가 쏟아진 10분', silence: '가장 오래 조용했던 시간', drip: '올해 제일 웃겼던 한마디', word: '우리 입에 붙은 말', memes: '둘만 아는 유행어', talker: '말이 더 많은 사람', personRank: '다른 사람들과 비교하면', english: '영어를 더 쓰는 사람', tagged: '더 많이 불린 사람', replySpeed: '답장 속도', styleMatch: '닮아 가는 말투', total: '올해 주고받은 메시지', chars: '올해 쓴 글자', laugh: '올해 친 ㅋ', photos: '주고받은 사진', settlement: '서로 정산한 돈' };
  function stQuip(c) {
    try { switch (c.kind) {
      case 'opening': return '그날의 첫마디가 여기까지 왔어요.';
      case 'initiative': { var x = IB.initiativeIndex(c.people)[0]; return x ? x.name + '의 한마디로 대화가 시작돼요.' : ''; }
      case 'mood': return c.best ? c.best + '월의 우리, 유난히 다정했어요.' : '';
      case 'hours': return '이 시간엔 약속이라도 한 듯 서로를 찾아요.';
      case 'meetups': return '만나고 돌아와서도 할 말이 남는 사이.';
      case 'roomRank': return '둘이서 이만큼, 단톡방 부럽지 않아요.';
      case 'peakPeriod': return '그날, 할 말이 참 많았나 봐요.';
      case 'continuous': return '끊을 타이밍을 서로 놓친 날.';
      case 'burst': return '그 10분, 둘 다 폰만 보고 있었죠.';
      case 'silence': return c.name ? '먼저 말을 건 사람은 ' + c.name + '.' : '그래도 다시 이어졌어요.';
      case 'drip': return c.name ? c.name + '의 이 한마디, 아직도 웃겨요.' : '';
      case 'word': return c.word ? '“' + c.word + '”, 이제 둘만의 말이에요.' : '';
      case 'memes': return '밖에서는 아무도 못 알아듣는 말.';
      case 'talker': return c.top && c.top[0] ? c.top[0].name + ', 이 연애의 이야기보따리.' : '';
      case 'personRank': return '이 정도면 어디서도 수다로 안 밀려요.';
      case 'english': return c.name ? c.name + '의 영어, 이제 익숙하죠.' : '';
      case 'replySpeed': { var ps = c.people.slice().sort(function (a, b) { return (a.mean != null ? a.mean : a.median) - (b.mean != null ? b.mean : b.median); }); return ps[0] ? ps[0].name + '의 답장은 기다릴 틈이 없어요.' : ''; }
      case 'styleMatch': { var pr = c.pairs && c.pairs[0], v = pr && pr.last != null ? pr.last : 0; return v >= 50 ? '붙어 지내더니 말투까지 닮았어요.' : pr && pr.first != null && pr.last > pr.first ? '조금씩 서로를 닮아 가는 중이에요.' : '말투는 달라도 마음은 통하는 사이.'; }
      case 'total': return '하루도 조용할 틈이 없었던 한 해.';
      case 'chars': return '엄지손가락이 제일 고생했어요.';
      case 'laugh': return '같이 있으면 웃을 일이 많은 사이.';
      case 'milestone': return '이대로면 둘이서 책 한 권 쓰겠어요.';
      case 'photos': return '사진첩의 절반은 서로일 거예요.';
      case 'settlement': return '계산은 정확하게, 마음은 넉넉하게.';
    } } catch (x) {} return '';
  }
  var WORDS = [[/다른 단톡방 사람들/g, '다른 사람들'], [/단톡방/g, '대화방'], [/단톡/g, '대화'], [/우리 방의/g, '우리'], [/우리 방/g, '우리 대화'], [/이 방/g, '우리'], [/2명이 보낸/g, '둘이 보낸'], [/시끄러웠던/g, '뜨거웠던']];
  var stN = 0;
  function statSlide(c) {
    try {
      var d = document.createElement('div'); d.innerHTML = IB.statCards.html(c, 0, 2); var cf = d.querySelector('.cf'); if (!cf) return '';
      [].forEach.call(cf.querySelectorAll('.flip-btn,.dn-btn,.qp,.save'), function (n) { n.remove(); });
      var w = document.createTreeWalker(cf, NodeFilter.SHOW_TEXT), t; while ((t = w.nextNode())) { var v = t.nodeValue; WORDS.forEach(function (r) { v = v.replace(r[0], r[1]); }); if (v !== t.nodeValue) t.nodeValue = v; }
      var k = cf.querySelector('.k'); if (k && ST_T[c.kind]) k.textContent = ST_T[c.kind];
      var bg = cf.querySelector('.big'), dm = bg && /^\s*\d{4}\.\s*(\d{1,2})\.\s*(\d{1,2})\.?\s*$/.exec(bg.textContent); if (dm) bg.textContent = dm[1] + '월 ' + dm[2] + '일'; /* '2026. 10. 13.'은 두 줄로 꺾여서 */
      var q = stQuip(c), th = ['plum', 'rose', 'pink'][stN++ % 3];
      return '<section class="sl t-' + th + ' sl-stat" data-kind="' + e(c.kind) + '"><div class="card dk st-card">' + cf.innerHTML + '</div>' + (q ? '<p class="sl-q">' + e(q) + '</p>' : '') + '</section>';
    } catch (x) { return ''; }
  }
  function build(R, mode, cards) {
    var A = R.names[0], B = R.names[1], S = [], C = {};
    (cards || []).forEach(function (c) { if (c && c.kind) C[c.kind] = c; });
    if (C.chars && !C.roomRank && IB.roomRankFrom) C.roomRank = IB.roomRankFrom(C.chars.total);
    var has = !!(cards && cards.length), st = function () { for (var k = 0; k < arguments.length; k++) { var c = C[arguments[k]]; if (c) { var h = statSlide(c); if (h) S.push(h); } } };
    var sl = function (theme, k, big, sub, viz, quip, cls) {
      S.push('<section class="sl t-' + theme + (cls ? ' ' + cls : '') + '"><p class="sl-k">' + k + '</p><div class="sl-big">' + big + '</div>' + (sub ? '<p class="sl-sub">' + sub + '</p>' : '') + (viz ? '<div class="sl-viz">' + viz + '</div>' : '') + (quip ? '<p class="sl-q">' + quip + '</p>' : '') + '</section>');
    };
    /* 표지 */
    S.push('<section class="sl t-pink sl-cover"><p class="sl-k">2026 우리 연애 결산</p><div class="cv-n"><b>' + e(A) + '</b>' + heart + '<b>' + e(B) + '</b></div><div class="sl-big">' + (R.dday ? 'D+' + num(R.dday) : '함께 떠든 ' + num(R.days) + '일') + '</div><p class="sl-q">' + e(R.line) + '</p></section>');
    /* 누가 더 */
    /* 1 대 1 (Hans 12-25): 맞대결은 전부 같은 틀 — 위에 '이름 VS 이름', 사람마다 정해진 색(첫 사람 노랑 · 둘째 사람 흰색/분홍), 이긴 쪽에 WIN. 결과는 rounds에 모아 마지막에 최종 스코어 */
    var rounds = [], vsHead = '<div class="vs-h"><b class="pa">' + e(A) + '</b><i>VS</i><b class="pb">' + e(B) + '</b></div>';
    var vs = function (key, q, unit, min, line, lessWins, fmt) {
      var v = R[key]; if (!v || v[0] == null || v[1] == null) return;
      if (!lessWins && v[0] + v[1] < min) return;
      var w = v[0] === v[1] ? -1 : (lessWins ? v[0] < v[1] : v[0] > v[1]) ? 0 : 1, sum = v[0] + v[1] || 1;
      var near = !lessWins && Math.abs(v[0] - v[1]) / sum < .06; if (near) w = -1;
      rounds.push({ q: q, w: w });
      var col = function (i) { var sh = lessWins ? (w === i ? 1 : .62) : Math.max(.3, v[i] / Math.max(v[0], v[1])); return '<div class="vs-c p' + (i ? 'b' : 'a') + (w === i ? ' win' : w < 0 ? '' : ' lose') + '" style="--s:' + sh.toFixed(2) + '">' + (w === i ? '<span class="vs-w">' + heart + 'WIN</span>' : '') + '<b>' + (fmt ? fmt(v[i]) : num(v[i]) + '<small>' + unit + '</small>') + '</b></div>'; };
      S.push('<section class="sl t-' + ['pink', 'cream', 'rose', 'plum'][vsN++ % 4] + ' sl-vs"><p class="sl-k">' + rounds.length + '라운드</p><div class="sl-big vs-q">' + q + '</div><div class="sl-viz">' + vsHead + '<div class="vs">' + col(0) + col(1) + '</div></div><p class="sl-q">' + (w < 0 ? '막상막하, 우열을 가릴 수 없어요.' : line.replace('{w}', e(R.names[w]))) + '</p></section>');
    };
    var vsN = 0;
    /* ── 순서 (Hans 12-25): 시작 → 누가 더 좋아하나 → 둘만 아는 말 → 우리의 시간 → 올해의 순간 → 칭호 발표 → 한 장 요약.
       맞대결 · 큰 숫자 · 그림이 번갈아 나오게 하고, 칭호는 맨 뒤에 발표처럼. 뺀 것: 지어낸 비교(다른 대화방 · 사람), 글자 수 · 책 · 영어 · 정산 · 태그,
       침묵 · 쏟아진 10분 · 길게 떠든 날 · 달마다 기분 · ㅋ, 그리고 맞대결과 겹치는 '먼저 여는 사람 · 말 많은 사람' ── */
    /* 0. 우리 커플 MBTI: 둘의 대화 전체를 네 글자로 */
    if (R.type && R.type.axes) sl('plum', '대화로 본 우리 커플 MBTI', '<span class="ty-c">' + e(R.type.code) + '</span>', e(R.type.name),
      '<div class="ty">' + R.type.axes.map(function (x) { return '<div class="ty-r"><span' + (x.on === 0 ? ' class="on"' : '') + '>' + e(x.a) + '</span><div class="ty-b"><i style="left:' + (100 - x.v) + '%"></i></div><span' + (x.on === 1 ? ' class="on"' : '') + '>' + e(x.b) + '</span></div>'; }).join('') + '</div>', e(R.type.sub) + '.', 'sl-type');
    /* 1. 시작 */
    /* 달라진 순간: 사귄 날 앞뒤(적었을 때) 또는 대화가 가장 크게 달라진 날 앞뒤 */
    if (R.shift) (function () {
      var x = R.shift, b = x.before, a = x.after, up = a.perDay >= b.perDay, d = x.date, fx = function (v) { return v >= 10 ? num(Math.round(v)) : String(v); };
      var row = function (k, v0, v1, good) { return '<div class="bf-r"><span>' + k + '</span><b>' + v0 + '</b><i>→</i><b class="' + (good ? 'on' : '') + '">' + v1 + '</b></div>'; };
      var rows = row('하루 메시지', fx(b.perDay) + '개', fx(a.perDay) + '개', up) +
        (b.reply != null && a.reply != null ? row('답장까지', CoupleStats.mins(b.reply), CoupleStats.mins(a.reply), a.reply < b.reply) : '') +
        row('밤 대화', b.night + '%', a.night + '%', a.night > b.night) + (b.sweet || a.sweet ? row('애정 표현', b.sweet + '%', a.sweet + '%', a.sweet > b.sweet) : '');
      var times = up ? x.ratio : (x.ratio ? Math.round(10 / x.ratio) / 10 : 0);
      sl('rose', x.known ? '사귀기 전과 후' : '우리 대화가 달라진 날', x.known ? (up ? '메시지 ' + times + '배' : '달라진 우리') : d[1] + '월 ' + d[2] + '일', x.known ? d[1] + '월 ' + d[2] + '일을 기준으로' : (up ? '이날부터 하루 메시지가 ' + times + '배로' : '이날부터 대화가 차분해졌어요'),
        '<div class="bf"><div class="bf-h"><span></span><b>전</b><i></i><b>후</b></div>' + rows + '</div>',
        x.known ? (up ? '사귀고 나서, 할 말이 훨씬 많아졌어요.' : '말수는 줄어도 마음은 더 가까워졌어요.') : (up ? '이날 무슨 일이 있었는지는 둘만 알아요.' : '말이 줄어도 편해진 사이일지도요.'), 'sl-bf');
    })();
    var pa = Math.round(R.per[0] / R.total * 100);
    if (has && C.total) st('total'); else sl('cream', '올해 주고받은 말', num(R.total) + '<small>개</small>', '하루 평균 ' + num(R.perDay) + '개 · 대화한 날 ' + num(R.days) + '일',
      '<div class="sp"><div class="sp-b"><i style="width:' + pa + '%"></i></div><div class="sp-l"><span><b>' + e(A) + '</b> ' + pa + '%</span><span>' + (100 - pa) + '% <b>' + e(B) + '</b></span></div></div>',
      Math.abs(pa - 50) <= 5 ? '주거니 받거니, 딱 반반.' : e(pa > 50 ? A : B) + ', 이야기보따리 담당.', 'sl-o-total');
    /* 2. 누가 더 좋아하나 */
    vs('starts', '먼저 연락하는 사람', '번', 10, '{w}의 “뭐 해?”가 하루를 엽니다.');
    vs('reply', '답장이 더 빠른 사람', '', 0, '{w}의 답장은 기다릴 틈이 없어요.', true, function (m) { return CoupleStats.mins(m); });
    /* 애정 표현 한 장: 사랑해 · 보고 싶어 · 하트를 한 화면에서 (비슷한 맞대결 세 장이 이어지지 않게) */
    var AF = [['love', '사랑해', '번', 6], ['miss', '보고 싶어', '번', 6], ['hearts', '하트', '개', 20]].filter(function (a) { var v = R[a[0]]; return v && v[0] + v[1] >= a[3]; });
    if (AF.length >= 2) {
      var wins = [0, 0], rows = AF.map(function (a) {
        var v = R[a[0]], w = v[0] === v[1] ? -1 : v[0] > v[1] ? 0 : 1, pct = Math.max(10, Math.min(90, Math.round(v[0] / (v[0] + v[1]) * 100))); if (w >= 0) wins[w]++;
        rounds.push({ q: a[1], w: w });
        return '<div class="af"><p>' + a[1] + '</p><div class="af-row"><b class="pa' + (w === 0 ? ' win' : '') + '">' + num(v[0]) + '</b><div class="af-b"><i style="width:' + pct + '%"></i><u style="left:' + pct + '%"></u></div><b class="pb' + (w === 1 ? ' win' : '') + '">' + num(v[1]) + '</b></div></div>';
      }).join(''), aw = wins[0] === wins[1] ? -1 : wins[0] > wins[1] ? 0 : 1;
      sl('rose', '애정 표현 대결', '<span class="vs-q">표현을 더 많이 한 사람</span>', '', vsHead + rows, aw < 0 ? '표현도 주거니 받거니, 딱 좋아요.' : e(R.names[aw]) + ', 마음을 아끼지 않는 사람.', 'sl-af sl-vs');
    } else {
      vs('love', '사랑한다고 더 말한 사람', '번', 6, '{w}, 사랑은 아끼지 않는 편.');
      vs('miss', '더 보고 싶어 한 사람', '번', 6, '{w}의 보고 싶다는 진심이에요.');
      vs('hearts', '하트를 더 보낸 사람', '개', 20, '{w}의 하트는 무한 리필.');
    }
    /* 3. 둘만 아는 말 */
    /* 서로 닮아 가는 우리 (Hans 12-25): 애칭이 옮은 순서와 말투가 닮아 간 정도를 한 장의 시간표로.
       처음(말투 N%) → 누가 애칭을 시작 → 상대가 따라 부름 → 지금(말투 M%) */
    var smp = C.styleMatch && C.styleMatch.pairs && C.styleMatch.pairs[0], hasSm = smp && smp.first != null && smp.last != null;
    if ((R.pets && R.pets.length && R.pets[0].d0) || hasSm) {
      var ev = [], fd = R.first || [0, 0, 0];
      (R.pets || []).forEach(function (x) { if (!x.d0) return;
        ev.push({ t: x.t0, d: x.d0[0] + '월 ' + x.d0[1] + '일', who: x.lead, h: '<b>' + e(R.names[x.lead]) + '</b> · 처음 “' + e(x.w) + '”', s: num(x.n[x.lead]) + '번' });
        if (x.d1) ev.push({ t: x.t1 + .5, d: x.d1[0] + '월 ' + x.d1[1] + '일', who: 1 - x.lead, h: '<b>' + e(R.names[1 - x.lead]) + '</b> · 따라서 “' + e(x.w) + '”', s: (x.gap === 0 ? '같은 날' : num(x.gap) + '일 뒤') + ' · ' + num(x.n[1 - x.lead]) + '번' });
      });
      ev.sort(function (a, b) { return a.t - b.t; }); ev = ev.slice(0, 4);
      var node = function (d, h, sub, cls) { return '<li class="' + (cls || '') + '"><time>' + d + '</time><p>' + h + (sub ? '<small>' + sub + '</small>' : '') + '</p></li>'; };
      var tl = (hasSm ? node('처음', '말투 닮은 정도', '<i class="tl-b"><u style="width:' + Math.max(4, smp.first) + '%"></u></i>' + smp.first + '%', 'end') : '') +
        ev.map(function (x) { return node(x.d, x.h, x.s, 'p' + (x.who ? 'b' : 'a')); }).join('') +
        (hasSm ? node('지금', '말투 닮은 정도', '<i class="tl-b"><u style="width:' + Math.max(4, smp.last) + '%"></u></i>' + smp.last + '%', 'end now') : '');
      var p0 = ev.length ? R.pets[0] : null, up = hasSm && smp.last > smp.first;
      sl('cream', '서로 닮아 가는 우리', hasSm ? smp.last + '<small>%</small>' : '“' + e(R.pets[0].w) + '”', hasSm ? '지금 두 사람 말투가 닮은 정도' : '서로를 부르는 말', '<ol class="tl">' + tl + '</ol>',
        p0 && p0.gap != null ? e(R.names[p0.lead]) + '의 “' + e(p0.w) + '”, ' + (p0.gap === 0 ? '그날 바로' : num(p0.gap) + '일 만에') + ' ' + e(R.names[1 - p0.lead]) + '에게 옮았어요.' : up ? '붙어 지내더니 말투까지 닮아 가요.' : p0 ? e(R.names[p0.lead]) + '만 부르는 말, 곧 옮을지도 몰라요.' : '말투는 달라도 마음은 통하는 사이.', 'sl-pet sl-tl');
    } else if (R.pet && (R.pet[0] || R.pet[1])) {
      var pc = function (i) { var p = R.pet[i]; return '<div class="pt' + (p ? '' : ' none') + '"><span>' + e(R.names[i]) + '의 말버릇</span><b>' + (p ? '“' + e(p[0]) + '”' : '이름 그대로') + '</b>' + (p ? '<small>' + num(p[1]) + '번</small>' : '') + '</div>'; };
      sl('cream', '서로를 부르는 말', '', '', '<div class="pts">' + pc(0) + pc(1) + '</div>', '부르는 말에 마음이 묻어 있어요.', 'sl-pet');
    }
    st('word', 'drip'); /* 유행어 카드는 둘만의 대화에선 흔한 말 · 오타가 잡혀서 뺌 */
    /* 4. 우리의 시간 */
    if (has && C.hours) st('hours'); else {
      var h = R.peakHour, mx = Math.max.apply(null, R.hours || [1]) || 1;
      sl('rose', '우리의 시간', (h < 5 ? '새벽 ' : h < 12 ? '오전 ' : h === 12 ? '낮 ' : h < 18 ? '오후 ' : '밤 ') + (h % 12 || 12) + '시', '이 시간에 가장 많이 떠들어요',
        '<div class="hrs">' + (R.hours || []).map(function (v, i) { return '<i' + (i === h ? ' class="on"' : '') + ' style="height:' + Math.max(4, Math.round(v / mx * 100)) + '%"></i>'; }).join('') + '</div><div class="hrs-l"><span>0시</span><span>6시</span><span>12시</span><span>18시</span><span>24시</span></div>',
        h >= 22 || h < 5 ? '하루의 끝은 늘 서로예요.' : h < 10 ? '눈 뜨자마자 생각나는 사람.' : '틈만 나면 서로를 찾아요.', 'sl-o-hours');
    }
    vs('late', '새벽까지 안 자는 사람', '개', 20, '{w}, 잠보다 대화가 좋은 사람.');
    if (R.streak >= 3) sl('pink', '하루도 안 빠지고', num(R.streak) + '<small>일</small>', '올해 가장 길게 이어진 대화', '<div class="dots">' + Array(Math.min(R.streak, 60) + 1).join('<i></i>') + '</div>', R.streak >= 30 ? '매일이 서로의 일과였어요.' : '끊길 듯 안 끊기는 사이.', 'sl-o-streak');
    /* 5. 올해의 순간 */
    if (has && C.peakPeriod) st('peakPeriod'); else { var bd = R.busy.date; sl('plum', '가장 많이 떠든 날', bd[1] + '월 ' + bd[2] + '일', '일월화수목금토'[bd[3]] + '요일 · 하루에 ' + num(R.busy.n) + '개', '', '그날, 할 말이 참 많았나 봐요.', 'sl-o-peak'); }
    vs('photos', '사진을 더 보낸 사람', '장', 20, '{w}, 우리 사진첩 담당.');
    vs('sorry', '먼저 미안하다고 한 사람', '번', 8, '{w}, 먼저 손 내미는 사람.');
    /* 최종 스코어: 라운드마다 누가 이겼는지 한 장에 */
    if (rounds.length >= 3) {
      var sc = [0, 0]; rounds.forEach(function (r) { if (r.w >= 0) sc[r.w]++; });
      var fw = sc[0] === sc[1] ? -1 : sc[0] > sc[1] ? 0 : 1;
      S.push('<section class="sl t-plum sl-score"><p class="sl-k">최종 스코어</p>' + vsHead + '<div class="sc-n"><b class="pa' + (fw === 0 ? ' win' : '') + '">' + sc[0] + '</b><i>:</i><b class="pb' + (fw === 1 ? ' win' : '') + '">' + sc[1] + '</b></div>' +
        '<div class="sc-l">' + rounds.slice(0, 10).map(function (r) { return '<p><i class="pa' + (r.w === 0 ? ' on' : '') + '"></i><span>' + r.q + '</span><i class="pb' + (r.w === 1 ? ' on' : '') + '"></i></p>'; }).join('') + '</div>' +
        '<p class="sl-q">' + (fw < 0 ? '무승부. 그래서 더 잘 맞는 둘이에요.' : e(R.names[fw]) + ' 승! 그래도 진짜 승자는 둘 다예요.') + '</p></section>');
    }
    /* 6. 칭호 발표 */
    S.push('<section class="sl t-pink sl-drum"><p class="sl-k">마지막으로</p><div class="sl-big">올해의<br>칭호 발표</div><div class="drum">' + heart + heart + heart + '</div></section>');
    /* 두 사람 칭호를 한 장에 (Hans 12-25: 흐름을 더 촘촘하게) */
    S.push('<section class="sl t-plum sl-titles"><p class="sl-k">올해의 칭호</p>' + R.titles.map(function (t, i) { return '<div class="tt p' + (i ? 'b' : 'a') + '"><span>' + e(R.names[i]) + '</span><b>' + e(t.title) + '</b><em>' + heart + e(t.why) + '</em></div>'; }).join('') + '</section>');
    /* 순서 (Hans 12-25: 흐름이 느슨함 → 네 막으로 촘촘하게): ① 우리(표지 · MBTI · 달라진 날 · 메시지) ② 1 대 1(라운드 연달아 → 최종 스코어) ③ 둘만의 것(애칭 · 입버릇 · 시간 · 연속 · 뜨거웠던 날) ④ 피날레(칭호 → 인증서).
       뺀 것: 대화 시작 카드(표지 D+와 겹침) · 만난 횟수(추정) · 닮아 가는 말투 · 말이 더 많은 사람 라운드(메시지 장과 겹침) · 한 장 요약(인증서로 대신) */
    var rank = function (x) {
      var hd = x.slice(0, 160), k = (/data-kind="(\w+)"/.exec(hd) || [])[1] || '';
      return /sl-cover/.test(hd) ? 0 : /sl-type/.test(hd) ? 1 : /sl-bf/.test(hd) ? 2 : k === 'total' || /sl-o-total/.test(hd) ? 3 : /sl-vs/.test(hd) ? 4 : /sl-score/.test(hd) ? 5 : /sl-pet/.test(hd) ? 6 : k === 'word' ? 7 : k === 'drip' ? 8 :
        k === 'hours' || /sl-o-hours/.test(hd) ? 9 : /sl-o-streak/.test(hd) ? 10 : k === 'peakPeriod' || /sl-o-peak/.test(hd) ? 11 : /sl-drum/.test(hd) ? 12 : /sl-titles/.test(hd) ? 13 : 11.5;
    };
    S = S.map(function (x, k) { return [rank(x), k, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
    /* 색: 같은 색이 이어지지 않게 차례로 (그림 카드는 흰 글씨라 크림 제외) */
    var prev = '', ti = 0, TH = ['pink', 'plum', 'rose', 'cream'];
    S = S.map(function (x, k) {
      var stat = x.indexOf('sl-stat') > 0, fixed = /sl-cover|sl-drum|sl-type|sl-end|sl-score|sl-titles/.test(x.slice(0, 60)), t;
      if (fixed) t = /t-(\w+)/.exec(x)[1]; else { do { t = TH[ti++ % 4]; } while (t === prev || (stat && t === 'cream')); }
      prev = t; return x.replace(/t-\w+/, 't-' + t);
    });
    /* 끝 */
    S.push('<section class="sl t-plum sl-end"><a class="end-logo" href="./" aria-label="이방뭐야 홈">' + IB.mark(30) + '<span>이방뭐야</span></a>' + (cert(R) || '<div class="cv-n"><b>' + e(A) + '</b>' + heart + '<b>' + e(B) + '</b></div>') +
      (mode === 'shared' ? '<a class="cp-btn go" href="couple.html">우리도 해 보기 →</a>' : '<button type="button" class="cp-btn go" id="cpShare">결과 공유하기</button><p class="end-note">링크에는 숫자와 이름만 담겨요. 대화 내용은 들어가지 않아요.</p>') +
      (mode === 'upload' ? '<a class="cp-link" href="stats.html?room=upload">이 대화 전체 통계도 보기</a>' : '') +
      (mode === 'shared' ? '' : '<a class="cp-link" href="couple.html">' + (mode === 'sample' ? '우리 대화로 해 보기' : '다른 대화로 다시 하기') + '</a>') + '</section>');
    return S;
  }

  /* 짧은 공유 주소: 꼭 필요한 숫자만 → deflate → base64url */
  var b64u = function (u8) { var t = ''; for (var k = 0; k < u8.length; k++) t += String.fromCharCode(u8[k]); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var pipeZ = function (u8, S) { return new Response(new Blob([u8]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); };
  function zip(R) {
    if (typeof CompressionStream !== 'function') return Promise.resolve('');
    var o = JSON.parse(JSON.stringify(R)); delete o.first; delete o.span; delete o.gm; delete o.laugh;
    return pipeZ(new TextEncoder().encode(JSON.stringify(o)), CompressionStream).then(b64u).catch(function () { return ''; });
  }
  function unzip(z) { var t = atob(z.replace(/-/g, '+').replace(/_/g, '/')), u8 = new Uint8Array(t.length); for (var k = 0; k < t.length; k++) u8[k] = t.charCodeAt(k); return pipeZ(u8, DecompressionStream).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }); }

  /* ── 커플 인증서 (Hans 12-25): 칭호 카드와 같은 카드 시스템(IB.ticket: 종이 · 질감 그림 · 반사 · 기울임 · 발급 번호)을 가로로 긴 분홍 인증서로 ── */
  /* 카드마다 다른 모습: 이름 · MBTI · 메시지 수로 씨앗을 만들어 색 · 종이 · 그림 모양 · 질감이 달라짐 (같은 커플은 늘 같은 카드) */
  var CERT_LOOKS = [ /* [이름, 그림 색, 종이, 글자, 테두리, lo, mid, hi, hue] */
    ['로즈', 'linear-gradient(135deg,#C2185B 0%,#FF5C93 24%,#FFD3E2 42%,#E8316F 60%,#FF8FB8 80%,#B0124E 100%)', '#FFF1F5', '#5A1230', '#E8316F', '#C2185B', '#FF5C93', '#FFD3E2', 335],
    ['코랄', 'linear-gradient(135deg,#D9480F 0%,#FF8A65 26%,#FFE0B2 44%,#FF7043 62%,#FFAB91 82%,#BF360C 100%)', '#FFF6EC', '#5A2410', '#F4623A', '#D9480F', '#FF8A65', '#FFE0B2', 18],
    ['플럼', 'linear-gradient(135deg,#FF5C93 0%,#FFD3E2 36%,#E8316F 62%,#FF8FB8 100%)', '#3A0B2A', '#FFE3EE', '#FF8FB8', '#E8316F', '#FF5C93', '#FFD3E2', 335],
    ['라일락', 'linear-gradient(135deg,#7B3FE4 0%,#C9A7FF 28%,#F3E8FF 45%,#A066FF 62%,#D9C2FF 82%,#5B21B6 100%)', '#F7F1FF', '#3B1A6B', '#8B5CF6', '#7B3FE4', '#A066FF', '#F3E8FF', 265],
    ['체리', 'linear-gradient(135deg,#B00020 0%,#FF4D6D 26%,#FFD6DE 44%,#E0002F 62%,#FF8FA3 82%,#8A0019 100%)', '#FFF3F3', '#5C0A17', '#E0002F', '#B00020', '#FF4D6D', '#FFD6DE', 350],
    ['버터', 'linear-gradient(135deg,#FF5C93 0%,#FF8FB8 22%,#FFF7C2 44%,#FFE45C 62%,#FFB300 100%)', '#FFFBE8', '#5A1230', '#FF5C93', '#FF5C93', '#FFB300', '#FFF7C2', 45],
    ['핫핑크', 'linear-gradient(135deg,#FFB300 0%,#FFE45C 26%,#FFFBE0 46%,#FFD23F 64%,#FFF3A8 100%)', '#FF5C93', '#fff', '#FFE45C', '#FFB300', '#FFE45C', '#FFFBE0', 48],
    ['민트', 'linear-gradient(135deg,#FF5C93 0%,#FFC2D6 30%,#E9FFF7 48%,#7EE0C3 68%,#2BB894 100%)', '#F1FFFA', '#0F4A3A', '#2BB894', '#2BB894', '#FF8FB8', '#E9FFF7', 160]
  ];
  var HEART_D = 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
  function certData(R) {
    if (!IB.ticket || !IB.labArtwork || !R.type) return null;
    var key = R.names.join('|') + '|' + R.type.code + '|' + R.total, hsh = IB.labArtwork.fnv(key), r = IB.labArtwork.rng('couple|' + key);
    var L = CERT_LOOKS[Math.floor(r() * CERT_LOOKS.length) % CERT_LOOKS.length], pick = r(), sh;
    /* 그림은 또렷한 기호만 (Hans 12-25: 수학 도형은 가로 카드에서 잘리거나 뭉개져 보임). 전부 316×270 안에 들어가게 그려 잘림 없음 */
    var H = function (tf) { return '<path d="' + HEART_D + '" transform="' + tf + '"/>'; }, SP = function (cx, cy, a) { var k = a * .13; return 'M' + cx + ' ' + (cy - a) + 'C' + (cx + k) + ' ' + (cy - k * 2.4) + ' ' + (cx + k * 2.4) + ' ' + (cy - k) + ' ' + (cx + a) + ' ' + cy + 'C' + (cx + k * 2.4) + ' ' + (cy + k) + ' ' + (cx + k) + ' ' + (cy + k * 2.4) + ' ' + cx + ' ' + (cy + a) + 'C' + (cx - k) + ' ' + (cy + k * 2.4) + ' ' + (cx - k * 2.4) + ' ' + (cy + k) + ' ' + (cx - a) + ' ' + cy + 'C' + (cx - k * 2.4) + ' ' + (cy - k) + ' ' + (cx - k) + ' ' + (cy - k * 2.4) + ' ' + cx + ' ' + (cy - a) + 'Z'; };
    var ring = function (cx, cy, R1, R2) { var c = function (r, sw) { return 'M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 ' + sw + ' ' + (r * 2) + ' 0a' + r + ' ' + r + ' 0 1 ' + sw + ' ' + (-r * 2) + ' 0Z'; }; return c(R1, 1) + c(R2, 0); };
    var petals = ''; for (var pt = 0; pt < 6; pt++) { var an = Math.PI / 3 * pt - Math.PI / 2; petals += '<circle cx="' + (158 + Math.cos(an) * 66).toFixed(1) + '" cy="' + (135 + Math.sin(an) * 66).toFixed(1) + '" r="46"/>'; }
    var SHAPES = [
      H('translate(14 -11) scale(12)'),                                                                 /* 하트 */
      H('translate(4 34) rotate(-12 84 92) scale(8.6)') + H('translate(116 14) rotate(10 90 100) scale(8.6)'), /* 겹친 하트 */
      H('translate(4 8) scale(10.6)') + H('translate(204 150) rotate(14 40 40) scale(4.4)'),             /* 큰 하트 + 작은 하트 */
      '<path d="' + SP(158, 135, 122) + '"/>',                                                          /* 반짝이 */
      '<path d="' + SP(128, 146, 104) + SP(246, 62, 46) + '"/>',                                        /* 반짝이 둘 */
      '<path fill-rule="nonzero" d="' + ring(116, 135, 84, 58) + ring(200, 135, 84, 58) + '"/>',       /* 커플링 */
      petals + '<circle cx="158" cy="135" r="40"/>'                                                     /* 꽃 */
    ];
    sh = { inner: SHAPES[Math.floor(pick * SHAPES.length) % SHAPES.length], w: 316, h: 270, par: 'xMidYMid meet' };
    return { look: L, o: { type: '칭호', issuer: '단톡 칭호 심의위원회', rid: 'CP', title: R.type.code + ' ' + R.type.name, name: R.names[0] + ' ♥ ' + R.names[1], line: '',
      sub: R.titles.map(function (t) { return t.title; }).join(' · '), detail: {}, look: { serial: 10000 + hsh % 89999, bg: L[1], ink: '#fff', finish: '' },
      art: IB.labArtwork.shape(sh, L[1], false), artBg: 'transparent', paper: { bg: L[2], ink: L[3] }, edge: 0, titleFirst: true, foot2: true,
      labFx: { kind: L[0] === '플럼' ? 'dark' : 'light', hue: L[8], tex: window.CardFx ? CardFx.texFor('couple|' + key) : 'grain', lo: L[5], hi: L[7], mid: L[6] } } };
  }
  function certHtml(d, big) { return '<div class="cp-cert' + (big ? ' big' : '') + '" data-ib-solo data-ib-tilt="' + (big ? 18 : 10) + '" style="--cpaper:' + d.look[2] + ';--cline:' + d.look[4] + '">' + IB.ticket(d.o) + '</div>'; }
  function cert(R) { try { var d = certData(R); return d ? '<div class="cp-cert-tap" role="button" tabindex="0" aria-label="커플 인증서 크게 보기">' + certHtml(d) + '</div>' : ''; } catch (x) { return ''; } }
  /* 가로 인증서를 칸 너비에 맞춰 통째로 줄이고 늘림(원래 600×380). 세로 카드용 자동 맞춤(360 기준)은 건너뜀 */
  function certFit(root, max) {
    [].forEach.call(root.querySelectorAll('.cp-cert .tk3d'), function (t) {
      if (t._fit) return; t._fit = 1; var x = t.querySelector('.tkx'), z = function () { var w = t.clientWidth; if (w && x) x.style.zoom = Math.min(max || 1, w / 600).toFixed(4); };
      if ('ResizeObserver' in window) new ResizeObserver(z).observe(t); z();
    });
  }
  /* 크게 보기: 누르면 화면 가득(세로 휴대폰에서는 옆으로 눕혀 크게), 끌면 3D로 기울어짐 */
  function certOpen(R) {
    var d; try { d = certData(R); } catch (x) {} if (!d) return;
    var v = document.createElement('div'); v.className = 'cp-view'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', '커플 인증서');
    v.innerHTML = '<button type="button" class="cp-view-x" aria-label="닫기">✕</button><div class="cp-view-in">' + certHtml(d, true) + '</div>';
    document.body.appendChild(v); certFit(v, 1.4);
    var close = function () { v.remove(); removeEventListener('keydown', esc, true); }, esc = function (ev) { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } };
    v.addEventListener('click', function (ev) { if (ev.target === v || ev.target.closest('.cp-view-x')) close(); }); addEventListener('keydown', esc, true);
    v.querySelector('.cp-view-x').focus(); if (window.ibTrack) ibTrack('couple_cert_open');
  }

  /* ── 이야기 넘기기 ── */
  function play(R, mode, cards) {
    var S = build(R, mode, cards), stage = $('cpStage'), prog = $('cpProg'), i = 0, ms = 0, last = 0, hold = false, n = S.length, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage.innerHTML = S.join('');
    /* 위 진행 막대의 이정표 (Hans 12-25): 스코어 · 칭호 · 인증서 자리를 점과 이름으로 표시 → 끝에 칭호가 기다리고 있음을 알림 */
    var MS = [['sl-score', '스코어'], ['sl-titles', '칭호'], ['sl-end', '인증서']], marks = S.map(function (x) { var hd = x.slice(0, 80), m = MS.filter(function (k) { return hd.indexOf(k[0]) > 0; })[0]; return m ? m[1] : ''; });
    if (mode === 'shared' || !/cp-cert/.test(S[n - 1])) marks[n - 1] = '';
    prog.innerHTML = marks.map(function (m) { return '<span' + (m ? ' class="ms"' : '') + '><i></i>' + (m ? '<b>' + m + '</b>' : '') + '</span>'; }).join('');
    var els = [].slice.call(stage.children), bars = [].slice.call(prog.children);
    certFit(stage);
    var tap = stage.querySelector('.cp-cert-tap');
    if (tap) { /* 인증서 위에서는 장 넘김(누르기 · 밀기)을 막고, 누르면 크게 보기 · 끌면 기울이기 */
      var moved = false, p0 = null;
      tap.addEventListener('pointerdown', function (ev) { p0 = [ev.clientX, ev.clientY]; moved = false; });
      tap.addEventListener('pointermove', function (ev) { if (p0 && Math.hypot(ev.clientX - p0[0], ev.clientY - p0[1]) > 8) moved = true; });
      tap.addEventListener('click', function (ev) { ev.stopPropagation(); if (!moved) certOpen(R); });
      tap.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); certOpen(R); } });
      ['touchstart', 'touchend', 'touchcancel', 'mousedown'].forEach(function (t) { tap.addEventListener(t, function (ev) { ev.stopPropagation(); }, { passive: true }); });
    }
    /* 통계 장: 화면을 넘치면 그림만 줄이고(글은 그대로), 그래도 넘치면 통째로 조금 줄임 — 스크롤 없음 */
    var fit = function () {
      if (IB.statCards && IB.statCards.fitBig) try { IB.statCards.fitBig(stage); } catch (x) {}
      els.forEach(function (sl) {
        var card = sl.querySelector('.st-card'); if (!card) return;
        var G = [].filter.call(card.children, function (x) { return x.matches('.vz,.rec,.bat,.op-chat'); });
        card.style.transform = ''; card.style.marginBottom = ''; G.forEach(function (g) { g.style.transform = ''; g.style.marginBottom = ''; });
        var cs = getComputedStyle(sl), q = sl.querySelector('.sl-q'), avail = sl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - (q ? q.offsetHeight + 24 : 0);
        var over = card.scrollHeight - avail; if (over <= 0) return;
        var gh = 0; G.forEach(function (g) { gh += g.offsetHeight; });
        if (gh > 0) { var s = Math.max(.45, (gh - over) / gh); G.forEach(function (g) { var H = g.offsetHeight; g.style.transformOrigin = '50% 0'; g.style.transform = 'scale(' + s.toFixed(3) + ')'; g.style.marginBottom = (-(1 - s) * H) + 'px'; }); }
        var h2 = card.scrollHeight; if (h2 > avail) { var z = avail / h2; card.style.transformOrigin = '50% 0'; card.style.transform = 'scale(' + z.toFixed(3) + ')'; card.style.marginBottom = (-(1 - z) * h2) + 'px'; }
      });
    };
    story.hidden = false; fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); addEventListener('resize', fit);
    var show = function (k) {
      i = Math.max(0, Math.min(n - 1, k)); ms = 0;
      els.forEach(function (x, j) { x.classList.toggle('on', j === i); x.inert = j !== i; });
      els.forEach(function (x, j) { var c = x.querySelector('.st-card'); if (c) c.classList.toggle('in', j === i); });
      bars.forEach(function (b, j) { b.firstChild.style.transform = 'scaleX(' + (j < i ? 1 : 0) + ')'; });
      document.documentElement.dataset.cp = els[i].className.match(/t-(\w+)/)[1];
      $('cpPrev').disabled = i === 0; $('cpNext').disabled = i === n - 1;
    };
    var dur = function () { return i === n - 1 ? 0 : i === 0 ? 3200 : els[i].classList.contains('sl-drum') ? 1800 : 4500; /* 자동 넘김 30% 빠르게 (Hans 12-25) */ };
    (function loop(now) {
      requestAnimationFrame(loop);
      var dt = last ? Math.min(100, now - last) : 0; last = now;
      if (reduce || hold || paused || document.hidden || story.hidden || document.querySelector('.cp-view')) return; var d = dur(); if (!d) return;
      ms += dt; bars[i].firstChild.style.transform = 'scaleX(' + Math.min(1, ms / d) + ')';
      if (ms >= d) show(i + 1);
    })(0);
    stage.addEventListener('click', function (ev) { if (ev.target.closest('a,button')) return; var r = stage.getBoundingClientRect(); show(i + ((ev.clientX - r.left) < r.width * .3 ? -1 : 1)); });
    /* 잠깐 멈춤 버튼: 자동 넘김만 멈춤(직접 넘기기는 그대로) */
    var paused = false, pb = $('cpPause');
    if (pb) { pb.hidden = !!reduce; pb.onclick = function () { paused = !paused; pb.classList.toggle('on', paused); pb.setAttribute('aria-pressed', paused); pb.setAttribute('aria-label', paused ? '자동 넘김 다시 시작' : '자동 넘김 멈춤'); }; }
    var x0 = null;
    stage.addEventListener('touchstart', function (ev) { hold = true; x0 = ev.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (ev) { hold = false; if (x0 == null) return; var dx = ev.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) { ev.preventDefault(); show(i + (dx < 0 ? 1 : -1)); } });
    stage.addEventListener('touchcancel', function () { hold = false; x0 = null; }, { passive: true });
    stage.addEventListener('mousedown', function () { hold = true; }); addEventListener('mouseup', function () { hold = false; });
    $('cpPrev').onclick = function () { show(i - 1); }; $('cpNext').onclick = function () { show(i + 1); };
    addEventListener('keydown', function (ev) { if (story.hidden) return; if (ev.key === 'ArrowRight' || ev.key === ' ') { ev.preventDefault(); show(i + 1); } else if (ev.key === 'ArrowLeft') show(i - 1); });
    /* 공유 주소는 미리 압축해 둠(짧게): #s=c + deflate. 압축을 못 하는 브라우저는 예전 모양 그대로 */
    var shareUrl = '', shortUrl = ''; if (mode !== 'shared') zip(R).then(function (z) { if (z) shareUrl = location.origin + location.pathname + '#s=c' + z; });
    var sh = $('cpShare');
    if (sh) sh.onclick = function () {
      var title = R.names[0] + ' ♥ ' + R.names[1] + ' · 우리 연애 결산', base = location.origin + location.pathname, long = shareUrl || base + '#s=' + pack(JSON.parse(JSON.stringify(R)));
      var done = function (how) { if (window.ibTrack) ibTrack('couple_share', { how: how }); };
      var send = function (url) {
        if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share({ url: url, title: title }).then(function () { done('shared'); }, function () {});
        if (navigator.clipboard) return navigator.clipboard.writeText(url).then(function () { toast('링크를 복사했어요'); done('copied'); }, function () { toast('링크를 복사하지 못했어요'); });
        toast('이 브라우저에서는 공유할 수 없어요');
      };
      /* 짧은 주소(couple.html#18자)로: 서버에는 암호문만 가고 여는 열쇠는 주소에만. 서버가 답하지 않으면 긴 주소(약 1,000자) 그대로 */
      if (shortUrl) { send(shortUrl); return; }
      var z = /#s=c(.+)$/.exec(long);
      if (!z || !IB.shortenLink) { send(long); return; }
      sh.disabled = true;
      IB.shortenLink(base + '#k' + z[1]).then(function (u) { var h = /#([A-Za-z0-9]{18})$/.exec(u); if (!h) throw 0; shortUrl = base + '#' + h[1]; return shortUrl; }).catch(function () { return long; }).then(function (u) { sh.disabled = false; return send(u); });
    };
    home.hidden = true; load.hidden = true; story.hidden = false; document.documentElement.classList.add('cp-on'); show(0);
    if (window.ibTrack) ibTrack('couple_view', { mode: mode });
  }
  function fail(msg, link, label) {
    home.hidden = true; story.hidden = true; load.hidden = false; load.classList.add('err');
    load.innerHTML = '<p class="ld-t">' + e(msg) + '</p>' + (link ? '<a class="cp-btn go" href="' + link + '">' + e(label) + '</a>' : '') + '<a class="cp-link" href="couple.html">커플 모드 처음으로</a>';
  }
  var WHY = { many: ['커플 모드는 둘만의 대화용이에요. 이 대화는 단톡방으로 볼 수 있어요.', 'stats.html?room=upload', '단톡방 결산으로 보기'], few: ['한 사람의 메시지만 있어요. 둘이 나눈 대화를 올려 주세요.'], short: ['대화가 너무 짧아요. 메시지가 30개는 넘어야 해요.'] };
  /* 계산은 일꾼(couple-worker.js)에서: 커플 숫자 + 기존 통계 카드. 일꾼을 못 쓰면 커플 숫자만 이 화면에서 */
  function run(mode) {
    var since = null, t0 = Date.now(), R = null, shown = false; try { since = mode === 'upload' ? sessionStorage.getItem(SINCE) : null; } catch (x) {}
    if (mode === 'sample') since = '2026-01-05';
    var go = function (cards) { if (shown || !R) return; shown = true; setTimeout(function () { play(R, mode, cards || []); }, Math.max(0, 1300 - (Date.now() - t0))); };
    var noRaw = function () { fail('대화를 다시 올려 주세요. 올린 대화는 이 브라우저에 하루만 남아요.'); };
    var local = function () { (mode === 'sample' ? Promise.resolve({ raw: CoupleStats.sample() }) : IB.readSession()).then(function (row) { if (!row || !row.raw) throw 0; R = CoupleStats.compute(row.raw, { since: since }); if (R.error) { var w = WHY[R.error] || WHY.short; fail(w[0], w[1], w[2]); } else go([]); }).catch(noRaw); };
    try {
      var wk = new Worker('assets/js/couple/couple-worker.js?v=6e6acffb'), tm = setTimeout(function () { go([]); }, 12000);
      wk.onerror = function () { clearTimeout(tm); wk.terminate(); if (R) go([]); else local(); };
      wk.onmessage = function (m) {
        var d = m.data;
        if (d.error) { clearTimeout(tm); wk.terminate(); if (d.error === 'noraw') noRaw(); else if (R) go([]); else local(); return; }
        if (d.couple) { if (d.couple.error) { clearTimeout(tm); wk.terminate(); var w = WHY[d.couple.error] || WHY.short; fail(w[0], w[1], w[2]); return; } R = d.couple; }
        if (d.done) { clearTimeout(tm); wk.terminate(); go(d.cards); }
      };
      wk.postMessage({ key: mode, session: mode === 'upload' ? IB.sessionId() : null, since: since, now: Date.now() });
    } catch (x) { local(); }
  }

  /* ── 어느 화면으로 시작할지 ── */
  /* 짧은 공유 주소(#18자): 서버에서 암호문을 받아 이 브라우저에서 풂 */
  if (IB.isShortHash && /^#[A-Za-z0-9]{18}$/.test(location.hash)) {
    home.hidden = true; load.hidden = false;
    IB.resolveShortLink(location.hash).then(function (f) { if (!/^#k/.test(f)) throw 0; return unzip(f.slice(2)); }).then(function (shared) { if (!shared || !shared.names || !shared.titles) throw 0; play(shared, 'shared'); }).catch(function () { fail('링크를 열 수 없어요. 주소가 잘렸거나 기한이 지났을 수 있어요.'); });
    return;
  }
  if (hash) {
    var open = function (shared) { if (!shared || !shared.names || !shared.titles) throw 0; home.hidden = true; play(shared, 'shared'); }, bad = function () { fail('링크가 올바르지 않아요.'); };
    if (hash[1].charAt(0) === 'c' && typeof DecompressionStream === 'function') { home.hidden = true; load.hidden = false; unzip(hash[1].slice(1)).then(open).catch(function () { try { open(unpack(hash[1])); } catch (x) { bad(); } }); }
    else { try { open(unpack(hash[1])); } catch (x) { bad(); } }
    return;
  }
  if (room === 'sample') { home.hidden = true; load.hidden = false; run('sample'); return; }
  if (room === 'upload') {
    home.hidden = true; load.hidden = false;
    run('upload');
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

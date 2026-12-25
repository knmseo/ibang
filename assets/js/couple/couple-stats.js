/* 커플 모드 계산 (Hans 12-24 요청). 둘만의 대화에서 숫자만 셈: 대화 원문은 결과에 담지 않음(애칭 낱말만).
   chat = ChatParser 결과 { people:[이름], msgs:[{a:사람 번호, t:2026-01-01부터 분, type, text}] }.
   엔진(assets/js/engine)과 따로 돌아감 — 방 이름 · 칭호 · 시상식 계산은 건드리지 않음. */
(function (root) {
  'use strict';
  var DAY = 1440, BASE = Date.UTC(2026, 0, 1);
  var RX = {
    love: /사랑해|사랑행|사랑한|싸랑해|샤랑해|알라뷰|love\s?(?:you|u)\b/i,
    miss: /보고\s?싶|보구\s?싶|보고파|보고픔|miss\s?(?:you|u)\b/i,
    sorry: /미안|죄송|쏘리|sorry/i,
    laugh: /ㅋ{2,}|ㅎ{2,}/,
    night: /잘\s?자|굿나잇|굿밤|good\s?night/i,
    morning: /굿모닝|좋은\s?아침|잘\s?잤|good\s?morning/i,
    heart: /[\u2661\u2665\u2764]|\u{1F493}|[\u{1F495}-\u{1F49F}]|[\u{1F9E1}\u{1FA77}\u{1F90D}\u{1F90E}\u{1FAF6}\u{1F970}\u{1F618}\u{1F60D}]/gu
  };
  /* 애칭: 낱말 목록에 있는 것만 셈. '자기'는 '자기 전에'와 헷갈려서 부르는 꼴만 */
  var CALL = function (w) { return new RegExp('(?:^|\\s)(?:우리 ?(?:' + w + ')|(?:' + w + ')(?:야|얌|양|아)(?=[\\s~!?.,ㅠㅜㅎㅋ♥❤]|$))|^(?:' + w + ')[~!?.,ㅠㅜㅎㅋ♥❤\\s]*$'); }; /* '애기다 · 애기 이메일' 같은 그냥 낱말은 빼고, 부르는 꼴(우리 애기 · 애기야 · 애기!)만 */
  var PET = [['자기', /(?:^|\s)(?:(?:자기|쟈기)(?:야|얌|양)|자갸|(?:자기|쟈기)(?=[~!?.,ㅠㅜㅎㅋ♥❤]|$))/], ['여보', CALL('여보')], ['애기', CALL('애기|애긔')], ['아가', /(?:^|\s)아가(?:야)?(?=[\s~!?.,]|$)/], ['내꺼', /내꺼|내 ?거야/],
    ['공주', CALL('공주|공주님')], ['왕자', CALL('왕자|왕자님')], ['허니', /허니|honey/i], ['베이비', /베이비|baby|babe/i], ['오빠', /오빠/], ['누나', /누나/], ['내사랑', /내 ?사랑/], ['이쁜이', /이쁜이|예쁜이/], ['귀요미', CALL('귀요미')], ['바보', CALL('바보')]];
  var two = function () { return [0, 0]; };
  var median = function (a) { if (!a.length) return null; a = a.slice().sort(function (x, y) { return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  var dateOf = function (day) { var d = new Date(BASE + day * 864e5); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCDay()]; };

  function compute(chat, opt) {
    opt = opt || {};
    var msgs = (chat && chat.msgs || []).filter(function (m) { return m && m.a != null && m.t != null; }).slice().sort(function (x, y) { return x.t - y.t; });
    var seen = {}, order = [];
    msgs.forEach(function (m) { if (!seen[m.a]) { seen[m.a] = 0; order.push(m.a); } seen[m.a]++; });
    if (order.length !== 2) return { error: order.length < 2 ? 'few' : 'many', people: order.length };
    if (msgs.length < 30) return { error: 'short', people: 2 };
    var ix = {}; ix[order[0]] = 0; ix[order[1]] = 1;
    var names = [String(chat.people[order[0]] || '나'), String(chat.people[order[1]] || '너')];
    var R = { names: names, total: msgs.length, per: two(), starts: two(), love: two(), miss: two(), sorry: two(), laugh: two(), hearts: two(), late: two(), gn: two(), gm: two(), photos: two() };
    var reply = [[], []], days = {}, hours = new Array(24).fill(0), pet = [{}, {}], petF = [{}, {}], prev = null;
    msgs.forEach(function (m) {
      var i = ix[m.a], day = Math.floor(m.t / DAY), h = Math.floor((m.t % DAY) / 60), tx = m.type === 'text' ? String(m.text || '') : '';
      R.per[i]++; days[day] = (days[day] || 0) + 1; hours[h]++;
      if (m.type === 'photo') R.photos[i]++;
      if (h < 5) R.late[i]++;
      if (!prev || m.t - prev.t >= 360) R.starts[i]++;
      else if (prev.a !== m.a) reply[i].push(m.t - prev.t);
      if (tx) {
        if (RX.love.test(tx)) R.love[i]++;
        if (RX.miss.test(tx)) R.miss[i]++;
        if (RX.sorry.test(tx)) R.sorry[i]++;
        if (RX.laugh.test(tx)) R.laugh[i]++;
        if (RX.night.test(tx)) R.gn[i]++;
        if (RX.morning.test(tx)) R.gm[i]++;
        var hm = tx.match(RX.heart); if (hm) R.hearts[i] += hm.length;
        for (var k = 0; k < PET.length; k++) if (PET[k][1].test(tx)) { var pw = PET[k][0]; pet[i][pw] = (pet[i][pw] || 0) + 1; if (petF[i][pw] == null) petF[i][pw] = m.t; }
      }
      prev = m;
    });
    R.reply = [median(reply[0]), median(reply[1])];
    /* 날: 대화한 날 수, 가장 길게 이어진 날, 가장 많이 떠든 날 */
    var ds = Object.keys(days).map(Number).sort(function (x, y) { return x - y; }), best = 1, run = 1, top = ds[0];
    for (var d = 1; d < ds.length; d++) { run = ds[d] === ds[d - 1] + 1 ? run + 1 : 1; if (run > best) best = run; }
    ds.forEach(function (x) { if (days[x] > days[top]) top = x; });
    R.days = ds.length; R.span = ds[ds.length - 1] - ds[0] + 1; R.streak = best; R.perDay = Math.round(R.total / Math.max(1, R.days));
    R.first = dateOf(ds[0]); R.busy = { date: dateOf(top), n: days[top] };
    var ph = 0; hours.forEach(function (v, h) { if (v > hours[ph]) ph = h; }); R.peakHour = ph; R.hours = hours;
    R.pet = pet.map(function (o) { var b = null; Object.keys(o).forEach(function (k) { if (o[k] >= 3 && (!b || o[k] > b[1])) b = [k, o[k]]; }); return b; });
    /* 애칭이 서로에게 옮는 모습 (Hans 12-25): 낱말마다 누가 먼저 불렀고, 상대가 며칠 뒤 따라 불렀는지. 둘이 합쳐 3번 이상인 것 가운데 많이 쓴 둘 */
    var pk = {}; [0, 1].forEach(function (i) { Object.keys(pet[i]).forEach(function (w) { pk[w] = 1; }); });
    R.pets = Object.keys(pk).map(function (w) {
      var n = [pet[0][w] || 0, pet[1][w] || 0], f = [petF[0][w], petF[1][w]], both = f[0] != null && f[1] != null, lead = !both ? (f[0] != null ? 0 : 1) : f[0] <= f[1] ? 0 : 1;
      return { w: w, n: n, lead: lead, gap: both ? Math.floor(f[1 - lead] / 1440) - Math.floor(f[lead] / 1440) : null };
    }).filter(function (x) { var t = x.n[0] + x.n[1]; return x.gap != null ? t >= 3 : t >= 5; }) /* 한 사람만 쓴 말은 5번 이상일 때만(남 얘기일 수 있음) */.sort(function (a, b) { return (b.gap != null) - (a.gap != null) || (b.n[0] + b.n[1]) - (a.n[0] + a.n[1]); }).slice(0, 2);
    /* 사귄 날(사용자가 적은 날짜)부터 며칠째 */
    if (opt.since && /^\d{4}-\d{2}-\d{2}$/.test(opt.since)) {
      var p = opt.since.split('-').map(Number), s = Date.UTC(p[0], p[1] - 1, p[2]), now = opt.now || Date.now(), today = new Date(now);
      var dd = Math.floor((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - s) / 864e5) + 1;
      if (dd >= 1 && dd < 40000) { R.dday = dd; R.since = opt.since; }
    }
    R.titles = titles(R); R.line = oneLine(R); R.type = type(R);
    return R;
  }

  /* 칭호: 상대보다 가장 두드러진 것 하나씩(겹치지 않게). 근거 숫자와 함께 */
  /* 우리 커플 MBTI (Hans 12-25): 진짜 MBTI가 아니라 대화 숫자 네 가지로 나눈 16가지 커플 유형.
     시간 N(밤)/D(낮) · 표현 S(달달)/C(담백) · 속도 F(칼답)/L(느긋) · 수다 T(수다)/Q(조용) */
  function type(R) {
    var cl = function (v) { return Math.max(.04, Math.min(.96, v)); }, hs = R.hours || [], nt = 0; for (var h = 0; h < 24; h++) if (h >= 22 || h < 5) nt += hs[h] || 0;
    var night = R.total ? nt / R.total : 0, sweet = (R.love[0] + R.love[1] + R.miss[0] + R.miss[1] + R.hearts[0] + R.hearts[1]) / Math.max(1, R.total) * 1000;
    var rp = R.reply[0] != null && R.reply[1] != null ? (R.reply[0] + R.reply[1]) / 2 : 3;
    var ax = [
      { k: '시간', a: ['N', '밤'], b: ['D', '낮'], v: cl(night / .6) },
      { k: '표현', a: ['S', '달달'], b: ['C', '담백'], v: cl(sweet / 16) },
      { k: '속도', a: ['F', '칼답'], b: ['L', '느긋'], v: cl(1 - rp / 4) },
      { k: '수다', a: ['T', '수다'], b: ['Q', '조용'], v: cl(R.perDay / 100) }
    ], on = ax.map(function (x) { return x.v >= .5; }), code = ax.map(function (x, i) { return (on[i] ? x.a : x.b)[0]; }).join('');
    var name = (on[0] ? (on[1] ? '새벽 꿀단지' : '심야 절친') : (on[1] ? '햇살 솜사탕' : '한낮 단짝')) + ' 커플';
    var sub = on[2] ? (on[3] ? '보내자마자 답이 오는 수다 핑퐁형' : '짧고 빠르게 통하는 핑퐁형') : (on[3] ? '느긋하게 길게 떠드는 장거리형' : '말 안 해도 아는 이심전심형');
    return { code: code, name: name, sub: sub, axes: ax.map(function (x, i) { return { k: x.k, a: x.a[1], b: x.b[1], v: Math.round(x.v * 100), on: on[i] ? 0 : 1 }; }) };
  }
  function titles(R) {
    var cand = function (i) {
      var o = 1 - i, c = [], share = function (a) { var s = a[0] + a[1]; return s ? a[i] / s : 0; };
      var add = function (key, title, min, sc, why) { if (sc > .5 && min) c.push({ key: key, title: title, score: sc, why: why }); };
      add('starts', '선톡 장인', R.starts[0] + R.starts[1] >= 10, share(R.starts), '먼저 건 대화 ' + R.starts[i] + '번');
      add('love', '사랑해 자판기', R.love[0] + R.love[1] >= 8, share(R.love), '사랑해 ' + R.love[i] + '번');
      add('miss', '보고싶어 앓이 중', R.miss[0] + R.miss[1] >= 8, share(R.miss), '보고싶어 ' + R.miss[i] + '번');
      add('hearts', '하트 폭격기', R.hearts[0] + R.hearts[1] >= 20, share(R.hearts), '하트 ' + R.hearts[i] + '개');
      add('late', '새벽 3시의 낭만파', R.late[0] + R.late[1] >= 20, share(R.late), '새벽 메시지 ' + R.late[i] + '개');
      add('laugh', '웃음 버튼 고장난 사람', R.laugh[0] + R.laugh[1] >= 30, share(R.laugh), '웃은 메시지 ' + R.laugh[i] + '개');
      add('gn', '잘 자 안 하면 못 자는 사람', R.gn[0] + R.gn[1] >= 10, share(R.gn), '잘 자 ' + R.gn[i] + '번');
      add('photos', '남는 건 사진, 전속 찍사', R.photos[0] + R.photos[1] >= 30, share(R.photos) - .04, '사진 ' + R.photos[i] + '장');
      add('sorry', '미안해 스피드왕', R.sorry[0] + R.sorry[1] >= 8, share(R.sorry), '미안해 ' + R.sorry[i] + '번');
      if (R.reply[0] != null && R.reply[1] != null && R.reply[i] < R.reply[o]) c.push({ key: 'reply', title: '1초 칼답 대기조', score: .5 + Math.min(.4, (R.reply[o] - R.reply[i]) / Math.max(1, R.reply[o] + R.reply[i]) * .5 + .08), why: '답장 보통 ' + mins(R.reply[i]) });
      c.push(R.per[i] >= R.per[o] ? { key: 'talk', title: 'TMI 방출 담당', score: .5 + (share(R.per) - .5) * .6, why: '메시지 ' + R.per[i].toLocaleString('ko-KR') + '개' } : { key: 'listen', title: '들어 주기 장인', score: .501, why: '메시지 ' + R.per[i].toLocaleString('ko-KR') + '개' });
      return c.sort(function (a, b) { return b.score - a.score; });
    };
    var a = cand(0), b = cand(1), ta = a[0], tb = b.filter(function (x) { return x.key !== ta.key; })[0] || b[0];
    return [{ title: ta.title, why: ta.why }, { title: tb.title, why: tb.why }];
  }
  function mins(m) { return m < 1 ? '1분 안' : m < 60 ? Math.round(m) + '분' : Math.round(m / 60) + '시간'; }
  function oneLine(R) {
    if (R.streak >= 100) return R.streak + '일 동안 하루도 안 빠진 사이';
    if (R.perDay >= 300) return '하루 ' + R.perDay + '마디, 쉴 틈이 없는 사이';
    if (R.perDay >= 100) return '눈 뜨면 서로부터 찾는 사이';
    if (R.perDay >= 30) return '매일 안부가 궁금한 사이';
    return '말보다 마음이 먼저인 사이';
  }

  /* 예시 커플(지어낸 대화): 같은 씨앗이면 늘 같은 결과 */
  function sample() {
    var seed = 20261224, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
    var A = ['뭐해', '밥 먹었어?', '오늘 좀 피곤하다', '끝나고 전화할게', 'ㅋㅋㅋㅋㅋ', '진짜?', '보고싶어', '사랑해', '자기야', '오늘 뭐 먹지', '도착했어', '잘 자 ❤️', '굿모닝', '오늘 좀 늦을 것 같아', '주말에 어디 갈까', 'ㅋㅋㅋ 귀여워', '❤️❤️', '집 가는 중'],
      B = ['나 방금 끝났어', '아직 ㅠㅠ', '오빠는?', '웅웅', 'ㅋㅋㅋㅋㅋㅋ', '헐 대박', '나도 보고싶어', '사랑해 💕', '오빠 뭐해', '떡볶이 먹자', '조심히 와', '잘 자 내꿈 꿔 💕', '좋은 아침~', '괜찮아 ㅎㅎ', '바다 보러 가자', '아 진짜 ㅋㅋㅋ', '💕💕💕', '오빠 보고싶다'];
    var msgs = [];
    for (var day = 4; day < 357; day++) {
      if (rnd() < .04) continue;
      var n = 16 + Math.floor(rnd() * 44), t = day * DAY + 8 * 60 + Math.floor(rnd() * 300), who = rnd() < .62 ? 1 : 0;
      for (var k = 0; k < n; k++) {
        t += rnd() < .07 ? 90 + Math.floor(rnd() * 200) : (who ? Math.floor(rnd() * 3) : 1 + Math.floor(rnd() * 9));
        if (t >= (day + 1) * DAY + 150) break;
        msgs.push({ a: who, t: t, type: rnd() < .04 ? 'photo' : 'text', text: pick(who ? B : A) });
        if (rnd() < .68) who = 1 - who;
      }
      if (rnd() < .3) { var late = (day + 1) * DAY + 20 + Math.floor(rnd() * 100); msgs.push({ a: 1, t: late, type: 'text', text: '자?' }); msgs.push({ a: 0, t: late + 2, type: 'text', text: '아니 ㅋㅋㅋ 왜' }); msgs.push({ a: 1, t: late + 3, type: 'text', text: '그냥 보고싶어서 💕' }); }
    }
    return { room: { name: '도윤 · 서연' }, people: ['도윤', '서연'], msgs: msgs };
  }

  var api = { compute: compute, sample: sample, mins: mins };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CoupleStats = api;
})(typeof self !== 'undefined' ? self : this);

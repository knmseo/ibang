/* 통계 카드 한 줄 (Hans 12-22): 숫자가 말하지 않는 '주장' 한 줄 + 아래 작은 '근거' 줄.
   - 주장 줄에는 숫자를 넣지 않음. 숫자는 근거 줄에만. 수치 읽기 금지.
   - 장난 종류 5가지: 판정 · 법칙 · 의인화 · 이유 · 인용. 한 방에서 같은 종류는 4번까지(판정은 7번).
   - 겹침 장부(방 하나): 주제 태그 · 인용한 말은 한 번, 사람 이름이 든 줄은 3줄까지, '역할' 줄(두 사람 짝)은 1줄,
     시상식(방장 · 듀오)과 같은 사람 · 같은 짝은 피함. 카드에 이미 크게 나온 말은 인용하지 않음.
   - 조건이 맞는 패턴이 없으면 그 카드는 한 줄 없음.
   - 인용이 든 줄(local)은 이 기기 화면에서만: 스냅숏에 넣지 않고 사진 저장에서도 빠짐.
   패턴 목록 · 근거: 프로젝트 문서 ibangmwoya-stat-quips.md. 문장을 더하려면 이 파일의 P만 고치면 됨 */
(function (root) {
  'use strict';
  const BASE = Date.UTC(2026, 0, 1), DAY = 1440;
  const STOP = new Set(('사람 시간 생각 이제 그때 이번 다음 하나 정도 누가 뭔가 거의 계속 그래도 그래 아니고 다시 먼저 이따 얘들아 너무 약간 같이 저도 갑자기 아하 질문 ' +
    '그냥 근데 그리고 그래서 진짜 아니 나는 내가 너가 제가 이거 저거 그거 하는 있어 없어 것도 같아 오늘 내일 어제 나도 너도 그럼 그니까 그러면 지금 일단 혹시 아니면 우리 너는 니가 ' +
    '해서 하고 해야 그게 이게 저게 많이 완전 존나 무슨 어떻게 이렇게 그렇게 다들 그건 이건 아직 그런 이런 저런 근데요 네네 아니야 맞아 뭐야 뭐임 the and you for that this with are was have').split(' '));
  const MEET = /(보자|만나자|모이자|볼까|만날래|언제 ?봐|한번 ?봐|밥 ?먹자|놀자|会おう|会お|集まろ|遊ぼ|飲み行こ|ご飯行こ|いつ空いてる)/u, ARRIVE = /(도착|다 ?왔|어디야|어디임|어디얌|입구|출구|앞이야|앞임|가는 ?중|출발함|출발했|着いた|もう着く|今どこ|どこいる|改札|出口|向かってる|遅れる)/u;
  const SETTLE = /(정산|입금|송금|계좌|[nN엔]빵|인당|원씩|보내줘|割り勘|精算|送金|振込|PayPay|一人|円ずつ)/u, EXAM = /(시험|과제|마감|수행|중간고사|기말|試験|テスト|課題|締め切り|締切|レポート)/u;
  const EMO = /^(시발|씨발|개꿀|잘자|히히|에바|레전드|미쳤다|미쳤네|배고파|피곤해?|졸려|힘들어?|미치겠다|짜증|귀찮아?|싫어|좋아|대박|헐|개웃기네|살려줘|집가고싶다|자고싶다|시험|과제)$/u;
  const FILL = new Set('진짜로 정말로 그래서 근데 아닌가 저기 그니까 아니 그럼 그리고 그래 근데요 아 어 음 엥 와 오 올 왜 뭐 걍 일단 혹시 우리 나 너 그거 이거 저거 그게 이게 야'.split(' '));
  const REACT = new Set('ㅇㅇ ㅇㅋ 응 어 헐 ㄹㅇ 오 그래 굿 넹 넵 네 아하 ㅇㅎ 웅 엉 ㄱㄱ ㄴㄴ 오키 ㅇㅈ 와 ㅎㅇ 음 흠 엥 왜 ? ?? ㅋ ㅋㅋ ㅋㅋㅋ ㅋㅋㅋㅋ ㅋㅋㅋㅋㅋ 아 ㄷㄷ'.split(' '));
  const QPick = () => (typeof module !== 'undefined' && module.exports ? require('../engine/quote-pick.js') : (typeof self !== 'undefined' ? self : globalThis).QuotePick);
  /* 일본어 방 (Hans 12-24): 웃음 · 울음 · 낱말은 phrases.js가 방 언어로 */
  const Ph = () => (typeof module !== 'undefined' && module.exports ? require('../engine/phrases.js') : (typeof self !== 'undefined' ? self : globalThis).Phrases);
  const len = s => Array.from(String(s || '').replace(/\s/gu, '')).length;
  const hang = s => (String(s).match(/[가-힣\u3041-\u3096\u30a1-\u30fa\u4e00-\u9fff]/gu) || []).length;
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const median = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const most = map => { let k = null, v = -1; for (const [a, b] of map) if (b > v) { k = a; v = b; } return [k, v]; };
  const inc = (map, k, v = 1) => map.set(k, (map.get(k) || 0) + v);
  const info = d => { const x = new Date(BASE + d * 86400000); return { mo: x.getUTCMonth() + 1, wd: (x.getUTCDay() + 6) % 7 }; }; /* wd: 월=0 */

  function okq(s, mx = 12) { return !!s && len(s) >= 1 && Array.from(s).length <= mx && !/^[ㅋㅎ?!.~ㅠㅜ\s@]+$/u.test(s) && !Ph().onlyLaugh(s) && !/@|http/u.test(s); }
  function meaningful(s, f, mx = 10) {
    if (!okq(s, mx) || FILL.has(s) || /\d{1,2}[:시]/u.test(s) || /(그래서|근데|는데|인데|하고|해서|니까|아닌가|거든)$/u.test(s)) return false;
    if (f.names.some(p => p.length >= 2 && s.includes(p.slice(-2)))) return false; /* 이름 부르기는 인용하지 않음 */
    return hang(s) >= 3 || (f.txtc.get(s) || 0) >= 3 || /(안녕|ㅎㅇ|하이|헤이|반가|부활|살아|뭐함|머함|뭐해|모해)/u.test(s);
  }
  const react = s => !!s && REACT.has(s.trim());
  /* 받침에 맞는 조사: J(이름,'이','가') */
  function J(w, a, b) { const c = String(w).replace(/\s*[(\[][^)\]]*[)\]]\s*$/u, '').slice(-1).charCodeAt(0); /* '김서진(111)' → '진' */ if (c < 0xAC00 || c > 0xD7A3) return a + '(' + b + ')'; return (c - 0xAC00) % 28 ? a : b; }
  const hm = m => { m = Math.round(m); return m < 60 ? m + '분' : Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : ''); };
  const pc = (v, d = 0) => (v * 100).toFixed(d) + '%';

  function feats(chat, opts = {}) {
    Ph().setLang(Ph().chatLang(chat));
    const P = chat.people, N = P.length, M = chat.msgs, n = M.length;
    if (n < 200 || N < 2) return null;
    const pm = Array(N).fill(0), pcs = Array(N).fill(0), kk = Array(N).fill(0), eng = Array(N).fill(0), joker = Array(N).fill(0), starts = Array(N).fill(0), responder = Array(N).fill(0);
    const hours = Array(24).fill(0), days = new Map(), dchars = new Map(), months = new Map(), words = new Map(), nightWords = new Map(), firstUse = new Map(), wordsBy = new Map(), dwords = new Map();
    const meetSay = Array(N).fill(0), arrive = new Map(), settle = Array(N).fill(0), settleIdx = [], txtc = new Map(), startOpen = P.map(() => new Map());
    const weekMsgs = new Map(), weekLaugh = new Map(), examWeeks = new Map(), repBy = P.map(() => []);
    const rep = [], repNight = [], repDay = [], repWe = [], repWd = [];
    const names = P.map(p => String(p).normalize('NFC').toLowerCase());
    const photo = Array(N).fill(0); let long = 0, ses = { s: 0, who: new Set() }, bestSes = null;
    let text = 0, short = 0, laughMsg = 0, cry = 0, night = 0, laughNight = 0, day = 0, laughDay = 0, echo = 0, longest = null, run = [null, 0, 0], best = [null, 0, 0];
    let nstarts = 0, unanswered = 0, startNight = 0, totalChars = 0;
    for (let i = 0; i < n; i++) {
      const m = M[i], a = m.a, t = m.t, d = Math.floor(t / DAY), h = Math.floor((t % DAY) / 60), di = info(d), wk = Math.floor(d / 7);
      const s = m.type === 'text' ? String(m.text || '') : '', L = len(s);
      if (m.type === 'photo') photo[a] += Number.isInteger(m.photoCount) ? m.photoCount : 1;
      if (i && t - M[i - 1].t > 10) { const sp = M[i - 1].t - M[ses.s].t; if (!bestSes || sp > bestSes.min) bestSes = { min: sp, n: i - ses.s, h: Math.floor((M[ses.s].t % DAY) / 60), who: ses.who.size }; ses = { s: i, who: new Set() }; }
      ses.who.add(a);
      pm[a]++; hours[h]++; inc(days, d); inc(months, di.mo); inc(weekMsgs, wk);
      if (h < 5) night++; else if (h >= 9 && h < 18) day++;
      if (m.type === 'text') {
        text++; pcs[a] += L; totalChars += L; inc(dchars, d, L);
        if (L <= 2) short++; else if (L >= 60) long++;
        const k = Ph().laughN(s), isl = Ph().lang() === 'ja' ? k >= 1 : k >= 2; kk[a] += k;
        if (isl) { laughMsg++; inc(weekLaugh, wk); if (h < 5) laughNight++; else if (h >= 9 && h < 18) laughDay++; }
        if (Ph().hasSad(s)) cry++;
        eng[a] += (s.replace(/https?:\/\/\S+/gu, '').replace(Ph().lang() === 'ja' ? /(?<![A-Za-z])[wW]+(?![A-Za-z])/g : /$^/, '').match(/[A-Za-z]/g) || []).length;
        if (EXAM.test(s)) inc(examWeeks, wk);
        if (L <= 10) inc(txtc, s.trim());
        for (const w of Ph().lang() === 'ja' ? Ph().words(s.toLowerCase()) : s.toLowerCase().match(/[가-힣A-Za-z]{2,}/gu) || []) {
          if (STOP.has(w) || Ph().jaStop.has(w) || names.some(p => p.includes(w) || (p.length >= 2 && w.startsWith(p.slice(-2))))) continue;
          inc(words, w); if (!wordsBy.has(w)) wordsBy.set(w, new Map()); inc(wordsBy.get(w), a);
          if (!dwords.has(d)) dwords.set(d, new Map()); inc(dwords.get(d), w);
          if (h < 5) inc(nightWords, w); if (!firstUse.has(w)) firstUse.set(w, a);
        }
        if (MEET.test(s)) meetSay[a]++;
        if (ARRIVE.test(s)) inc(arrive, d);
        if (SETTLE.test(s)) { settle[a]++; settleIdx.push(i); }
        if (!longest || L > longest.L) longest = { L, a, t, i };
      }
      if (run[0] === a && i && t - M[i - 1].t < 10) run = [a, run[1] + 1, run[2]]; else run = [a, 1, t];
      if (run[1] > best[1]) best = run;
      if (i) {
        const p = M[i - 1], gap = t - p.t;
        if (p.a !== a && gap < 360) {
          rep.push(gap); repBy[a].push(gap);
          if (h < 5) repNight.push(gap); else if (h >= 9 && h < 18) repDay.push(gap);
          (di.wd >= 5 ? repWe : repWd).push(gap);
        }
        if (p.a !== a && gap <= 2 && (Ph().lang() === 'ja' ? Ph().hasLaugh(s) : /ㅋ{2,}/u.test(s)) && p.type === 'text' && !Ph().onlyLaugh(p.text || 'x') && !/^[ㅋㅎ\s]+$/u.test(p.text || 'x')) joker[p.a]++;
        if (s && p.type === 'text' && p.text === s && p.a !== a) echo++;
      }
      if (i === 0 || t - M[i - 1].t >= 180) {
        nstarts++; starts[a]++;
        const op = s.trim(); if (len(op) >= 1 && len(op) <= 8) inc(startOpen[a], op);
        if (h < 5 || h >= 23) startNight++;
        let got = null;
        for (let j = i + 1; j < Math.min(n, i + 40); j++) { if (M[j].t - t > 180) break; if (M[j].a !== a) { got = M[j].a; break; } }
        if (got == null) unanswered++; else responder[got]++;
      }
    }
    { const sp = M[n - 1].t - M[ses.s].t; if (!bestSes || sp > bestSes.min) bestSes = { min: sp, n: n - ses.s, h: Math.floor((M[ses.s].t % DAY) / 60), who: ses.who.size }; }
    if (!text) return null;
    const f = { N, n, P, txtc, names: names.map(p => p.replace(/\(.*?\)/gu, '').trim()) };
    const rank = [...Array(N).keys()].sort((x, y) => pm[y] - pm[x] || x - y), top = rank[0], sec = rank[1], low = rank[N - 1];
    const avg = pcs.map((c, i) => pm[i] ? c / pm[i] : 0);
    const meanIf = a => a.length >= 15 ? mean(a) : null;
    Object.assign(f, {
      top, top_share: pm[top] / n, top2_ratio: pm[top] / Math.max(1, pm[sec]), top2_gap: (pm[top] - pm[sec]) / n,
      low_avg_rank1: pm[low] >= 30 && [...Array(N).keys()].reduce((b, i) => (pm[i] >= 30 && avg[i] > avg[b] ? i : b), low) === low,
      short: short / text, top_avg: avg[top], room_avg: totalChars / text,
      night: night / n, morning: (hours[6] + hours[7] + hours[8]) / n, lunch: (hours[12] + hours[13]) / n,
      evening: hours.slice(18).reduce((x, y) => x + y, 0) / n, daytime: hours.slice(9, 18).reduce((x, y) => x + y, 0) / n,
      hour_even: -hours.reduce((s, x) => s + (x ? x / n * Math.log(x / n) : 0), 0) / Math.log(24),
      laugh: laughMsg / text, cry: cry / text,
      laugh_night_ratio: night > 50 && day > 50 && laughDay ? (laughNight / night) / (laughDay / day) : null,
      laugher: kk.indexOf(Math.max(...kk)), laugher_share: Math.max(...kk) / Math.max(1, kk.reduce((x, y) => x + y, 0)),
      joker: joker.some(Boolean) ? joker.indexOf(Math.max(...joker)) : null, joker_n: Math.max(...joker), joker_share: Math.max(...joker) / Math.max(1, joker.reduce((x, y) => x + y, 0)),
      starter: starts.indexOf(Math.max(...starts)), responder: responder.some(Boolean) ? responder.indexOf(Math.max(...responder)) : null,
      unanswered: unanswered / Math.max(1, nstarts), start_night: startNight / Math.max(1, nstarts),
      rep: meanIf(rep), rep_night: meanIf(repNight), rep_day: meanIf(repDay), rep_we: meanIf(repWe), rep_wd: meanIf(repWd), echo: echo / n
    });
    const [ow, owN] = most(startOpen[f.starter]);
    const photos = photo.reduce((x, y) => x + y, 0);
    Object.assign(f, { long: long / text, photos, photo_ratio: photos / n, photo_top: photo.indexOf(Math.max(...photo)), photo_share: photos ? Math.max(...photo) / photos : 0,
      ses_min: bestSes ? bestSes.min : 0, ses_n: bestSes ? bestSes.n : 0, ses_h: bestSes ? bestSes.h : 12, ses_who: bestSes ? bestSes.who : 0 });
    { /* 대화 여는 말: 5번 이상 쓴 말 중 인용 모델로 고름(자주 쓴 말일수록 가중치 큼) */
      const ops = [...startOpen[f.starter]].filter(([w, c]) => c >= 5 && !/^[ㅋㅎ?!.ㅠ]+$/u.test(w)).sort((x, y) => y[1] - x[1]).slice(0, 8), QP = QPick();
      const o = ops.length > 1 && QP ? QP.pick(ops.filter(([, c]) => c >= ops[0][1] * .3), { text: x => x[0], weight: x => Math.log(1 + x[1]), names: P }) || ops[0] : ops[0];
      f.open_word = o ? o[0] : null; f.open_word_n = o ? o[1] : owN;
    }
    const pr = repBy.map((r, i) => [meanIf(r), i]).filter(x => x[0] != null).sort((x, y) => x[0] - y[0]);
    if (pr.length >= 2) { f.fastest = pr[0][1]; f.fast_gap = (median(pr.map(x => x[0])) + .01) / (pr[0][0] + .01); } else { f.fastest = null; f.fast_gap = 0; }
    const wl = [...words].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).slice(0, 30);
    f.word = wl[0]?.[0] || null; f.word_n = wl[0]?.[1] || 0; f.word_emo = !!(f.word && EMO.test(f.word));
    f.late_word = ([...nightWords].sort((x, y) => y[1] - x[1]).find(([w, c]) => w !== f.word && c >= 8) || [])[0] || null;
    f.meme = null;
    for (const [w, c] of wl.slice(0, 15)) { const u = wordsBy.get(w), [sp] = most(u); if (c >= 30 && u.size >= 3 && firstUse.get(w) !== sp) { f.meme = [w, firstUse.get(w), sp]; break; } }
    const engSum = eng.reduce((x, y) => x + y, 0); f.eng_top = eng.indexOf(Math.max(...eng)); f.eng_share = Math.max(...eng) / Math.max(1, engSum); f.eng_total = engSum / Math.max(1, totalChars);
    const act = [...days.keys()].sort((x, y) => x - y), avgday = n / act.length, [pk] = most(dchars);
    f.active_days = act.length; f.span = act[act.length - 1] - act[0] + 1; f.avgday = avgday;
    f.peak_x = (days.get(pk) || 0) / avgday; f.after_ratio = (days.get(pk + 1) || 0) / avgday;
    const pkm = M.filter(m => Math.floor(m.t / DAY) === pk), hr = m => Math.floor((m.t % DAY) / 60);
    f.peak_night = pkm.filter(m => hr(m) < 5).length / pkm.length;
    f.peak_weekday_day = info(pk).wd < 5 && pkm.filter(m => hr(m) >= 9 && hr(m) < 18).length / pkm.length > .5;
    f.peak_word = ([...(dwords.get(pk) || [])].sort((x, y) => y[1] - x[1]).slice(0, 20).find(([w, c]) => c >= 5 && c / (words.get(w) + 1) > .4) || [])[0] || null;
    const [mh, mc] = most(months); f.month_hi = mh; f.month_share = mc / n;
    let gap = 0, gapDay = null; const br = new Map();
    const firstOn = dd => M.find(m => Math.floor(m.t / DAY) === dd);
    const revives = [];
    for (let i = 1; i < act.length; i++) { const g = act[i] - act[i - 1]; if (g > gap) { gap = g; gapDay = act[i]; } if (g >= 4) inc(br, firstOn(act[i]).a); if (g >= 30) { const bm = firstOn(act[i]); if (bm.type === 'text') revives.push({ gap: g, text: String(bm.text || '').trim() }); } }
    f.gap = gap;
    if (gapDay != null) { const bm = firstOn(gapDay); f.breaker_text = bm.type === 'text' ? String(bm.text || '').trim() : ''; f.comeback_x = days.get(gapDay) / avgday; }
    /* 30일 넘는 침묵을 깬 첫마디가 여럿이면 인용 모델로 고름(침묵이 길수록 가중치 큼). 고른 침묵 일수를 근거에 씀 */
    f.revive = null;
    { const ok = revives.filter(r => meaningful(r.text, f)), QP = QPick(); const r = ok.length > 1 && QP ? QP.pick(ok, { text: x => x.text, weight: x => Math.log(x.gap), names: P }) : ok[0]; if (r) f.revive = r; }
    const brTot = [...br.values()].reduce((x, y) => x + y, 0), [bw, bc] = most(br);
    f.breaker_fixed = brTot >= 4 && bc / brTot >= .6 ? [bw, bc] : null;
    let streak = 1, cur = 1; for (let i = 1; i < act.length; i++) { cur = act[i] - act[i - 1] === 1 ? cur + 1 : 1; if (cur > streak) streak = cur; }
    f.streak = streak; f.drip = act.length / f.span;
    const meetDays = [...arrive].filter(x => x[1] >= 2).map(x => x[0]);
    f.meet_say = meetSay.reduce((x, y) => x + y, 0); f.meet_days = meetDays.length;
    f.planner = meetSay.indexOf(Math.max(...meetSay)); f.planner_share = f.meet_say ? Math.max(...meetSay) / f.meet_say : 0;
    f.after_meet = meetDays.length >= 3 ? mean(meetDays.map(d => (days.get(d + 1) || 0) / avgday)) : null;
    f.settle_n = settle.reduce((x, y) => x + y, 0); f.settler = settle.indexOf(Math.max(...settle)); f.settler_share = f.settle_n ? Math.max(...settle) / f.settle_n : 0;
    const sr = [];
    for (const i of settleIdx) for (let j = i + 1; j < Math.min(n, i + 60); j++) if (M[j].a !== M[i].a) { sr.push(M[j].t - M[i].t); break; }
    f.settle_rep = sr.length >= 5 ? median(sr) : null;
    if (longest) {
      f.longest = longest.L; f.longest_hour = Math.floor((longest.t % DAY) / 60);
      let r = null; for (let j = longest.i + 1; j < Math.min(n, longest.i + 20); j++) if (M[j].a !== longest.a) { r = M[j]; break; }
      f.longest_reply = r && r.type === 'text' && len(r.text) <= 4 && r.t - longest.t < 120 ? String(r.text).trim() : null;
    }
    f.burster = best[0]; f.burst_n = best[1]; f.burst_hour = Math.floor((best[2] % DAY) / 60);
    const fm = M.find(m => m.type === 'text') || M[0]; f.first_text = fm.type === 'text' ? String(fm.text || '').trim() : ''; f.first_by = M[0].a;
    f.dplus = opts.dplus != null ? opts.dplus : f.span;
    f.per_day_now = M.filter(m => m.t / DAY >= act[act.length - 1] - 60).length / 61;
    const ew = [...examWeeks].filter(([w, c]) => c >= 3 && (weekMsgs.get(w) || 0) >= 30).map(x => x[0]), base = laughMsg / text;
    f.exam_vol = ew.length >= 2 ? mean(ew.map(w => weekMsgs.get(w))) / (n / weekMsgs.size) : null;
    f.exam_n = [...examWeeks.values()].reduce((x, y) => x + y, 0);
    f.exam_laugh = ew.length >= 2 && base ? mean(ew.map(w => (weekLaugh.get(w) || 0) / weekMsgs.get(w))) / base : null;
    f.ms = n >= 10000 ? 10000 : n >= 1000 ? 1000 : null;
    if (f.ms) { const m = M[f.ms - 1]; f.ms_text = m.type === 'text' ? String(m.text || '').trim() : ''; f.ms_by = m.a; }
    return f;
  }

  /* 패턴: card · id · kind(판정/법칙/의인화/이유/인용) · tags · cond · line · ev · who(이름이 든 사람) · q(인용 = 이 기기에서만) · role(두 사람 짝) */
  const P = [];
  const pat = (card, id, kind, tags, cond, line, ev, o = {}) => P.push({ card, id, kind, tags, cond, lines: Array.isArray(line) ? line : [line], ev, who: o.who || (() => []), q: !!o.q, role: !!o.role });
  const V = (...opts) => opts; /* 같은 패턴의 다른 말투. 더 많은 말투는 아래 MORE */
  const nm = (f, i) => f.P[i];
  pat('opening', 'op_first_vs_now', '판정', ['시작'], f => meaningful(f.first_text, f) && (hang(f.first_text) >= 3 || /(안녕|하이|헤이|반가)/u.test(f.first_text)) && f.per_day_now >= 20,
    f => `'${f.first_text}' 한마디가 이렇게 커질 줄 아무도 몰랐습니다.`, f => `첫 메시지 · 최근 하루 ${f.per_day_now.toFixed(0)}개`, { q: true });
  pat('opening', 'op_founder', '의인화', ['역할'], f => f.first_by !== f.top && f.N >= 3,
    f => `이 방의 창업자는 ${nm(f, f.first_by)}, 실소유주는 ${nm(f, f.top)}.`, () => '첫 메시지 · 메시지 1위', { who: f => [f.first_by, f.top], role: true });
  pat('opening', 'op_young_busy', '의인화', ['속도'], f => f.dplus < 120 && f.avgday >= 60,
    () => '신입인데 벌써 고인물 대우를 받는 방.', f => `생긴 지 ${f.dplus}일 · 하루 평균 ${f.avgday.toFixed(0)}개`);
  pat('total', 'tot_many_short', '판정', ['단답'], f => f.n >= 1500 && f.short >= .2,
    () => '말은 많은데 할 말은 없는 방. 그게 친구입니다.', f => `메시지 ${f.n.toLocaleString('ko-KR')}개 · 두 글자 이하 ${pc(f.short)}`);
  pat('total', 'tot_blog', '의인화', ['독점'], f => f.top_share >= .55 && f.N >= 3,
    f => `이 방은 사실상 ${nm(f, f.top)}의 개인 블로그에 댓글 기능이 달린 것.`, f => `1위 지분 ${pc(f.top_share)}`, { who: f => [f.top] });
  pat('total', 'tot_even', '판정', ['균형'], f => f.N >= 3 && f.top_share <= 1.3 / f.N,
    () => '이 방에는 깍두기가 없습니다. 드문 일입니다.', f => `1위 지분 ${pc(f.top_share)} (${f.N}명)`);
  pat('total', 'tot_month', '의인화', ['달'], f => f.month_share >= .45 && f.active_days >= 30,
    f => `이 방은 ${f.month_hi}월에 1년 치 수다를 선결제했습니다.`, f => `${f.month_hi}월 비중 ${pc(f.month_share)}`);
  pat('peakPeriod', 'pk_sage', '판정', ['여파'], f => f.peak_x >= 5 && f.after_ratio <= .3,
    () => '그날 다 쏟아내고 다음 날 다 같이 현자 타임.', f => `그날 평소의 ${f.peak_x.toFixed(0)}배 · 다음 날 평소의 ${pc(f.after_ratio)}`);
  pat('peakPeriod', 'pk_work', '판정', ['근무'], f => f.peak_weekday_day && f.peak_x >= 5,
    V(() => '이 방의 최고 기록은 평일 낮에 세워졌습니다. 다들 할 일은 있었을 텐데.', () => '이 방의 최고 기록은 수업 시간에 세워졌습니다. 선생님은 모릅니다.'), () => '최고 기록일: 평일 · 절반 이상 9–18시');
  pat('peakPeriod', 'pk_night', '판정', ['새벽'], f => f.peak_night >= .5,
    () => '역사는 밤에 쓰인다는 말, 이 방이 증명했습니다.', f => `최고 기록일의 ${pc(f.peak_night)}가 0–5시`);
  pat('peakPeriod', 'pk_word', '인용', ['그날말'], f => meaningful(f.peak_word, f, 8),
    f => `그날을 한 단어로: '${f.peak_word}'. 다들 압니다.`, () => '그날만 유독 많이 나온 말', { q: true });
  pat('peakPeriod', 'pk_library', '의인화', ['폭발'], f => f.peak_x >= 7, () => '평소엔 도서관, 그날만 클럽.', f => `그날 평소의 ${f.peak_x.toFixed(0)}배`);
  pat('laugh', 'lg_comedian', '의인화', ['역할'], f => f.joker != null && f.joker !== f.laugher && f.joker_n >= 25 && f.N >= 3 && f.joker_share >= .35 && f.laugher_share >= .35,
    V(f => `이 방엔 개그맨과 방청객이 따로 있습니다. 개그맨 ${nm(f, f.joker)}, 방청객 ${nm(f, f.laugher)}.`, f => `웃기는 건 ${nm(f, f.joker)}의 일, 웃어 주는 건 ${nm(f, f.laugher)}의 일. 분업이 확실합니다.`),
    () => '웃음을 부른 1위 · ㅋ 1위', { who: f => [f.joker, f.laugher], role: true });
  pat('laugh', 'lg_receipt', '이유', ['단답'], f => f.laugh >= .07 && f.short >= .2,
    () => "이 방에서 'ㅋㅋ'은 웃음이 아니라 '읽었음' 표시입니다.", f => `ㅋㅋ 메시지 ${pc(f.laugh)} · 두 글자 이하 ${pc(f.short)}`);
  pat('laugh', 'lg_night', '의인화', ['새벽'], f => (f.laugh_night_ratio || 0) >= 1.4, () => '이 방의 웃음 센서는 자정 넘어야 켜집니다.', f => `새벽 웃음이 낮의 ${f.laugh_night_ratio.toFixed(1)}배`);
  pat('laugh', 'lg_rare', '법칙', ['진지'], f => f.laugh <= .03, () => '이 방의 법칙: 여기서 한 번 웃기면 어디서든 웃길 수 있다.', f => `ㅋㅋ 메시지 ${pc(f.laugh, 1)}`);
  pat('laugh', 'lg_coaster', '의인화', ['감정'], f => f.cry >= .012 && f.laugh >= .05, () => '웃다가 울다가. 이 방은 감정 기복 체험관.', f => `ㅋㅋ ${pc(f.laugh)} · ㅠㅠ ${pc(f.cry, 1)}`);
  pat('talker', 'tk_driver', '의인화', ['역할'], f => f.starter !== f.top,
    f => `시동은 ${nm(f, f.starter)}, 운전은 ${nm(f, f.top)}.`, () => '대화 시작 1위 · 메시지 1위', { who: f => [f.starter, f.top], role: true });
  pat('talker', 'tk_freq', '이유', ['단답'], f => f.top_avg <= f.room_avg * .8, () => '1위의 비결은 길게 말하기가 아니라 자주 말하기.', f => `1위 평균 ${f.top_avg.toFixed(1)}자 · 방 평균 ${f.room_avg.toFixed(1)}자`);
  pat('talker', 'tk_thesis', '법칙', ['장문'], f => f.low_avg_rank1 && f.N >= 3, () => '이 방의 법칙: 말수 적은 사람이 한 번 쓰면 논문이 온다.', () => '메시지 꼴찌 = 평균 길이 1위');
  pat('talker', 'tk_solo', '판정', ['독주'], f => f.top2_ratio >= 1.7, () => '이 방의 2등은 결승선 근처에도 못 왔습니다.', f => `1위가 2위의 ${f.top2_ratio.toFixed(1)}배`);
  pat('talker', 'tk_close', '의인화', ['박빙'], f => f.top2_ratio <= 1.04, () => '1등과 2등은 내년에 리매치가 예정되어 있습니다.', f => `1·2위 차이 ${(f.top2_gap * 100).toFixed(1)}%p`);
  pat('replySpeed', 'rs_fast_short', '이유', ['단답'], f => f.rep != null && f.rep <= 5 && f.short >= .18, () => "답장이 빠른 이유: 할 말이 'ㅇㅇ'뿐이라서.", f => `평균 답장 ${hm(f.rep)} · 두 글자 이하 ${pc(f.short)}`);
  pat('replySpeed', 'rs_nightshift', '의인화', ['새벽'], f => f.rep_night && f.rep_day && f.rep_night * 2 <= f.rep_day && f.night >= .1, () => '이 방의 업무 시간은 새벽 1시부터입니다.', f => `새벽 답장 ${hm(f.rep_night)} · 낮 답장 ${hm(f.rep_day)}`);
  pat('replySpeed', 'rs_glued', '판정', ['사람:속도'], f => f.fastest != null && f.fast_gap >= 2,
    f => `${nm(f, f.fastest)}의 폰은 손에 붙어 있다는 소문이 사실이었습니다.`, f => `평균보다 ${f.fast_gap.toFixed(1)}배 빠른 답장`, { who: f => [f.fastest] });
  pat('replySpeed', 'rs_weekend', '의인화', ['주말'], f => f.rep_we && f.rep_wd && f.rep_we >= f.rep_wd * 1.5, () => '이 방은 주말에 정기 휴무입니다.', f => `주말 답장 ${hm(f.rep_we)} · 평일 ${hm(f.rep_wd)}`);
  pat('replySpeed', 'rs_aged', '판정', ['숙성'], f => f.rep >= 15, () => '이 방의 답장은 숙성 기간을 거쳐 출고됩니다.', f => `평균 답장 ${hm(f.rep)}`);
  pat('initiative', 'in_catch', '의인화', ['역할'], f => f.responder != null && f.responder !== f.starter && f.N >= 3,
    f => `던지는 ${nm(f, f.starter)}, 받는 ${nm(f, f.responder)}. 이 방은 캐치볼로 굴러갑니다.`, () => '대화 시작 1위 · 첫 답 1위', { who: f => [f.starter, f.responder], role: true });
  pat('initiative', 'in_bell', '인용', ['여는말'], f => meaningful(f.open_word, f, 8) && hang(f.open_word) >= 2,
    f => `'${f.open_word}'${J(f.open_word, '은', '는')} 이 방의 개점 종소리입니다.`, f => `이 말로 대화를 연 횟수 ${f.open_word_n}번`, { q: true });
  pat('initiative', 'in_echo', '법칙', ['읽씹'], f => f.unanswered >= .25, () => '이 방의 법칙: 네 번 말 걸면 한 번은 메아리만 돌아온다.', f => `답 없이 끝난 대화 시작 ${pc(f.unanswered)}`);
  pat('initiative', 'in_night', '판정', ['새벽'], f => f.start_night >= .25, () => '이 방의 하루는 남들이 잘 때 시작됩니다.', f => `대화 시작의 ${pc(f.start_night)}가 23–5시`);
  pat('hours', 'hr_counsel', '인용', ['새벽', '새벽말'], f => f.night >= .2 && meaningful(f.late_word, f, 8),
    f => `새벽의 이 방은 '${f.late_word}' 상담 센터로 바뀝니다.`, f => `0–5시 비중 ${pc(f.night)}`, { q: true });
  pat('hours', 'hr_lunch', '법칙', ['점심'], f => f.lunch >= .2,
    V(() => '이 방의 법칙: 밥은 따로 먹어도 점심시간 수다는 같이.', () => '이 방의 대목은 점심시간. 밥보다 단톡이 먼저입니다.'), f => `12–14시 비중 ${pc(f.lunch)}`);
  pat('hours', 'hr_family', '판정', ['저녁'], f => f.evening >= .45 && f.daytime <= .3, () => '낮에는 남남, 해 지면 가족.', f => `18–24시 ${pc(f.evening)} · 9–18시 ${pc(f.daytime)}`);
  pat('hours', 'hr_24', '의인화', ['상시'], f => f.hour_even >= .87, () => '이 방은 24시간 영업 중. 사장님은 안 주무십니다.', () => '시간대별 메시지가 고르게 퍼짐');
  pat('hours', 'hr_alarm', '의인화', ['아침'], f => f.morning >= .03, () => '이 방은 알람보다 먼저 울립니다.', f => `6–9시 비중 ${pc(f.morning)}`);
  pat('mood', 'md_exam_more', '판정', ['시험'], f => f.exam_vol >= 2.2, () => '시험 기간에 오히려 더 떠드는 방. 공부는 단톡에서 했습니다.', f => `시험·과제 얘기 나온 주, 평소의 ${f.exam_vol.toFixed(1)}배`);
  pat('mood', 'md_exam_word', '판정', ['시험'], f => f.exam_n >= 30, () => "이 방에서 '시험'은 단어가 아니라 계절입니다.", f => `시험·과제 얘기 ${f.exam_n}번`);
  pat('mood', 'md_exam', '의인화', ['시험'], f => f.exam_laugh && f.exam_laugh <= .85, () => '시험 기간엔 이 방도 같이 공부합니다. 웃음 금지.', f => `시험·과제 주 웃음이 평소의 ${pc(f.exam_laugh)}`);
  pat('burst', 'bs_volcano', '의인화', ['사람:폭주'], f => f.burster !== f.top && f.burst_n >= 10,
    f => `${nm(f, f.burster)}: 평소엔 조용한 화산. 터질 땐 확실히 터집니다.`, f => `혼자 연속 ${f.burst_n}개`, { who: f => [f.burster] });
  pat('burst', 'bs_night', '법칙', ['새벽'], f => f.burst_hour < 5 && f.burst_n >= 10, () => '이 방의 법칙: 자정 넘어 한 명이 시작하면 아무도 못 말린다.', f => `최장 연속 ${f.burst_n}개 · ${f.burst_hour}시`);
  pat('drip', 'dr_long', '판정', ['꾸준'], f => f.drip <= .12 && f.span >= 250, () => '가끔 와도 안 끊기는 방이 제일 오래 갑니다.', f => `${f.span}일 중 ${f.active_days}일 활동`);
  pat('silence', 'sl_revive', '인용', ['침묵'], f => !!f.revive,
    f => `장례식 직전에 '${f.revive.text}' 한마디로 부활한 방.`, f => `${f.revive.gap}일 침묵 뒤 첫마디`, { q: true });
  pat('silence', 'sl_interest', '법칙', ['침묵'], f => f.gap >= 14 && f.comeback_x >= 1.5, () => '이 방의 법칙: 밀린 수다는 이자가 붙어서 돌아온다.', f => `${f.gap}일 침묵 · 돌아온 날 평소의 ${f.comeback_x.toFixed(1)}배`);
  pat('silence', 'sl_dating', '판정', ['기복'], f => f.streak >= 10 && f.gap >= 30, () => '이 방은 연애와 비슷합니다. 뜨겁거나 연락 두절이거나.', f => `${f.streak}일 연속 · ${f.gap}일 침묵`);
  pat('silence', 'sl_cpr', '의인화', ['사람:심폐'], f => f.breaker_fixed && f.N >= 3,
    f => `이 방의 심폐소생 담당은 언제나 ${nm(f, f.breaker_fixed[0])}.`, f => `침묵을 깬 횟수 ${f.breaker_fixed[1]}번`, { who: f => [f.breaker_fixed[0]] });
  pat('meetups', 'mt_talk', '판정', ['약속'], f => f.meet_say >= 6 && f.meet_days <= f.meet_say / 4,
    () => "이 방은 만나려는 방이 아니라 '만나자'고 말하는 방입니다.", f => `'보자' ${f.meet_say}번 · 만난 날 ${f.meet_days}일`);
  pat('meetups', 'mt_quiet', '이유', ['여파'], f => f.after_meet != null && f.after_meet <= .6, () => '만나고 온 날엔 조용합니다. 할 말을 다 하고 와서.', f => `만난 다음 날 평소의 ${pc(f.after_meet)}`);
  pat('meetups', 'mt_planner', '판정', ['사람:약속'], f => f.meet_say >= 5 && f.planner_share >= .6 && f.N >= 3,
    f => `이 방의 일정은 ${nm(f, f.planner)}${J(nm(f, f.planner), '이', '가')} 잡고 나머지는 '콜'만 칩니다.`, f => `약속 제안 ${pc(f.planner_share)}`, { who: f => [f.planner] });
  pat('word', 'wd_motto', '인용', ['단골말'], f => f.word_emo && f.word_n >= 15 && !f.shown.has(f.word), f => `2026년 이 방의 사훈: '${f.word}'.`, f => `${f.word_n}번`, { q: true });
  pat('memes', 'mm_copyright', '판정', ['사람:원조', '밈'], f => f.meme && meaningful(f.meme[0], f, 8) && f.meme[0].length >= 3,
    f => `'${f.meme[0]}'의 저작권은 ${nm(f, f.meme[1])}에게 있습니다. 로열티는 없음.`, () => '처음 쓴 사람 · 가장 많이 쓴 사람이 다름', { who: f => [f.meme[1]], q: true });
  pat('english', 'en_branch', '의인화', ['사람:영어'], f => f.eng_share >= .7 && f.eng_total >= .01 && f.N >= 3,
    f => `이 방의 해외 지사장은 ${nm(f, f.eng_top)}입니다.`, f => `영어의 ${pc(f.eng_share)}`, { who: f => [f.eng_top] });
  pat('longest', 'lo_confess', '법칙', ['새벽'], f => f.longest_hour < 5 && f.longest >= 40, () => '가장 긴 고백은 언제나 새벽에 쓰입니다.', f => `최장 메시지 ${f.longest}자 · ${f.longest_hour}시`);
  pat('longest', 'lo_reply', '인용', ['장문', '최장답'], f => react(f.longest_reply) && f.longest >= 80,
    f => `정성 들인 장문에 돌아온 '${f.longest_reply}'. 이 방은 그렇게 단련됩니다.`, f => `${f.longest}자 → '${f.longest_reply}'`, { q: true });
  pat('settlement', 'st_minister', '의인화', ['사람:정산', '돈'], f => f.settle_n >= 5 && f.settler_share >= .6 && f.N >= 3,
    f => `이 방의 재무부 장관은 ${nm(f, f.settler)}. 무보수.`, f => `정산 말의 ${pc(f.settler_share)}`, { who: f => [f.settler] });
  pat('settlement', 'st_wifi', '법칙', ['돈'], f => f.settle_rep != null && f.settle_rep >= Math.max(10, (f.rep || 0) * 2),
    () => '이 방의 법칙: 돈 얘기가 나오면 다들 와이파이가 끊긴다.', f => `정산 말 뒤 첫 답 ${hm(f.settle_rep)} · 평소 ${hm(f.rep || 0)}`);
  pat('milestone', 'ms_line', '인용', ['기념'], f => f.ms && (react(f.ms_text) || meaningful(f.ms_text, f, 8)),
    f => `역사적인 ${f.ms.toLocaleString('ko-KR')}번째 메시지의 대사는 하필 '${f.ms_text}'.`, f => `${f.ms.toLocaleString('ko-KR')}번째 메시지`, { q: true });
  pat('milestone', 'ms_monopoly', '의인화', ['사람:기념'], f => f.ms && f.ms_by === f.top && f.N >= 3,
    f => `기념비도 ${nm(f, f.top)}${J(nm(f, f.top), '이', '가')} 가져갔습니다. 독점 기업.`, f => `${f.ms.toLocaleString('ko-KR')}번째 메시지 · 메시지 1위`, { who: f => [f.top] });

  /* 12-22 추가: 한 줄이 없던 카드(원고 · 사진 · 최장 대화 · 단답/장문 · 영어 · 단골 단어) */
  pat('chars', 'ch_short', '판정', ['길이'], f => f.room_avg <= 4.5 && f.n >= 1000,
    V(() => '글자는 아끼고 메시지는 아끼지 않는 방.', () => '한 번에 조금씩, 대신 끝도 없이.'), f => `메시지당 평균 ${f.room_avg.toFixed(1)}자`);
  pat('chars', 'ch_long', '판정', ['길이'], f => f.room_avg >= 9,
    V(() => '이 방은 한 번 보낼 때 제대로 씁니다.', () => '이 방의 메시지는 대충이 없습니다.'), f => `메시지당 평균 ${f.room_avg.toFixed(1)}자`);
  pat('chars', 'ch_novel', '의인화', ['원고'], f => f.n >= 5000,
    V(() => '이 방은 올해 책 한 권을 같이 썼습니다. 제목만 정하면 됩니다.', () => '출판사만 있으면 바로 낼 수 있는 분량.', () => '편집만 하면 장편 소설입니다. 장르는 미정.'), f => `메시지 ${f.n.toLocaleString('ko-KR')}개`);
  pat('photos', 'ph_lang', '판정', ['사진'], f => f.photos >= 20 && f.photo_ratio >= .06,
    V(() => '말보다 사진이 빠른 방.', () => '이 방의 공용어는 사진입니다. 자막 없음.', () => '설명은 생략, 사진으로 대신합니다.'), f => `사진 ${f.photos.toLocaleString('ko-KR')}장 · 메시지의 ${pc(f.photo_ratio)}`);
  pat('photos', 'ph_camera', '의인화', ['역할'], f => f.photos >= 20 && f.photo_top !== f.top && f.photo_share >= .35 && f.N >= 3,
    V(f => `이 방엔 아나운서와 카메라 감독이 따로 있습니다. 말은 ${nm(f, f.top)}, 사진은 ${nm(f, f.photo_top)}.`, f => `${ga(nm(f, f.top))} 말하고 ${ga(nm(f, f.photo_top))} 찍습니다.`),
    () => '메시지 1위 · 사진 1위', { who: f => [f.top, f.photo_top], role: true });
  pat('photos', 'ph_rare', '판정', ['사진'], f => f.photos > 0 && f.photo_ratio < .01 && f.n >= 1000,
    V(() => '이 방은 사진 대신 말로 그림을 그립니다.', () => '사진은 귀하고 말은 흔한 방.'), f => `사진 ${f.photos}장 · 메시지의 ${pc(f.photo_ratio, 1)}`);
  pat('photoDay', 'pd_album', '판정', ['사진날'], f => f.photos >= 20,
    V(() => '사진이 쏟아진 날은 대부분 다 같이 있던 날입니다.', () => '그날 이 방은 앨범이 됐습니다.'), () => '사진이 가장 많았던 날');
  pat('continuous', 'cn_night', '판정', ['최장'], f => f.ses_min >= 90 && (f.ses_h >= 22 || f.ses_h < 4),
    V(() => '가장 긴 대화는 밤에 시작됐습니다. 아무도 먼저 자러 가지 않았습니다.', () => "'이제 자야지'를 아무도 말하지 않은 밤.", () => '그날 밤 이 방에 잘 자라는 말은 없었습니다.'), f => `최장 대화 ${hm(f.ses_min)} · ${f.ses_h}시 시작`);
  pat('continuous', 'cn_duet', '판정', ['최장'], f => f.ses_min >= 60 && f.ses_who === 2 && f.N >= 4,
    V(() => '가장 긴 대화는 단 둘이 했습니다. 나머지는 구경꾼.', () => '최장 대화의 출연진은 두 명. 나머지는 관객석.'), f => `최장 대화 ${hm(f.ses_min)} · 2명`);
  pat('continuous', 'cn_all', '판정', ['최장'], f => f.ses_min >= 60 && f.ses_who === f.N && f.N >= 3,
    V(() => '최장 대화엔 전원 출석. 이런 날은 드뭅니다.', () => '그날은 한 명도 빠지지 않았습니다.'), f => `최장 대화 ${hm(f.ses_min)} · ${f.N}명 전원`);
  pat('continuous', 'cn_movie', '의인화', ['최장'], f => f.ses_min >= 180,
    V(() => '이 방은 영화 두 편 볼 시간에 쉬지 않고 떠들었습니다.', () => '쉬는 시간 없는 수다 마라톤. 완주자 전원.', () => '중간에 화장실 다녀온 사람도 다시 와서 떠들었습니다.'), f => `최장 대화 ${hm(f.ses_min)}`);
  pat('english', 'en_global', '판정', ['영어'], f => f.eng_total >= .05,
    V(() => '이 방은 반쯤 영어로 굴러갑니다.', () => '한국어 방인 척하는 글로벌 방.'), f => `글자의 ${pc(f.eng_total)}가 영문자`);
  pat('word', 'wd_reign', '인용', ['단골말'], f => f.word_n >= 30 && meaningful(f.word, f, 8) && !f.shown.has(f.word),
    V(f => `올해 이 방을 지배한 단어: '${f.word}'.`, f => `'${f.word}' 없이는 대화가 안 되는 방.`, f => `이 방의 공식 추임새: '${f.word}'.`), f => `${f.word_n}번`, { q: true });

  /* 12-22 받침 줄: 카드마다 '다른 방들과 비교해 높다/낮다'로 거의 늘 하나는 맞는 줄. 앞의 줄이 없을 때만 나옴.
     기준값은 시험용 방 158개의 하위 30% · 상위 30% 언저리 */
  const C = (f, k) => f.card[k] || {};
  pat('mood', 'md_loud_happy', '판정', ['기분'], f => C(f, 'mood').best && C(f, 'mood').best === f.month_hi,
    V(f => `가장 즐거웠던 ${f.month_hi}월이 가장 시끄러웠던 달이기도 합니다. 신나면 말이 많아지는 방.`, () => '즐거운 달엔 말도 많았습니다. 표정이 다 보이는 방.'), f => `${f.month_hi}월: 기분 최고 · 메시지 최다`);
  pat('mood', 'md_loud_sad', '판정', ['기분'], f => C(f, 'mood').worst && C(f, 'mood').worst === f.month_hi,
    V(() => '가장 말이 많았던 달이 가장 힘든 달이었습니다. 힘들 때 모이는 방.', () => '힘든 달일수록 더 떠들었습니다. 이 방은 대피소입니다.'), f => `${f.month_hi}월: 기분 최저 · 메시지 최다`);
  pat('mood', 'md_quiet_happy', '판정', ['기분'], f => C(f, 'mood').best && C(f, 'mood').best !== f.month_hi,
    V(() => '가장 시끄러운 달과 가장 즐거운 달은 달랐습니다. 행복은 조용히 왔습니다.', () => '제일 즐거웠던 달엔 오히려 말이 적었습니다. 다들 노느라 바빴나 봅니다.'), f => `기분 최고 ${C(f, 'mood').best}월 · 메시지 최다 ${f.month_hi}월`);
  pat('burst', 'bs_big', '판정', ['폭주'], f => f.burst_n >= 12,
    V(() => '이 방에선 한 명이 시작하면 혼자 한 페이지를 채웁니다.', () => '혼자서도 대화가 되는 사람이 있는 방.'), f => `한 사람 연속 ${f.burst_n}개`);
  pat('burst', 'bs_small', '판정', ['폭주'], f => f.burst_n <= 7,
    V(() => '이 방엔 혼자 떠드는 사람이 없습니다. 꼭 누가 끼어듭니다.', () => '혼자 독백할 틈을 안 주는 방.'), f => `한 사람 연속 최대 ${f.burst_n}개`);
  pat('drip', 'dr_daily', '판정', ['꾸준'], f => f.drip >= .5,
    V(() => '이 방은 거의 매일 열려 있습니다. 출석률 우수.', () => '하루라도 빠지면 허전한 방.', () => '이 방은 일과입니다.'), f => `${f.span}일 중 ${f.active_days}일 활동`);
  pat('drip', 'dr_event', '판정', ['꾸준'], f => f.drip <= .15 && f.span < 250,
    V(() => '평소엔 조용하다가 일이 있을 때만 모이는 방.', () => '이 방은 필요할 때만 켜지는 비상등입니다.'), f => `${f.span}일 중 ${f.active_days}일 활동`);
  pat('longest', 'lo_long', '판정', ['장문'], f => f.longest >= 150,
    V(() => '이 방에 한 번은 진심이 길게 도착했습니다.', () => '단톡에 쓰기엔 아까운 분량이 한 번 올라왔습니다.'), f => `최장 메시지 ${f.longest}자`);
  pat('longest', 'lo_short', '판정', ['장문'], f => f.longest <= 40,
    V(() => '이 방의 가장 긴 말도 짧습니다. 길게 쓰면 지는 방.', () => '이 방엔 장문이 없습니다. 다들 요점만 말합니다.'), f => `최장 메시지 ${f.longest}자`);
  pat('silence', 'sl_never', '판정', ['침묵'], f => f.gap <= 7,
    V(() => '이 방은 일주일 넘게 조용했던 적이 없습니다.', () => '침묵이 오래 못 가는 방.'), f => `가장 긴 공백 ${f.gap}일`);
  pat('silence', 'sl_long', '판정', ['침묵'], f => f.gap >= 60,
    V(() => '한때 이 방은 다들 나간 줄 알았습니다. 아무도 안 나갔습니다.', () => '긴 침묵에도 아무도 방을 나가지 않았습니다.'), f => `가장 긴 공백 ${f.gap}일`);
  pat('english', 'en_some', '판정', ['영어'], f => f.eng_total >= .01 && f.eng_total < .05,
    V(() => '한국어 사이사이 영어가 양념처럼 들어가는 방.', () => '가끔 영어가 섞입니다. 이유는 다들 모릅니다.'), f => `글자의 ${pc(f.eng_total, 1)}가 영문자`);
  pat('english', 'en_none', '판정', ['영어'], f => f.eng_total < .01,
    V(() => '영어는 거의 안 쓰는 방. 토종입니다.', () => '이 방은 한국어 100% 순정입니다.'), f => `영문자 ${pc(f.eng_total, 1)}`);
  pat('styleMatch', 'sm_same', '판정', ['말투'], f => (C(f, 'styleMatch').pairs?.[0]?.last || 0) >= 70,
    V(() => '오래 붙어 있으면 말투가 닮습니다. 이 방이 증거입니다.', () => '말투가 닮은 사이는 오래 갑니다.'), f => `가장 닮은 짝 ${C(f, 'styleMatch').pairs[0].last}%`);
  pat('styleMatch', 'sm_diff', '판정', ['말투'], f => (C(f, 'styleMatch').pairs?.[0]?.last || 100) < 70,
    V(() => '같은 방, 다른 말투. 통역 없이도 잘 굴러갑니다.', () => '말투는 제각각인데 대화는 잘 통하는 방.'), f => `가장 닮은 짝 ${C(f, 'styleMatch').pairs[0].last}%`);
  pat('laugh', 'lg_mid', '판정', ['웃음'], f => f.laugh >= .07,
    V(() => '이 방은 웃음이 헤픈 방입니다. 좋은 뜻으로.', () => '이 방에선 웬만하면 다 웃깁니다.'), f => `ㅋㅋ 메시지 ${pc(f.laugh)}`);
  pat('hours', 'hr_day', '판정', ['낮'], f => f.daytime >= .55,
    V(() => '이 방은 해 떠 있을 때 가장 바쁩니다. 다들 할 일은 하는 중.', () => '낮에 몰래 하는 단톡이 제일 재밌습니다.'), f => `9–18시 비중 ${pc(f.daytime)}`);
  pat('hours', 'hr_owl', '판정', ['새벽'], f => f.night >= .2,
    V(() => '이 방 사람들은 잠이 없습니다.', () => '이 방의 하루는 남들보다 몇 시간 깁니다.'), f => `0–5시 비중 ${pc(f.night)}`);
  pat('replySpeed', 'rs_mid', '판정', ['속도'], f => f.rep != null && f.rep <= 4,
    V(() => '이 방에서 읽고 안 답하기는 거의 불가능합니다.', () => '이 방의 답장은 택배가 아니라 퀵입니다.'), f => `평균 답장 ${hm(f.rep)}`);
  pat('talker', 'tk_even2', '판정', ['독주'], f => f.top2_ratio <= 1.2 && f.N >= 3,
    V(() => '수다왕 자리를 두고 매일 경쟁 중인 방.', () => '1등이 있긴 한데 안심할 수준은 아닙니다.'), f => `1위가 2위의 ${f.top2_ratio.toFixed(1)}배`);
  pat('total', 'tot_daily', '판정', ['양'], f => f.avgday >= 50,
    V(() => '이 방은 하루도 그냥 넘어가지 않습니다.', () => '매일 할 말이 쌓이는 방.'), f => `활동한 날 하루 평균 ${f.avgday.toFixed(0)}개`);
  pat('total', 'tot_light', '판정', ['양'], f => f.avgday < 15,
    V(() => '말은 적어도 할 말은 하는 방.', () => '조용하지만 필요한 말은 다 오가는 방.'), f => `활동한 날 하루 평균 ${f.avgday.toFixed(0)}개`);
  pat('initiative', 'in_shared', '판정', ['시동'], f => f.N >= 3 && f.unanswered < .12,
    V(() => '이 방에선 누가 말을 걸어도 꼭 누군가 받습니다.', () => '이 방에 혼잣말은 오래 안 남습니다.'), f => `답 없이 끝난 대화 시작 ${pc(f.unanswered)}`);
  pat('milestone', 'ms_reach', '의인화', ['기념'], f => f.ms != null,
    V(() => '이 방은 올해 기념비를 하나 세웠습니다. 기념식은 생략.', () => '기념할 만한 숫자를 넘겼지만 아무도 몰랐습니다.'), f => `${f.ms.toLocaleString('ko-KR')}번째 메시지 돌파`);
  pat('opening', 'op_year', '판정', ['시작'], f => f.dplus >= 300,
    V(() => '올해를 처음부터 끝까지 함께한 방.', () => '1월부터 12월까지, 이 방은 쉬지 않았습니다.'), f => `D+${f.dplus}`);

  /* 말투 수 = 얼마나 자주 나오는가(시험용 방 158개에서 조건이 맞은 비율, 12-22):
     20% 이상 5개 · 10–20% 4개 · 5–10% 3개 · 2–5% 2개 · 2% 미만 1개. 흔한 줄일수록 사람마다 다른 말투를 봄 */
  const ga = s => s + J(s, '이', '가'), eun = s => s + J(s, '은', '는');
  const MORE = {
    tk_driver: [f => `${ga(nm(f, f.starter))} 불을 붙이면 ${ga(nm(f, f.top))} 장작을 다 넣습니다.`, f => `말은 ${ga(nm(f, f.starter))} 꺼내고, 끝까지 떠드는 건 ${nm(f, f.top)}.`,
      f => `이 방의 오프닝 담당 ${nm(f, f.starter)}, 본방 담당 ${nm(f, f.top)}.`, f => `${ga(nm(f, f.starter))} 문을 열면 ${ga(nm(f, f.top))} 문 닫을 때까지 남아 있습니다.`],
    pk_library: [() => '평소엔 조용한 방이 그날만 축제를 열었습니다.', () => '1년 치 텐션을 하루에 몰아 쓴 방.', () => '그날만 다른 방이 된 줄 알았습니다.', () => '이 방의 법칙: 조용한 방이 한번 터지면 아무도 못 말린다.'],
    sl_revive: [f => `'${f.revive.text}' 한마디에 방이 다시 숨을 쉬기 시작했습니다.`, f => `긴 겨울잠을 깨운 주문: '${f.revive.text}'.`,
      f => `다들 잊은 줄 알았는데 '${f.revive.text}'로 돌아왔습니다.`, f => `이 방의 부활 비밀번호는 '${f.revive.text}'.`],
    in_catch: [f => `${ga(nm(f, f.starter))} 말을 걸면 ${ga(nm(f, f.responder))} 받습니다. 이 방의 고정 배터리.`, f => `질문 담당 ${nm(f, f.starter)}, 대답 담당 ${nm(f, f.responder)}. 분업이 완벽합니다.`,
      f => `${nm(f, f.starter)}의 말이 허공에 떨어지지 않는 건 ${nm(f, f.responder)} 덕분입니다.`, f => `이 방의 핑퐁 국가대표: 서브 ${nm(f, f.starter)}, 리시브 ${nm(f, f.responder)}.`],
    dr_long: [() => '매일은 아니어도 끝은 없는 방.', () => '연락은 뜸해도 방은 안 나가는 사이.', () => '이 방은 생존 신고만으로 1년을 버텼습니다.', () => '자주 안 와도 다들 알림은 켜 두는 방.'],
    in_echo: [() => '이 방에서 혼잣말은 기본 옵션입니다.', () => '말을 걸면 가끔 대답 대신 침묵이 옵니다. 다들 읽긴 읽습니다.', () => '이 방의 읽씹은 사고가 아니라 문화입니다.', () => "이 방은 답장보다 '1'이 먼저 사라집니다."],
    op_founder: [f => `방을 연 건 ${nm(f, f.first_by)}, 방을 차지한 건 ${nm(f, f.top)}.`, f => `${ga(nm(f, f.first_by))} 문을 열었더니 ${ga(nm(f, f.top))} 이사 왔습니다.`,
      f => `첫마디는 ${nm(f, f.first_by)}의 것, 나머지는 거의 ${nm(f, f.top)}의 것.`, f => `창립 멤버 ${nm(f, f.first_by)}, 현직 대표 ${nm(f, f.top)}.`],
    rs_weekend: [() => '주말엔 다들 폰을 내려놓습니다. 건강한 방.', () => '이 방의 답장은 평일에만 배송됩니다.', () => '주말의 이 방은 부재중 자동 응답 모드.', () => '주말엔 각자의 삶이 있는 방.'],
    rs_glued: [f => `${nm(f, f.fastest)}의 답장은 읽기 전에 옵니다.`, f => `이 방의 119는 ${nm(f, f.fastest)}. 부르면 바로 출동합니다.`,
      f => `${nm(f, f.fastest)}에게 알림은 소리가 아니라 반사 신경입니다.`, f => `${nm(f, f.fastest)}의 엄지는 쉬는 날이 없습니다.`],
    pk_night: [() => '이 방의 최고 기록은 다들 자야 할 시간에 나왔습니다.', () => '최고의 날은 사실 최고의 밤이었습니다.', () => '그날 이 방에 잠은 없었습니다.', () => '다음 날 아침 다들 피곤했던 이유가 여기 있습니다.'],
    in_night: [() => "이 방의 '좋은 아침'은 자정쯤 옵니다.", () => '대화는 불 끄고 누운 다음부터가 진짜입니다.', () => '이 방의 출근 시간은 밤 11시.', () => '다들 자려고 누우면 이 방이 깨어납니다.'],
    lg_rare: [() => 'ㅋ가 귀한 방. 여기서 받은 ㅋ는 진짜입니다.', () => '이 방은 웃음을 아껴 씁니다. 꼭 필요할 때만.', () => '이 방의 개그 심사는 국가고시 수준입니다.', () => '웃음 대신 용건이 오가는 방. 효율 최고.'],
    lg_night: [() => '낮에 안 웃기던 말도 새벽엔 웃깁니다. 이 방이 증명했습니다.', () => '이 방의 개그는 새벽에 숙성됩니다.', () => '새벽이 되면 다들 웃음 장벽이 낮아집니다.', () => '이 방의 코미디 쇼는 심야 편성입니다.'],
    pk_sage: [() => '폭풍 같은 하루 뒤, 다음 날은 고요했습니다.', () => '그날 할 말을 다 해서 다음 날엔 남은 말이 없었습니다.', () => '축제 다음 날의 이 방: 다들 조용히 반성 중.', () => '하루 만에 1주일 치를 쓰고 다음 날은 휴업.'],
    mt_talk: [() => "'언제 한번 보자'가 이 방의 인사말입니다.", () => '약속은 많이 잡고 만남은 아껴 씁니다.', () => "이 방에서 '보자'는 약속이 아니라 안부입니다.", () => "'보자'는 자주, 실제로 보는 건 가끔. 그래서 반갑습니다."],
    rs_nightshift: [() => '낮엔 느긋, 새벽엔 칼답. 이 방의 야간 근무.', () => '해가 지면 다들 답장이 빨라집니다.', () => '이 방은 밤에만 영업하는 심야 식당입니다.'],
    hr_24: [() => '이 방엔 영업시간이 없습니다.', () => '언제 들어와도 누군가는 깨어 있는 방.', () => '이 방의 알림은 밤낮을 가리지 않습니다.'],
    pk_word: [f => `그날 이 방의 키워드는 '${f.peak_word}'였습니다.`, f => `'${f.peak_word}'만 들어도 그날이 떠오르는 방.`, f => `그날의 주인공은 사람이 아니라 '${f.peak_word}'였습니다.`],
    rs_fast_short: [() => "빠르긴 빠른데, 대부분 'ㅇㅇ'입니다.", () => '이 방의 칼답 비결은 두 글자 이하로 끝내기.', () => '답장은 광속, 내용은 압축.'],
    ms_line: [f => `기념비적인 ${f.ms.toLocaleString('ko-KR')}번째 메시지가 '${f.ms_text}'였다는 건 아무도 몰랐습니다.`, f => `${f.ms.toLocaleString('ko-KR')}번째 메시지를 장식한 명대사: '${f.ms_text}'.`,
      f => `이 방의 ${f.ms.toLocaleString('ko-KR')}번째 메시지는 '${f.ms_text}'. 역사는 원래 이렇게 시시합니다.`],
    rs_aged: [() => '이 방에선 답장이 아니라 답신이 옵니다.', () => '급한 일은 이 방에 말하지 마세요.', () => '이 방은 느린 우체통입니다. 답장은 꼭 오긴 옵니다.'],
    hr_alarm: [() => '아침 인사가 살아 있는 방.', () => '이 방의 하루는 출근 · 등교 전에 시작됩니다.', () => '눈 뜨자마자 확인하는 방이 바로 여기입니다.'],
    tot_month: [f => `${f.month_hi}월의 이 방은 다른 방이었습니다.`, f => `1년 중 ${f.month_hi}월에만 유독 할 말이 많았던 방.`, f => `이 방의 성수기는 ${f.month_hi}월이었습니다.`],
    bs_volcano: [f => `${ga(nm(f, f.burster))} 한번 시작하면 알림이 멈추지 않습니다.`, f => `${nm(f, f.burster)}의 연속 메시지는 아무도 끊을 수 없습니다.`, f => `조용하다가 갑자기 혼자 한 페이지를 채우는 사람, ${nm(f, f.burster)}.`],
    pk_work: [() => '평일 낮의 최고 기록. 다들 몰래 폰 보고 있었습니다.', () => '이 방의 전성기는 하필 다들 바쁠 시간이었습니다.'],
    hr_family: [() => '이 방은 해가 져야 문을 엽니다.', () => '낮엔 각자 바쁘고 저녁엔 다 같이 수다.', () => '이 방의 본방은 저녁 6시 이후입니다.'],
    sl_interest: [() => '오래 쉬고 돌아온 날, 밀린 말이 한꺼번에 쏟아졌습니다.', () => '침묵은 길었지만 복귀는 화끈했습니다.', () => '쉬는 동안 할 말을 모아 둔 방.'],
    hr_lunch: [() => '이 방의 피크 타임은 점심시간입니다.', () => '밥 먹으면서 하는 단톡이 제일 재밌습니다.'],
    lg_coaster: [() => 'ㅋㅋ와 ㅠㅠ가 번갈아 나오는 방.', () => '이 방은 웃기다가도 금방 울립니다.', () => '감정 표현만큼은 아끼지 않는 방.'],
    tot_many_short: [() => '메시지는 많고 문장은 짧은 방.', () => '양으로 승부하는 방. 길이는 상관없습니다.'],
    tk_solo: [() => '1등은 정해져 있었습니다. 나머지는 2등 싸움.', () => '이 방의 수다 순위는 시작부터 끝났습니다.'],
    md_exam_word: [() => "이 방에서 제일 많이 나온 고민은 '시험'입니다.", () => '시험이 끝나면 또 시험 얘기를 하는 방.'],
    bs_night: [() => '폭주는 늘 새벽에 일어납니다.', () => '새벽의 연속 메시지는 아무도 못 막습니다.'],
    op_young_busy: [() => '생긴 지 얼마 안 됐는데 벌써 단골 방.', () => '새 방인데 대화량은 오래된 방 못지않습니다.'],
    tk_close: [() => '1등과 2등이 거의 같습니다. 결판은 내년에.', () => '수다왕 자리는 아직 주인이 없습니다.'],
    ms_monopoly: [f => `기념 메시지까지 ${nm(f, f.top)}의 몫이었습니다.`, f => `기념 메시지를 보낸 것도 ${nm(f, f.top)}. 역시 1등.`],
    sl_cpr: [f => `이 방이 조용해지면 꼭 ${ga(nm(f, f.breaker_fixed[0]))} 다시 불을 붙입니다.`, f => `방이 멈추면 ${ga(nm(f, f.breaker_fixed[0]))} 다시 깨웁니다.`],
    lo_confess: [() => '가장 긴 메시지는 새벽에 나왔습니다. 낮엔 못 할 말이었나 봅니다.', () => '새벽에는 손가락이 길어집니다.'],
    lg_receipt: [() => "이 방의 'ㅋㅋ'은 '알겠어'와 같은 뜻입니다.", () => '웃음 반, 단답 반. 이 방의 대화법.'],
    sl_dating: [() => '뜨거웠다가 사라졌다가. 이 방은 밀당 중.', () => '매일 떠들다가 한참 조용한, 기복의 방.'],
    op_first_vs_now: [f => `시작은 '${f.first_text}' 한마디였습니다.`, f => `모든 건 '${f.first_text}'에서 시작됐습니다.`],
    md_exam_more: [() => '시험 기간에 대화가 늘어나는 방. 다들 공부는 언제 했나요.', () => '시험이 다가오면 이 방이 더 시끄러워집니다.'],
    lg_comedian: [f => `이 방의 개그 콤비: 웃기는 ${nm(f, f.joker)}, 웃는 ${nm(f, f.laugher)}.`],
    tk_freq: [() => '1위는 길게 말하지 않습니다. 대신 자주 말합니다.', () => '짧게, 자주, 많이. 1위의 수다 공식.'],
    mt_planner: [f => `약속을 꺼내는 건 늘 ${nm(f, f.planner)}. 이 방의 총무.`, f => `${nm(f, f.planner)} 없으면 이 방은 아무 데도 못 갑니다.`],
    hr_counsel: [f => `새벽 이 방의 단골 주제는 '${f.late_word}'.`, f => `새벽이 되면 다들 '${f.late_word}' 얘기를 합니다.`],
    en_branch: [f => `이 방의 영어는 거의 ${ga(nm(f, f.eng_top))} 씁니다.`, f => `${nm(f, f.eng_top)} 덕분에 이 방은 반쯤 글로벌합니다.`],
    tot_even: [() => '누구 하나 빠지지 않고 고르게 떠드는 방.'],
    wd_motto: [f => `올해 이 방을 한 단어로: '${f.word}'.`],
    in_bell: [f => `'${f.open_word}'${J(f.open_word, '은', '는')} 이 방의 대화 시작 신호입니다.`],
    tk_thesis: [() => '말수 적은 사람이 제일 길게 씁니다.'],
    st_minister: [f => `이 방의 돈 계산은 ${ga(nm(f, f.settler))} 다 합니다.`],
    md_exam: [() => '시험 기간엔 웃음이 줄어드는 방. 다들 공부 중.'],
    st_wifi: [() => '정산 얘기만 나오면 답장이 느려집니다.'],
    tot_blog: [f => `${ga(nm(f, f.top))} 말하고 나머지는 댓글을 다는 방.`]
  };
  for (const p of P) p.lines.push(...(MORE[p.id] || []));

  /* 화면 카드 → 패턴 묶음. 카드에 없는 패턴 묶음은 쓰지 않음 */
  const ALIAS = { personRank: 'talker', styleMatch: null };
  const ORDER = ['opening', 'peakPeriod', 'total', 'chars', 'photos', 'photoDay', 'continuous', 'laugh', 'talker', 'replySpeed', 'initiative', 'hours', 'mood', 'burst', 'drip', 'silence', 'meetups', 'word', 'memes', 'english', 'longest', 'settlement', 'milestone'];
  const seedOf = chat => { let h = 2166136261; for (const ch of String(chat.room?.name || '') + '|' + chat.msgs.length) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  /* cards에 한 줄을 붙임. 공개 줄은 card.quip(스냅숏에 남음), 인용 줄은 돌려주는 local[카드 종류]로만(스냅숏 · 저장 이미지 밖). all = 둘 다(화면용).
     awards: 시상식 결과 — 방장 · 듀오와 같은 사람/짝을 다시 부르지 않음 */
  /* 말투 고르기: 이 기기에서 최근 40개 방에 덜 나온 말투부터. 같은 방을 다시 올리면 처음과 같은 말투.
     기록은 발급 원장 db.quips = {rooms: {방 지문: {패턴: 번호}}, order: [방 지문...]} (대화 내용 없음) */
  function variant(p, f, book, fp) {
    const k = p.lines.length; if (k === 1) return 0;
    const mine = book && fp && book.rooms[fp];
    if (mine && mine[p.id] != null && mine[p.id] < k) return mine[p.id];
    const use = Array(k).fill(0);
    if (book) for (const r of Object.values(book.rooms)) if (r[p.id] != null && r[p.id] < k) use[r[p.id]]++;
    const low = Math.min(...use), start = (f.seed + p.id.length) % k;
    for (let j = 0; j < k; j++) { const v = (start + j) % k; if (use[v] === low) return v; }
    return start;
  }
  /* ---------- 일본어 한 줄 (Hans 12-24) ----------
     직역 말고 일본어로 새로 씀. 패턴 id마다 [한 줄들, 근거 줄]. 한 줄 고르기(v)는 한국어와 같은 번호를 줄 수로 나눈 나머지.
     없는 id는 일본어 화면에서 한 줄을 안 보임(한국어가 섞이지 않게) */
  const hmJ = m => { m = Math.round(m); return m < 60 ? m + '分' : Math.floor(m / 60) + '時間' + (m % 60 ? (m % 60) + '分' : ''); };
  const nJ = v => Number(v).toLocaleString('ja-JP');
  const JA = {
    op_first_vs_now: [[f => `「${f.first_text}」のひとことが、ここまで大きくなるとは誰も思わなかった。`], f => `最初のメッセージ · 最近は1日${f.per_day_now.toFixed(0)}件`],
    op_founder: [[f => `このトークの創業者は${nm(f, f.first_by)}、実質オーナーは${nm(f, f.top)}。`, f => `始めたのは${nm(f, f.first_by)}、乗っ取ったのは${nm(f, f.top)}。`], () => '最初のメッセージ · メッセージ数1位'],
    op_young_busy: [[() => '新入りなのに、もう古株あつかいのトーク。'], f => `できて${f.dplus}日 · 1日平均${f.avgday.toFixed(0)}件`],
    op_year: [[() => '今年を最初から最後まで一緒に走りきったトーク。', () => '1月から12月まで、このトークは休まなかった。'], f => `D+${f.dplus}`],
    tot_many_short: [[() => '口数は多いのに、話すことはない。それが友だち。', () => '中身より回数で勝負するトーク。'], f => `メッセージ${nJ(f.n)}件 · 2文字以下 ${pc(f.short)}`],
    tot_blog: [[f => `このトーク、実質${nm(f, f.top)}の個人ブログにコメント欄がついたもの。`], f => `1位のシェア ${pc(f.top_share)}`],
    tot_even: [[() => 'このトークには「おまけ」がいない。めずらしいことです。', () => '全員がちゃんと主役のトーク。'], f => `1位のシェア ${pc(f.top_share)}（${f.N}人）`],
    tot_month: [[f => `このトーク、${f.month_hi}月に1年分のおしゃべりを前払いしました。`], f => `${f.month_hi}月の割合 ${pc(f.month_share)}`],
    tot_daily: [[() => 'このトークは、1日たりとも素通りしない。', () => '毎日話すことが積み上がっていくトーク。', () => 'このトークに「何もない日」はない。'], f => `活動日の1日平均${f.avgday.toFixed(0)}件`],
    tot_light: [[() => '口数は少なくても、言うべきことは言うトーク。', () => '静かだけど、必要なことはちゃんと行き交うトーク。'], f => `活動日の1日平均${f.avgday.toFixed(0)}件`],
    pk_sage: [[() => 'あの日ぜんぶ出し切って、次の日はみんなで賢者タイム。'], f => `あの日はふだんの${f.peak_x.toFixed(0)}倍 · 翌日はふだんの${pc(f.after_ratio)}`],
    pk_work: [[() => 'このトークの最高記録は、平日の昼間に生まれました。みんな仕事はあったはずなのに。', () => '最高記録は授業中に達成。先生は知りません。'], () => '最高記録の日: 平日 · 半分以上が9–18時'],
    pk_night: [[() => '「歴史は夜つくられる」、このトークが証明しました。'], f => `最高記録の日の${pc(f.peak_night)}が0–5時`],
    pk_word: [[f => `あの日をひとことで言うなら「${f.peak_word}」。みんな分かってる。`], () => 'あの日だけやたら出てきた言葉'],
    pk_library: [[() => 'ふだんは図書館、あの日だけクラブ。'], f => `あの日はふだんの${f.peak_x.toFixed(0)}倍`],
    lg_comedian: [[f => `このトークには芸人と観客がちゃんといる。芸人は${nm(f, f.joker)}、観客は${nm(f, f.laugher)}。`, f => `笑わせるのは${nm(f, f.joker)}、笑うのは${nm(f, f.laugher)}。分業は完璧。`], () => '笑いを呼んだ1位 · 笑った1位'],
    lg_receipt: [[() => 'このトークの「笑」は、笑いじゃなくて「既読」の合図。', () => '笑い半分、短文半分。これがこのトークの会話術。'], f => `笑いのメッセージ ${pc(f.laugh)} · 2文字以下 ${pc(f.short)}`],
    lg_night: [[() => 'このトークの笑いセンサーは、0時を過ぎないと入らない。'], f => `深夜の笑いは昼の${f.laugh_night_ratio.toFixed(1)}倍`],
    lg_rare: [[() => 'このトークの法則: ここで一度笑わせたら、どこでも通用する。', () => '笑いが貴重なトーク。ここでもらった「笑」は本物です。'], f => `笑いのメッセージ ${pc(f.laugh, 1)}`],
    lg_coaster: [[() => '笑ったり泣いたり。このトークは感情のジェットコースター。', () => '笑わせたと思ったら、すぐ泣かせにくるトーク。'], f => `笑い ${pc(f.laugh)} · 泣き ${pc(f.cry, 1)}`],
    lg_mid: [[() => 'このトークは笑いの沸点が低い。いい意味で。', () => 'このトークでは、たいていのことがウケる。'], f => `笑いのメッセージ ${pc(f.laugh)}`],
    tk_driver: [[f => `エンジンをかけるのは${nm(f, f.starter)}、運転するのは${nm(f, f.top)}。`], () => '会話を始めた数1位 · メッセージ数1位'],
    tk_freq: [[() => '1位の秘訣は、長く話すことじゃなく、こまめに話すこと。'], f => `1位の平均${f.top_avg.toFixed(1)}文字 · 全体平均${f.room_avg.toFixed(1)}文字`],
    tk_thesis: [[() => 'このトークの法則: 口数の少ない人がたまに書くと、論文が届く。'], () => 'メッセージ数最下位 = 平均の長さ1位'],
    tk_solo: [[() => 'このトークの2位は、ゴールの近くにもいなかった。'], f => `1位は2位の${f.top2_ratio.toFixed(1)}倍`],
    tk_close: [[() => '1位と2位は、来年リマッチの予定です。'], f => `1位と2位の差 ${(f.top2_gap * 100).toFixed(1)}%p`],
    tk_even2: [[() => 'おしゃべり王の座を、毎日争っているトーク。', () => '1位はいるけど、安心できる差じゃない。'], f => `1位は2位の${f.top2_ratio.toFixed(1)}倍`],
    rs_fast_short: [[() => '返信が早い理由: 言うことが「うん」だけだから。'], f => `平均返信 ${hmJ(f.rep)} · 2文字以下 ${pc(f.short)}`],
    rs_nightshift: [[() => 'このトークの営業時間は、深夜1時からです。'], f => `深夜の返信 ${hmJ(f.rep_night)} · 昼の返信 ${hmJ(f.rep_day)}`],
    rs_glued: [[f => `${nm(f, f.fastest)}のスマホは手にくっついているという噂、本当でした。`], f => `平均より${f.fast_gap.toFixed(1)}倍早い返信`],
    rs_weekend: [[() => 'このトークは、週末が定休日です。'], f => `週末の返信 ${hmJ(f.rep_we)} · 平日 ${hmJ(f.rep_wd)}`],
    rs_aged: [[() => 'このトークの返信は、熟成期間を経てから出荷されます。'], f => `平均返信 ${hmJ(f.rep)}`],
    rs_mid: [[() => 'このトークで既読スルーは、ほぼ不可能。', () => 'このトークの返信は宅配便じゃなくてバイク便。'], f => `平均返信 ${hmJ(f.rep)}`],
    in_catch: [[f => `投げる${nm(f, f.starter)}、受ける${nm(f, f.responder)}。このトークはキャッチボールで回ってる。`], () => '会話を始めた数1位 · 最初に返した数1位'],
    in_bell: [[f => `「${f.open_word}」は、このトークの開店のベル。`], f => `この言葉で会話を始めた回数 ${f.open_word_n}回`],
    in_echo: [[() => 'このトークの法則: 4回話しかけると、1回はこだまだけが返ってくる。'], f => `返事なしで終わった会話 ${pc(f.unanswered)}`],
    in_night: [[() => 'このトークの1日は、みんなが寝ているころに始まる。'], f => `会話の始まりの${pc(f.start_night)}が23–5時`],
    in_shared: [[() => 'このトークでは、誰が話しかけても必ず誰かが拾う。', () => 'このトークで、ひとりごとは長く残らない。'], f => `返事なしで終わった会話 ${pc(f.unanswered)}`],
    hr_counsel: [[f => `深夜のこのトークは「${f.late_word}」相談センターになる。`], f => `0–5時の割合 ${pc(f.night)}`],
    hr_lunch: [[() => 'このトークの法則: ごはんは別々でも、昼休みのおしゃべりは一緒。', () => 'このトークのかき入れ時は昼休み。ごはんよりトークが先。'], f => `12–14時の割合 ${pc(f.lunch)}`],
    hr_family: [[() => '昼間は他人、日が暮れたら家族。'], f => `18–24時 ${pc(f.evening)} · 9–18時 ${pc(f.daytime)}`],
    hr_24: [[() => 'このトークは24時間営業。店長は寝ません。'], () => '時間帯ごとのメッセージがまんべんなく分散'],
    hr_alarm: [[() => 'このトークは、アラームより先に鳴る。'], f => `6–9時の割合 ${pc(f.morning)}`],
    hr_day: [[() => 'このトークがいちばん忙しいのは日中。みんな仕事はしてるはず。', () => '昼間にこっそりやるトークが、いちばん楽しい。'], f => `9–18時の割合 ${pc(f.daytime)}`],
    hr_owl: [[() => 'このトークの人たちは、眠らない。', () => 'このトークの1日は、ほかより数時間長い。'], f => `0–5時の割合 ${pc(f.night)}`],
    md_exam_more: [[() => 'テスト期間ほど、むしろよくしゃべるトーク。勉強はトークでしてました。'], f => `テスト・課題の話が出た週はふだんの${f.exam_vol.toFixed(1)}倍`],
    md_exam_word: [[() => 'このトークで「テスト」は単語じゃなくて季節です。'], f => `テスト・課題の話 ${f.exam_n}回`],
    md_exam: [[() => 'テスト期間は、このトークも一緒に勉強します。笑い禁止。'], f => `テスト・課題の週の笑いはふだんの${pc(f.exam_laugh)}`],
    md_loud_happy: [[f => `いちばん楽しかった${f.month_hi}月は、いちばんにぎやかな月でもありました。ノると口数が増えるトーク。`, () => '楽しい月は、言葉も多かった。表情が全部見えるトーク。'], f => `${f.month_hi}月: 気分最高 · メッセージ最多`],
    md_loud_sad: [[() => 'いちばん話した月は、いちばんしんどい月でした。つらいときに集まるトーク。', () => 'しんどい月ほど、よくしゃべった。このトークは避難所です。'], f => `${f.month_hi}月: 気分最低 · メッセージ最多`],
    md_quiet_happy: [[() => 'いちばんにぎやかな月と、いちばん楽しい月は別でした。幸せは静かにやってきた。', () => 'いちばん楽しかった月は、むしろ口数が少なかった。遊ぶのに忙しかったみたい。'], f => `気分最高 ${C(f, 'mood').best}月 · メッセージ最多 ${f.month_hi}月`],
    bs_volcano: [[f => `${nm(f, f.burster)}: ふだんは静かな火山。噴火するときは本気。`], f => `ひとりで連続${f.burst_n}件`],
    bs_night: [[() => 'このトークの法則: 0時を過ぎて誰かが始めたら、もう誰にも止められない。'], f => `最長連続${f.burst_n}件 · ${f.burst_hour}時`],
    bs_big: [[() => 'このトークでは、ひとりが始めると1ページまるごと埋まる。', () => 'ひとりでも会話が成り立つ人がいるトーク。'], f => `ひとりで連続${f.burst_n}件`],
    bs_small: [[() => 'このトークには、ひとりでしゃべり続ける人がいない。必ず誰かが割り込む。', () => 'ひとりで独演会をする隙を与えないトーク。'], f => `ひとりで連続 最大${f.burst_n}件`],
    dr_long: [[() => 'たまにしか来なくても途切れないトークが、いちばん長続きする。'], f => `${f.span}日のうち${f.active_days}日活動`],
    dr_daily: [[() => 'このトークは、ほぼ毎日開いてる。出席率優秀。', () => '1日でも空くと、なんだかさみしいトーク。', () => 'このトークは日課です。'], f => `${f.span}日のうち${f.active_days}日活動`],
    dr_event: [[() => 'ふだんは静かで、なにかあるときだけ集まるトーク。', () => 'このトークは、必要なときだけ点く非常灯。'], f => `${f.span}日のうち${f.active_days}日活動`],
    sl_revive: [[f => `お葬式の直前に「${f.revive.text}」のひとことで生き返ったトーク。`], f => `${f.revive.gap}日の沈黙のあとの第一声`],
    sl_interest: [[() => 'このトークの法則: たまったおしゃべりは、利子がついて戻ってくる。'], f => `${f.gap}日の沈黙 · 戻った日はふだんの${f.comeback_x.toFixed(1)}倍`],
    sl_dating: [[() => 'このトークは恋愛に似てる。アツアツか、音信不通か。'], f => `${f.streak}日連続 · ${f.gap}日沈黙`],
    sl_cpr: [[f => `このトークの心肺蘇生担当は、いつも${nm(f, f.breaker_fixed[0])}。`], f => `沈黙を破った回数 ${f.breaker_fixed[1]}回`],
    sl_never: [[() => 'このトークは、1週間以上静かだったことがない。', () => '沈黙が長続きしないトーク。'], f => `いちばん長い空白 ${f.gap}日`],
    sl_long: [[() => '一時期、みんな抜けたのかと思った。誰も抜けてなかった。', () => '長い沈黙のあいだも、誰ひとりトークを抜けなかった。'], f => `いちばん長い空白 ${f.gap}日`],
    mt_talk: [[() => 'このトークは会うためのトークじゃなく、「会おう」と言うためのトーク。'], f => `「会おう」${f.meet_say}回 · 会った日 ${f.meet_days}日`],
    mt_quiet: [[() => '会ってきた日は静か。言いたいことは全部言ってきたから。'], f => `会った翌日はふだんの${pc(f.after_meet)}`],
    mt_planner: [[f => `このトークの予定は${nm(f, f.planner)}が決めて、ほかのみんなは「了解」と言うだけ。`], f => `予定の提案 ${pc(f.planner_share)}`],
    wd_motto: [[f => `2026年、このトークの社訓は「${f.word}」。`], f => `${f.word_n}回`],
    wd_reign: [[f => `今年このトークを支配した言葉: 「${f.word}」。`, f => `「${f.word}」なしでは会話が成り立たないトーク。`, f => `このトーク公式のあいづち: 「${f.word}」。`], f => `${f.word_n}回`],
    mm_copyright: [[f => `「${f.meme[0]}」の著作権は${nm(f, f.meme[1])}にあります。ロイヤリティはなし。`], () => '最初に使った人と、いちばん使った人が違う'],
    en_branch: [[f => `このトークの海外支社長は${nm(f, f.eng_top)}です。`], f => `英字の${pc(f.eng_share)}`],
    en_global: [[() => 'このトークは、半分くらい英語で回ってる。', () => '日本語トークのふりをしたグローバルトーク。'], f => `文字の${pc(f.eng_total)}が英字`],
    en_some: [[() => '日本語のあいだに、英語がスパイスみたいに入るトーク。', () => 'ときどき英語がまざる。理由は誰も知らない。'], f => `文字の${pc(f.eng_total, 1)}が英字`],
    en_none: [[() => '英語はほとんど使わないトーク。純国産です。', () => 'このトークは日本語100%、混じりけなし。'], f => `英字 ${pc(f.eng_total, 1)}`],
    lo_confess: [[() => 'いちばん長い告白は、いつだって深夜に書かれる。'], f => `最長メッセージ${f.longest}文字 · ${f.longest_hour}時`],
    lo_reply: [[f => `心をこめた長文に返ってきたのは「${f.longest_reply}」。このトークはこうして鍛えられる。`], f => `${f.longest}文字 →「${f.longest_reply}」`],
    lo_long: [[() => 'このトークに一度だけ、本気が長文で届いた。', () => 'トークに書くにはもったいない分量が、一度上がってきた。'], f => `最長メッセージ${f.longest}文字`],
    lo_short: [[() => 'このトークは、いちばん長い言葉でも短い。長く書いたら負け。', () => 'このトークに長文はない。みんな要点だけ。'], f => `最長メッセージ${f.longest}文字`],
    st_minister: [[f => `このトークの財務大臣は${nm(f, f.settler)}。無給。`], f => `割り勘の話の${pc(f.settler_share)}`],
    st_wifi: [[() => 'このトークの法則: お金の話になると、みんなWi-Fiが切れる。'], f => `割り勘の話のあと最初の返信 ${hmJ(f.settle_rep)} · ふだん ${hmJ(f.rep || 0)}`],
    ms_line: [[f => `歴史的な${nJ(f.ms)}件目のメッセージのセリフは、よりによって「${f.ms_text}」。`], f => `${nJ(f.ms)}件目のメッセージ`],
    ms_monopoly: [[f => `記念すべき1件も${nm(f, f.top)}が持っていきました。独占企業。`], f => `${nJ(f.ms)}件目のメッセージ · メッセージ数1位`],
    ms_reach: [[() => 'このトークは今年、記念碑をひとつ建てました。記念式典は省略。', () => '記念すべき数字を超えたのに、誰も気づかなかった。'], f => `${nJ(f.ms)}件目のメッセージ突破`],
    ch_short: [[() => '文字は節約、メッセージは節約しないトーク。', () => '1回は少しずつ、そのかわり終わりがない。'], f => `1件あたり平均${f.room_avg.toFixed(1)}文字`],
    ch_long: [[() => 'このトークは、送るときはちゃんと書く。', () => 'このトークのメッセージに、適当はない。'], f => `1件あたり平均${f.room_avg.toFixed(1)}文字`],
    ch_novel: [[() => 'このトークは今年、みんなで本を1冊書きました。あとはタイトルだけ。', () => '出版社さえあれば、すぐ出せる分量。', () => '編集すれば長編小説。ジャンルは未定。'], f => `メッセージ${nJ(f.n)}件`],
    ph_lang: [[() => '言葉より写真が早いトーク。', () => 'このトークの公用語は写真。字幕なし。', () => '説明は省略、写真で語ります。'], f => `写真${nJ(f.photos)}枚 · メッセージの${pc(f.photo_ratio)}`],
    ph_camera: [[f => `このトークにはアナウンサーとカメラマンがいる。しゃべるのは${nm(f, f.top)}、撮るのは${nm(f, f.photo_top)}。`, f => `${nm(f, f.top)}がしゃべって、${nm(f, f.photo_top)}が撮る。`], () => 'メッセージ数1位 · 写真1位'],
    ph_rare: [[() => 'このトークは、写真のかわりに言葉で絵を描く。', () => '写真は貴重、言葉はたっぷりのトーク。'], f => `写真${f.photos}枚 · メッセージの${pc(f.photo_ratio, 1)}`],
    pd_album: [[() => '写真があふれた日は、たいていみんな一緒にいた日。', () => 'あの日、このトークはアルバムになった。'], () => '写真がいちばん多かった日'],
    cn_night: [[() => 'いちばん長い会話は夜に始まった。誰も先に寝なかった。', () => '「そろそろ寝よう」を、誰も言わなかった夜。', () => 'あの夜、このトークに「おやすみ」はなかった。'], f => `最長の会話 ${hmJ(f.ses_min)} · ${f.ses_h}時スタート`],
    cn_duet: [[() => 'いちばん長い会話は、ふたりきりだった。ほかはギャラリー。', () => '最長会話の出演者はふたり。残りは観客席。'], f => `最長の会話 ${hmJ(f.ses_min)} · 2人`],
    cn_all: [[() => '最長の会話には全員出席。こんな日はめったにない。', () => 'あの日は、ひとりも欠けなかった。'], f => `最長の会話 ${hmJ(f.ses_min)} · ${f.N}人全員`],
    cn_movie: [[() => 'このトーク、映画2本分の時間をノンストップでしゃべり続けた。', () => '休憩なしのおしゃべりマラソン。全員完走。', () => '途中でトイレに行った人も、戻ってきてまたしゃべった。'], f => `最長の会話 ${hmJ(f.ses_min)}`],
    sm_same: [[() => 'ずっと一緒にいると、話し方まで似てくる。このトークがその証拠。', () => '話し方が似てる仲は、長続きする。'], f => `いちばん似てるペア ${C(f, 'styleMatch').pairs[0].last}%`],
    sm_diff: [[() => '同じトーク、違う話し方。通訳なしでもちゃんと回る。', () => '話し方はバラバラなのに、会話はちゃんと通じるトーク。'], f => `いちばん似てるペア ${C(f, 'styleMatch').pairs[0].last}%`]
  };
  const jaOf = (p, v, f) => { const e = JA[p.id]; if (!e) return null; try { const L = e[0]; return { line: L[v % L.length](f), ev: e[1](f) }; } catch (err) { return null; } };
  function attach(chat, cards, { awards, db, fp } = {}) {
    const local = {}, all = {};
    let f; try { f = feats(chat, { dplus: cards.find(c => c.kind === 'opening')?.dplus }); } catch (e) { f = null; }
    if (!f) return { local, all };
    f.seed = seedOf(chat); f.card = Object.fromEntries(cards.map(c => [c.kind, c]));
    f.shown = new Set(cards.flatMap(c => [c.word, ...(c.words || []).map(w => w.word), ...(c.memes || []).map(m => m.word)]).filter(Boolean));
    const host = awards?.host?.i, duo = awards?.duo ? [awards.duo.a, awards.duo.b].sort().join() : null;
    const slot = new Map(); cards.forEach((c, i) => { const g = c.kind in ALIAS ? ALIAS[c.kind] : c.kind; if (g) slot.set(g, [...(slot.get(g) || []), i]); }); /* 같은 묶음 카드가 둘이면 둘 다 */
    const book = db ? (db.quips = db.quips && db.quips.rooms ? db.quips : { rooms: {}, order: [] }) : null, picked = {};
    const used = new Set(), kinds = new Map(), ppl = new Map(); let named = 0, roles = 0;
    for (const g of ORDER) for (const i of slot.get(g) || []) {
      for (const p of P.filter(x => x.card === g)) {
        let ok = false; try { ok = !!p.cond(f); } catch (e) { ok = false; }
        if (!ok || p.tags.some(t => used.has(t)) || (kinds.get(p.kind) || 0) >= (p.kind === '판정' ? 7 : 4) || p.id in picked) continue;
        const who = p.who(f).filter(x => x != null);
        if (who.some(w => (ppl.get(w) || 0) >= 2) || (who.length && named >= 3) || (p.role && roles >= 1)) continue;
        if (p.role && duo && [...who].sort().join() === duo) continue;
        if (host != null && who.includes(host) && /driver|catch|cpr/.test(p.id)) continue;
        p.tags.forEach(t => used.add(t)); inc(kinds, p.kind);
        new Set(who).forEach(w => inc(ppl, w)); named += who.length ? 1 : 0; roles += p.role ? 1 : 0;
        const v = variant(p, f, book, fp); picked[p.id] = v;
        const q = { line: p.lines[v](f), ev: p.ev(f), id: p.id, v }; const jq = jaOf(p, v, f); if (jq) q.ja = jq;
        if (p.q) local[cards[i].kind] = all[i] = { ...q, local: true }; else all[i] = cards[i].quip = q;
        break;
      }
    }
    if (book && fp) {
      book.rooms[fp] = picked; book.order = book.order.filter(x => x !== fp).concat(fp);
      while (book.order.length > 40) delete book.rooms[book.order.shift()];
    }
    return { local, all };
  }

  const api = { feats, attach, P, J };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.StatQuips = api;
})(typeof self !== 'undefined' ? self : this);

/* 통계 카드 한 줄 (Hans 12-22): 숫자가 말하지 않는 '주장' 한 줄 + 아래 작은 '근거' 줄.
   - 주장 줄에는 숫자를 넣지 않음. 숫자는 근거 줄에만. 수치 읽기 금지.
   - 장난 종류 5가지: 판정 · 법칙 · 의인화 · 이유 · 인용. 한 방에서 같은 종류는 3번까지.
   - 겹침 장부(방 하나): 주제 태그 · 인용한 말은 한 번, 사람 이름이 든 줄은 2줄까지, '역할' 줄(두 사람 짝)은 1줄,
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
  const MEET = /(보자|만나자|모이자|볼까|만날래|언제 ?봐|한번 ?봐|밥 ?먹자|놀자)/u, ARRIVE = /(도착|다 ?왔|어디야|어디임|어디얌|입구|출구|앞이야|앞임|가는 ?중|출발함|출발했)/u;
  const SETTLE = /(정산|입금|송금|계좌|[nN엔]빵|인당|원씩|보내줘)/u, EXAM = /(시험|과제|마감|수행|중간고사|기말)/u;
  const EMO = /^(시발|씨발|개꿀|잘자|히히|에바|레전드|미쳤다|미쳤네|배고파|피곤해?|졸려|힘들어?|미치겠다|짜증|귀찮아?|싫어|좋아|대박|헐|개웃기네|살려줘|집가고싶다|자고싶다|시험|과제)$/u;
  const FILL = new Set('진짜로 정말로 그래서 근데 아닌가 저기 그니까 아니 그럼 그리고 그래 근데요 아 어 음 엥 와 오 올 왜 뭐 걍 일단 혹시 우리 나 너 그거 이거 저거 그게 이게 야'.split(' '));
  const REACT = new Set('ㅇㅇ ㅇㅋ 응 어 헐 ㄹㅇ 오 그래 굿 넹 넵 네 아하 ㅇㅎ 웅 엉 ㄱㄱ ㄴㄴ 오키 ㅇㅈ 와 ㅎㅇ 음 흠 엥 왜 ? ?? ㅋ ㅋㅋ ㅋㅋㅋ ㅋㅋㅋㅋ ㅋㅋㅋㅋㅋ 아 ㄷㄷ'.split(' '));
  const len = s => Array.from(String(s || '').replace(/\s/gu, '')).length;
  const hang = s => (String(s).match(/[가-힣]/gu) || []).length;
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const median = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const most = map => { let k = null, v = -1; for (const [a, b] of map) if (b > v) { k = a; v = b; } return [k, v]; };
  const inc = (map, k, v = 1) => map.set(k, (map.get(k) || 0) + v);
  const info = d => { const x = new Date(BASE + d * 86400000); return { mo: x.getUTCMonth() + 1, wd: (x.getUTCDay() + 6) % 7 }; }; /* wd: 월=0 */

  function okq(s, mx = 12) { return !!s && len(s) >= 1 && Array.from(s).length <= mx && !/^[ㅋㅎ?!.~ㅠㅜ\s@]+$/u.test(s) && !/@|http/u.test(s); }
  function meaningful(s, f, mx = 10) {
    if (!okq(s, mx) || FILL.has(s) || /\d{1,2}[:시]/u.test(s) || /(그래서|근데|는데|인데|하고|해서|니까|아닌가|거든)$/u.test(s)) return false;
    if (f.names.some(p => p.length >= 2 && s.includes(p.slice(-2)))) return false; /* 이름 부르기는 인용하지 않음 */
    return hang(s) >= 3 || (f.txtc.get(s) || 0) >= 3 || /(안녕|ㅎㅇ|하이|헤이|반가|부활|살아|뭐함|머함|뭐해|모해)/u.test(s);
  }
  const react = s => !!s && REACT.has(s.trim());
  /* 받침에 맞는 조사: J(이름,'이','가') */
  function J(w, a, b) { const c = String(w).slice(-1).charCodeAt(0); if (c < 0xAC00 || c > 0xD7A3) return a + '(' + b + ')'; return (c - 0xAC00) % 28 ? a : b; }
  const hm = m => { m = Math.round(m); return m < 60 ? m + '분' : Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : ''); };
  const pc = (v, d = 0) => (v * 100).toFixed(d) + '%';

  function feats(chat, opts = {}) {
    const P = chat.people, N = P.length, M = chat.msgs, n = M.length;
    if (n < 200 || N < 2) return null;
    const pm = Array(N).fill(0), pcs = Array(N).fill(0), kk = Array(N).fill(0), eng = Array(N).fill(0), joker = Array(N).fill(0), starts = Array(N).fill(0), responder = Array(N).fill(0);
    const hours = Array(24).fill(0), days = new Map(), dchars = new Map(), months = new Map(), words = new Map(), nightWords = new Map(), firstUse = new Map(), wordsBy = new Map(), dwords = new Map();
    const meetSay = Array(N).fill(0), arrive = new Map(), settle = Array(N).fill(0), settleIdx = [], txtc = new Map(), startOpen = P.map(() => new Map());
    const weekMsgs = new Map(), weekLaugh = new Map(), examWeeks = new Map(), repBy = P.map(() => []);
    const rep = [], repNight = [], repDay = [], repWe = [], repWd = [];
    const names = P.map(p => String(p).normalize('NFC').toLowerCase());
    let text = 0, short = 0, laughMsg = 0, cry = 0, night = 0, laughNight = 0, day = 0, laughDay = 0, echo = 0, longest = null, run = [null, 0, 0], best = [null, 0, 0];
    let nstarts = 0, unanswered = 0, startNight = 0, totalChars = 0;
    for (let i = 0; i < n; i++) {
      const m = M[i], a = m.a, t = m.t, d = Math.floor(t / DAY), h = Math.floor((t % DAY) / 60), di = info(d), wk = Math.floor(d / 7);
      const s = m.type === 'text' ? String(m.text || '') : '', L = len(s);
      pm[a]++; hours[h]++; inc(days, d); inc(months, di.mo); inc(weekMsgs, wk);
      if (h < 5) night++; else if (h >= 9 && h < 18) day++;
      if (m.type === 'text') {
        text++; pcs[a] += L; totalChars += L; inc(dchars, d, L);
        if (L <= 2) short++;
        const k = (s.match(/ㅋ/gu) || []).length, isl = k >= 2; kk[a] += k;
        if (isl) { laughMsg++; inc(weekLaugh, wk); if (h < 5) laughNight++; else if (h >= 9 && h < 18) laughDay++; }
        if (/ㅠ|ㅜㅜ/u.test(s)) cry++;
        eng[a] += (s.replace(/https?:\/\/\S+/gu, '').match(/[A-Za-z]/g) || []).length;
        if (EXAM.test(s)) inc(examWeeks, wk);
        if (L <= 10) inc(txtc, s.trim());
        for (const w of s.toLowerCase().match(/[가-힣A-Za-z]{2,}/gu) || []) {
          if (STOP.has(w) || names.some(p => p.includes(w) || (p.length >= 2 && w.startsWith(p.slice(-2))))) continue;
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
        if (p.a !== a && gap <= 2 && /ㅋ{2,}/u.test(s) && p.type === 'text' && !/^[ㅋㅎ\s]+$/u.test(p.text || 'x')) joker[p.a]++;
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
    f.open_word = ow && owN >= 5 && !/^[ㅋㅎ?!.ㅠ]+$/u.test(ow) ? ow : null; f.open_word_n = owN;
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
    for (let i = 1; i < act.length; i++) { const g = act[i] - act[i - 1]; if (g > gap) { gap = g; gapDay = act[i]; } if (g >= 4) inc(br, firstOn(act[i]).a); }
    f.gap = gap;
    if (gapDay != null) { const bm = firstOn(gapDay); f.breaker_text = bm.type === 'text' ? String(bm.text || '').trim() : ''; f.comeback_x = days.get(gapDay) / avgday; }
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
  const pat = (card, id, kind, tags, cond, line, ev, o = {}) => P.push({ card, id, kind, tags, cond, line, ev, who: o.who || (() => []), q: !!o.q, role: !!o.role });
  const V = (...opts) => f => opts[f.seed % opts.length](f);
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
  pat('silence', 'sl_revive', '인용', ['침묵'], f => f.gap >= 30 && meaningful(f.breaker_text, f),
    f => `장례식 직전에 '${f.breaker_text}' 한마디로 부활한 방.`, f => `${f.gap}일 침묵 뒤 첫마디`, { q: true });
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
  pat('echo', 'ec_army', '의인화', ['따라'], f => f.echo >= .006, () => '한 명이 말하면 다 같이 복창합니다. 군대식 단톡.', f => `똑같이 따라 친 메시지 ${pc(f.echo, 1)}`);
  pat('english', 'en_branch', '의인화', ['사람:영어'], f => f.eng_share >= .7 && f.eng_total >= .01 && f.N >= 3,
    f => `이 방의 해외 지사장은 ${nm(f, f.eng_top)}입니다.`, f => `영어의 ${pc(f.eng_share)}`, { who: f => [f.eng_top] });
  pat('longest', 'lo_confess', '법칙', ['새벽'], f => f.longest_hour < 5 && f.longest >= 40, () => '가장 긴 고백은 언제나 새벽에 쓰입니다.', f => `최장 메시지 ${f.longest}자 · ${f.longest_hour}시`);
  pat('longest', 'lo_reply', '인용', ['장문', '최장답'], f => react(f.longest_reply) && f.longest >= 80,
    f => `정성 들인 장문에 돌아온 '${f.longest_reply}'. 이 방은 그렇게 단련됩니다.`, f => `${f.longest}자 → '${f.longest_reply}'`, { q: true });
  pat('shortLong', 'sl_zip', '의인화', ['단답'], f => f.short >= .23, () => '이 방은 압축 파일로 대화합니다.', f => `두 글자 이하 ${pc(f.short)}`);
  pat('settlement', 'st_minister', '의인화', ['사람:정산', '돈'], f => f.settle_n >= 5 && f.settler_share >= .6 && f.N >= 3,
    f => `이 방의 재무부 장관은 ${nm(f, f.settler)}. 무보수.`, f => `정산 말의 ${pc(f.settler_share)}`, { who: f => [f.settler] });
  pat('settlement', 'st_wifi', '법칙', ['돈'], f => f.settle_rep != null && f.settle_rep >= Math.max(10, (f.rep || 0) * 2),
    () => '이 방의 법칙: 돈 얘기가 나오면 다들 와이파이가 끊긴다.', f => `정산 말 뒤 첫 답 ${hm(f.settle_rep)} · 평소 ${hm(f.rep || 0)}`);
  pat('milestone', 'ms_line', '인용', ['기념'], f => f.ms && (react(f.ms_text) || meaningful(f.ms_text, f, 8)),
    f => `역사적인 ${f.ms.toLocaleString('ko-KR')}번째 메시지의 대사는 하필 '${f.ms_text}'.`, f => `${f.ms.toLocaleString('ko-KR')}번째 메시지`, { q: true });
  pat('milestone', 'ms_monopoly', '의인화', ['사람:기념'], f => f.ms && f.ms_by === f.top && f.N >= 3,
    f => `기념비도 ${nm(f, f.top)}${J(nm(f, f.top), '이', '가')} 가져갔습니다. 독점 기업.`, f => `${f.ms.toLocaleString('ko-KR')}번째 메시지 · 메시지 1위`, { who: f => [f.top] });

  /* 화면 카드 → 패턴 묶음. 카드에 없는 패턴 묶음은 쓰지 않음 */
  const ALIAS = { personRank: 'talker', chars: 'total', continuous: 'silence', styleMatch: null };
  const ORDER = ['opening', 'peakPeriod', 'total', 'laugh', 'talker', 'replySpeed', 'initiative', 'hours', 'mood', 'burst', 'drip', 'silence', 'meetups', 'word', 'memes', 'echo', 'english', 'shortLong', 'longest', 'settlement', 'milestone'];
  const seedOf = chat => { let h = 2166136261; for (const ch of String(chat.room?.name || '') + '|' + chat.msgs.length) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  /* cards에 한 줄을 붙임. 공개 줄은 card.quip(스냅숏에 남음), 인용 줄은 돌려주는 local[카드 종류]로만(스냅숏 · 저장 이미지 밖). all = 둘 다(화면용).
     awards: 시상식 결과 — 방장 · 듀오와 같은 사람/짝을 다시 부르지 않음 */
  function attach(chat, cards, { awards } = {}) {
    const local = {}, all = {};
    let f; try { f = feats(chat, { dplus: cards.find(c => c.kind === 'opening')?.dplus }); } catch (e) { f = null; }
    if (!f) return { local, all };
    f.seed = seedOf(chat);
    f.shown = new Set(cards.flatMap(c => [c.word, ...(c.words || []).map(w => w.word), ...(c.memes || []).map(m => m.word)]).filter(Boolean));
    const host = awards?.host?.i, duo = awards?.duo ? [awards.duo.a, awards.duo.b].sort().join() : null;
    const slot = new Map(); cards.forEach((c, i) => { const g = c.kind in ALIAS ? ALIAS[c.kind] : c.kind; if (g && !slot.has(g)) slot.set(g, i); });
    const used = new Set(), kinds = new Map(), ppl = new Map(); let named = 0, roles = 0;
    for (const g of ORDER) {
      if (!slot.has(g)) continue;
      for (const p of P.filter(x => x.card === g)) {
        let ok = false; try { ok = !!p.cond(f); } catch (e) { ok = false; }
        if (!ok || p.tags.some(t => used.has(t)) || (kinds.get(p.kind) || 0) >= 3) continue;
        const who = p.who(f).filter(x => x != null);
        if (who.some(w => (ppl.get(w) || 0) >= 2) || (who.length && named >= 2) || (p.role && roles >= 1)) continue;
        if (p.role && duo && [...who].sort().join() === duo) continue;
        if (host != null && who.includes(host) && /driver|catch|cpr/.test(p.id)) continue;
        p.tags.forEach(t => used.add(t)); inc(kinds, p.kind);
        new Set(who).forEach(w => inc(ppl, w)); named += who.length ? 1 : 0; roles += p.role ? 1 : 0;
        const q = { line: p.line(f), ev: p.ev(f), id: p.id }, i = slot.get(g);
        if (p.q) local[cards[i].kind] = all[i] = { ...q, local: true }; else all[i] = cards[i].quip = q;
        break;
      }
    }
    return { local, all };
  }

  const api = { feats, attach, P, J };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.StatQuips = api;
})(typeof self !== 'undefined' ? self : this);

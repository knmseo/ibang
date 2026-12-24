/* 엔진 일부 — 통계 계산과 통계 카드 후보. engine.js가 필요한 것을 넘겨 불러 씀 (브라우저 · 워커에선 engine.js보다 먼저 실음) */
(function (root) {
  'use strict';
  function part({ BASE_DAY, CHO_ONLY, EMOJI_RE, EMOTE_WORDS, EVERYDAY, KW, ONE_SYL, TYPOS, dayInfo, hasAny, maskLine, median }) {
  /* 일본어 방: 웃음 · 울음 · 낱말 자르기는 phrases.js가 방 언어에 맞춰 줌 (Hans 12-24) */
  const Ph = typeof module !== 'undefined' && module.exports ? require('./phrases.js') : root.Phrases;
  const useLang = chat => { const l = Ph.chatLang(chat); Ph.setLang(l); return l; };
  // ---------- 수치 계산 ----------
  const SESSION_GAP = 360;
  // Fixed expression sample, not a general Korean spelling checker.
  // Require Korean word boundaries; inspect occurrences, not whole messages.
  const SPACING_FORMS=[
    ['할수 있다','할 수 있다'],['할수있다','할 수 있다'],
    ['할것 같다','할 것 같다'],['할것같다','할 것 같다'],
    ['할줄 안다','할 줄 안다'],['할줄안다','할 줄 안다'],
    ['할때','할 때'],['할 수 밖에 없다','할 수밖에 없다'],
    ['할수밖에 없다','할 수밖에 없다'],['할수밖에없다','할 수밖에 없다'],
    ['몇개','몇 개'],['한지가 오래됐다','한 지가 오래됐다'],
    ['하는중','하는 중']
  ];
  const spacingMap=new Map();
  for(const [bad,good] of SPACING_FORMS){spacingMap.set(bad,false);spacingMap.set(good,true);}
  const spacingRE=new RegExp('(?<![\\p{L}\\p{N}])(?:'+[...spacingMap.keys()].sort((a,b)=>b.length-a.length).join('|')+')(?![\\p{L}\\p{N}])','gu');
  function spacingCounts(text){
    let checked=0,correct=0;
    // Ignore URLs; do not judge spelling in links.
    for(const m of text.replace(/https?:\/\/\S+|www\.\S+/giu,'').matchAll(spacingRE)){checked++;if(spacingMap.get(m[0]))correct++;}
    return {checked,correct};
  }
  // Monday through Sunday fully inside the first/last observed date.
  // This assumes the export is continuous between those dates.
  function weekdayPattern(p,first,last){
    const start=first+((8-dayInfo(first).wd)%7), wins=Array(7).fill(0);
    let weeks=0;
    for(let d=start;d+6<=last;d+=7){
      const a=Array.from({length:7},(_,i)=>p.perDay[d+i]||0);
      const max=Math.max(...a);weeks++;
      if(max>0&&a.filter(x=>x===max).length===1)wins[a.indexOf(max)]++;
    }
    const n=Math.max(...wins);
    return {weeks,wins:n,weekday:n?['월','화','수','목','금','토','일'][wins.indexOf(n)]:null};
  }

  // A full calendar month is contained in the observed date span, not proof of export completeness.
  function monthComparisons(monthly,first,last){
    const full=[];
    for(let m=1;m<=12;m++){
      const a=(Date.UTC(2026,m-1,1)-BASE_DAY)/86400000,b=(Date.UTC(2026,m,1)-BASE_DAY)/86400000-1;
      if(a>=first&&b<=last)full.push({m,v:monthly[m]||0});
    }
    function compare(a,b){
      const avg=x=>x.reduce((s,v)=>s+v.v,0)/x.length;
      const before=avg(a),after=avg(b);
      return {before,after,from:a.map(x=>x.m),to:b.map(x=>x.m),growth:before>0?(after-before)/before*100:null};
    }
    let growth=null,year=null,drop=null;
    for(let i=0;i+6<=full.length;i++){
      const x=compare(full.slice(i,i+3),full.slice(i+3,i+6));
      if(x.growth!=null&&(!growth||x.growth>growth.growth))growth=x;
    }
    if(full.length>=6){
      year=compare(full.slice(0,3),full.slice(-3));
      drop=compare(full.slice(-6,-3),full.slice(-3));
    }
    return {full,growth,year,drop};
  }
  // Count non-overlapping consecutive same-author groups, 3+ normalized identical messages.
  // Text with explicit quote markers is excluded; export formats lack reliable quote metadata.
  function spamCounts(chat){
    const counts=Array(chat.people.length).fill(0),msgs=chat.msgs;
    function norm(m){
      if(m.type!=='text'||/^\s*(?:>|인용[:：]|답장[:：]|quoted:)/imu.test(m.text))return '';
      return m.text.normalize('NFKC').toLowerCase().replace(/\s+/gu,'').replace(/[.!?,~…]+$/gu,'');
    }
    for(let i=0;i<msgs.length;){
      const key=norm(msgs[i]);if(!key){i++;continue;}
      let j=i+1;
      while(j<msgs.length&&msgs[j].a===msgs[i].a&&msgs[j].t-msgs[i].t<=1&&norm(msgs[j])===key)j++;
      if(j-i>=3)counts[msgs[i].a]++;
      i=j;
    }
    return counts;
  }

  // Sorted consecutive activity units; use the same units for display and verdict.
  function consecutiveRuns(values){
    const runs=[];
    for(const v of [...new Set(values)].sort((a,b)=>a-b)){
      const last=runs[runs.length-1];
      if(last&&v===last[0]+last[1])last[1]++;
      else runs.push([v,1]);
    }
    return runs;
  }
  const longestRun=runs=>runs.reduce((max,r)=>Math.max(max,r[1]),0);
  function compute(chat) {
    const LANG = useLang(chat);
    const ppl = chat.people, msgs = chat.msgs, N = ppl.length;
    const M = ppl.map(() => ({ msgs: 0, text: 0, days: new Set(), kk: 0, kkRun: 0, kkDays: new Set(), kkMulti: 0, kkMonth: {}, q: 0, ex: 0, mix: 0, tilde: 0, ell: 0, gg: 0, cho: 0, punct: 0, emoMsgs: 0, emoSet: new Set(), emoticon: 0, photos: 0, long200: 0, maxLen: 0, sess: 0, dawn: 0, dawnDays: new Set(), h2Days: new Set(), early: 0, earlyDays: new Set(), eve: 0, amFirst: 0, wkFirst: 0, perDay: {}, kw: {}, kwDays: {}, kwSess: {}, settleStart: 0, typo: 0, checked: 0, spacingChecked:0, spacingCorrect:0, replies: [], wkReplies: 0, oneSylR: 0, kSingleR: 0, first: null, last: null, maxGap: 0, lastDay: null, weekSet: new Set(), dawnLongSess: 0 }));
    let sessions = []; let prev = null; let cur = null;
    msgs.forEach((m, idx) => {
      const p = M[m.a]; const d = Math.floor(m.t / 1440), mi = m.t % 1440, h = Math.floor(mi / 60); const di = dayInfo(d);
      if (!prev || m.t - prev.t >= SESSION_GAP) { cur = { start: m.t, end: m.t, starter: m.a, members: new Set(), n: 0, kw: {} }; sessions.push(cur); p.sess++; }
      cur.end = m.t; cur.members.add(m.a); cur.n++;
      p.msgs++; p.days.add(d); p.weekSet.add(Math.floor((d + 4) / 7)); p.perDay[d] = (p.perDay[d] || 0) + 1;
      if (p.first == null) p.first = d; if (p.lastDay != null && d - p.lastDay > p.maxGap) p.maxGap = d - p.lastDay; p.lastDay = d; p.last = d;
      if (h < 7) { p.dawn++; p.dawnDays.add(d); } if (h === 2) p.h2Days.add(d); if (h === 5 || h === 6) { p.early++; p.earlyDays.add(d); } if (h >= 18) p.eve++;
      if (m.type === 'photo') p.photos++; else if (m.type === 'emoticon') p.emoticon++;
      if (m.type === 'text') {
        const t = m.text; p.text++;
        const spacing=spacingCounts(t);p.spacingChecked+=spacing.checked;p.spacingCorrect+=spacing.correct;
        const runs = LANG === 'ja' ? (t.match(/笑+|草+|[wｗ]{2,}|😂+|🤣+/gu) || []) : (t.match(/ㅋ+/g) || []); const kc = Ph.laughN(t);
        if (kc) { p.kk += kc; p.kkDays.add(d); const key = di.y + '-' + di.mo; p.kkMonth[key] = (p.kkMonth[key] || 0) + 1; }
        runs.forEach((s) => { if (s.length > p.kkRun) p.kkRun = s.length; }); if (runs.length >= 2) p.kkMulti++;
        p.q += (t.match(/\?/g) || []).length; p.ex += (t.match(/!/g) || []).length;
        if (/\?!|!\?/.test(t)) p.mix++; if (/~$/.test(t)) p.tilde++; if (/(\.\.\.|…)$/.test(t)) p.ell++;
        if (t === 'ㄱㄱ') p.gg++; if (CHO_ONLY.test(t.replace(/\s/g, ''))) p.cho++; if (/[?!~]|\.\.\./.test(t)) p.punct++;
        const em = t.match(EMOJI_RE) || []; if (em.length) { p.emoMsgs++; em.forEach((e) => p.emoSet.add(e)); }
        const len = t.replace(/\s/g, '').length; if (len >= 200) p.long200++; if (len > p.maxLen) p.maxLen = len;
        for (const k in KW) if (hasAny(t, KW[k])) { p.kw[k] = (p.kw[k] || 0) + 1; (p.kwDays[k] = p.kwDays[k] || new Set()).add(d); (p.kwSess[k] = p.kwSess[k] || new Set()).add(sessions.length); if (k === 'settle' && !cur.kw.settle) { cur.kw.settle = 1; p.settleStart++; } }
        if (hasAny(t, KW.settle) && hasAny(t, KW.amount)) { p.kw.amountSettle = (p.kw.amountSettle || 0) + 1; (p.kwSess.amountSettle = p.kwSess.amountSettle || new Set()).add(sessions.length); }
        let checkable = false, bad = false; for (const [b, g] of TYPOS) { if (t.indexOf(b) >= 0) { checkable = true; bad = true; } else if (t.indexOf(g) >= 0) checkable = true; }
        if (checkable) { p.checked++; if (bad) p.typo++; }
      }
      // 직접 응답: 1:1에서만 귀속
      if (N === 2 && prev && prev.a !== m.a && m.t - prev.t < SESSION_GAP) {
        const dl = m.t - prev.t; p.replies.push(dl); if (di.wd === 0 || di.wd === 6) p.wkReplies++;
        if (m.type === 'text') { if (ONE_SYL.indexOf(m.text) >= 0) p.oneSylR++; if (m.text === 'ㅋ' || (LANG === 'ja' && /^[wｗ笑草]$/u.test(m.text))) p.kSingleR++; }
      }
      prev = m;
    });
    // 읽음 여부는 알 수 없으므로 긴 답장 공백만 추정한다 (1:1).
    M.forEach(p=>{p.longReply=0;p.replyTurns=0;});
    if(N===2){
      const overlapsSleep=(a,b)=>{for(let d=Math.floor(a/1440);d<=Math.floor(b/1440);d++){if(a<d*1440+480&&b>d*1440+60)return true;}return false;};
      const baselines=M.map(p=>median(p.replies));
      for(let i=1;i<msgs.length;i++){
        const a=msgs[i-1],b=msgs[i];if(a.a===b.a)continue;
        const p=M[b.a],base=baselines[b.a],gap=b.t-a.t;
        if(overlapsSleep(a.t,b.t))continue;
        p.replyTurns++;
        if(base!=null&&gap>=360&&gap>=5*base)p.longReply++;
      }
    }
    // 하루 첫 메시지
    const byDay = {}; msgs.forEach((m) => { const d = Math.floor(m.t / 1440); if (!(d in byDay)) byDay[d] = m; });
    const roomDays = Object.keys(byDay).map(Number); let wkDays = 0;
    roomDays.forEach((d) => { const m = byDay[d]; const h = Math.floor((m.t % 1440) / 60); const wd = dayInfo(d).wd; if (h >= 7 && h < 12) M[m.a].amFirst++; if (wd === 0 || wd === 6) { wkDays++; M[m.a].wkFirst++; } });
    sessions.forEach((s) => { if (s.end - s.start >= 60) { const sh = Math.floor((s.start % 1440) / 60), eh = Math.floor((s.end % 1440) / 60); const crossesDawn = eh < 7 || sh < 7 || Math.floor(s.end / 1440) > Math.floor(s.start / 1440); if (crossesDawn) s.members.forEach((a) => M[a].dawnLongSess++); } });
    // 최장 연속 주
    M.forEach(p=>{p.weekRuns=consecutiveRuns(p.weekSet);p.weekStreak=longestRun(p.weekRuns);});
    const firstDay=Math.floor(msgs[0].t/1440),lastDay=Math.floor(msgs[msgs.length-1].t/1440);
    M.forEach(p=>{p.weekdayPattern=weekdayPattern(p,firstDay,lastDay);});
    // 방 수치
    const allDays = [...new Set(msgs.map((m) => Math.floor(m.t / 1440)))].sort((a, b) => a - b);
    const dayRuns=consecutiveRuns(allDays),streak=longestRun(dayRuns);
    let gap = 0, gapAfter = null; for (let i = 1; i < msgs.length; i++) { const g = msgs[i].t - msgs[i - 1].t; if (g > gap) { gap = g; gapAfter = msgs[i]; } }
    const monthly = {}; msgs.forEach((m) => { const x = dayInfo(Math.floor(m.t / 1440)); const k = x.mo; monthly[k] = (monthly[k] || 0) + 1; });
    const comparisons=monthComparisons(monthly,firstDay,lastDay),spam=spamCounts(chat);
    M.forEach((p,i)=>{p.spamGroups=spam[i];p.silenceBreak=gapAfter?.a===i?gap/1440:0;});
    const room = { comparisons, total: msgs.length, days: allDays.length, streak: streak, dayRuns, maxGapDays: gap / 1440, gapBreaker: gapAfter ? gapAfter.a : null, gapBreakDay: gapAfter ? Math.floor(gapAfter.t / 1440) : null, first: msgs[0], monthly: monthly, sessions: sessions.length, wkDays: wkDays };
    // 쌍 (1:1)
    let pair = null;
    if (N === 2) {
      const d0 = M[0].days, d1 = M[1].days; let both = 0; d0.forEach((d) => { if (d1.has(d)) both++; }); const union = new Set([...d0, ...d1]).size;
      let relay = 0, best = 0, lastA = -1; msgs.forEach((m) => { const lo = m.type === 'text' && Ph.onlyLaugh(m.text); if (lo && m.a !== lastA) { relay++; lastA = m.a; } else if (lo) { relay = 1; lastA = m.a; } else { relay = 0; lastA = -1; } if (relay > best) best = relay; });
      let restarts = 0; for (let i = 1; i < msgs.length; i++) if (msgs[i].t - msgs[i - 1].t >= 30 * 1440) restarts++;
      const activityMonths=M.map(p=>new Set([...p.days].map(d=>dayInfo(d).mo)));
      const sharedMonths=[...activityMonths[0]].filter(m=>activityMonths[1].has(m)).length;
      pair = { both: both, overlap: union ? both / union : 0, relay: best, messages: msgs.length, share0: M[0].msgs / msgs.length, restarts: restarts, span: allDays.length ? allDays[allDays.length - 1] - allDays[0] : 0, months: sharedMonths, maxGap: gap / 1440 };
    }
    return { M: M, room: room, pair: pair, sessions: sessions };
  }

  // 3 fixed cards + up to 5 high-signal cards. All values derived locally.
  const isInvitation=s=>/^(?:초대(?:했습니다|하였습니다|되었습니다)?[.!]?|[^\n]+님이\s+[^\n]*초대(?:했습니다|하였습니다|했어요|하셨습니다)[.!]?|[^\n]+님을\s+초대(?:했습니다|하였습니다)[.!]?|(?:you|.+?) (?:invited|added) .+?(?: to (?:the|this) (?:group|chat))?[.!]?)$/iu.test(String(s??'').trim());
  const isEmoticonText=s=>{
    const t=String(s??'').trim();
    if(/^(?:[\[<(（]\s*)?(?:이모티콘|스티커|emoticon|sticker(?: omitted)?|スタンプ)(?:\s*[\])>）])?$/iu.test(t))return true;
    return /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(t)&&/^[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200d\ufe0e\ufe0f\u20e3\u{e0020}-\u{e007f}0-9#*\s]+$/u.test(t);
  };
  /* 통계 화면 설정 (Hans 결정): 순서는 고정, 항목마다 켜고 끔. 숫자가 있으면 모두 보여 줌 */
  const STATS={
    order:['chars','milestone','laugh','photos','talker','personRank','replySpeed','initiative','styleMatch','hours','mood','burst','drip','photoDay','percentile','continuous','meetups','word','memes','longest','silence','settlement','tagged','english'],
    on:{opening:true,peakPeriod:true,total:true,chars:true,laugh:true,photos:true,talker:true,hours:true,burst:true,drip:true,photoDay:true,percentile:true,continuous:true,
      word:true,milestone:true,initiative:true,styleMatch:true,mood:true,meetups:true,memes:true,personRank:true,replySpeed:true,longest:true,silence:true,settlement:true,tagged:true,english:true}
  };
  /* ---------- 복잡한 통계 (개편안 1–7). 모두 기기 안에서, 규칙과 셈으로 ---------- */
  /* 일본어 방: 문고본 한 권 ≈ 10만 자(흔히 쓰는 어림)로 셈 (Hans 12-24) */
  const BOOKS_JA=[{name:'문고본 1권',chars:100000},{name:'문고본 3권',chars:300000},{name:'문고본 10권',chars:1000000},{name:'문고본 30권',chars:3000000},{name:'문고본 100권',chars:10000000}];
  const BOOKS_KO=[ /* 추정 분량(공백 뺀 글자): 쪽수 × 쪽당 글자 수로 어림. 값은 여기서만 고침 */
    {name:'어린 왕자',chars:50000},{name:'데미안',chars:120000},{name:'해리 포터와 마법사의 돌',chars:230000},
    {name:'삼국지 10권',chars:2400000},{name:'토지 20권',chars:6200000}];
  const MEET_WORDS=/보자|만나|언제\s?와|언제\s?(?:와|올|도착)|만나자|만날래|만날까|만나서|몇\s?시에|어디서\s?볼까|어디서\s?봐|이따\s?봐|(?:내일|이따|그때|거기서|주말에?|[월화수목금토일]요일에?)\s?보자|어디야|어디쯤|도착|다\s?왔어|다\s?옴|거의\s?다|몇\s?번\s?출구|앞이야|앞인데|출발|가는\s?중|가고\s?있어|곧\s?가|지금\s?감|늦을\s?듯|늦을\s?것\s?같|기다려|나와|会おう|会お|会える|会いたい|集合|待ち合わせ|着いた|もう着く|今どこ|どこにいる|向かってる|向かう|遅れる|遅刻|何時に|何時集合|改札|出口|飲み行こ|飲みいこ|行こう|行こ/u;
  const MOOD={laugh:{test:s=>Ph.hasLaugh(s)},sad:{test:s=>Ph.hasSad(s)},complain:/짜증|힘들|피곤|미치겠|망했|우울|스트레스|빡치|지친|疲れ|しんどい|だるい|ダルい|無理|最悪|ストレス|むかつく|ムカつく|きつい|キツい/u,deadline:/시험|마감|야근|과제|중간고사|기말|발표|출근|試験|テスト|締め切り|締切|〆切|残業|課題|レポート|発表|出勤|バイト/u,happy:/좋다|좋아|행복|최고|맛있|신난|재밌|嬉しい|うれしい|幸せ|最高|美味しい|おいしい|うまい|楽しい|たのしい|面白い|おもろ/u};
  function complexStats(chat,stop){
    const msgs=chat.msgs,P=chat.people,N=P.length,n=msgs.length,out=[];
    if(n<2)return out;
    const day=t=>Math.floor(t/1440),month=t=>dayInfo(day(t)).mo,hourOf=t=>Math.floor((((t%1440)+1440)%1440)/60);
    const isText=m=>m.type==='text'&&typeof m.text==='string';
    const median2=a=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y),k=s.length>>1;return s.length%2?s[k]:(s[k-1]+s[k])/2;};
    /* 1. 대화 주도권: 2시간 넘게 끊기면 새 대화. 3개 미만 · 혼자인 대화는 뺌 */
    {
      const opens=Array(N).fill(0),closes=Array(N).fill(0),sent=Array(N).fill(0),answered=Array(N).fill(0);
      let start=0,convs=0;
      const close=end=>{const seen=new Set();for(let k=start;k<=end;k++)seen.add(msgs[k].a);if(end-start+1>=3&&seen.size>=2){opens[msgs[start].a]++;closes[msgs[end].a]++;convs++;}};
      for(let i=1;i<=n;i++)if(i===n||msgs[i].t-msgs[i-1].t>=120){close(i-1);start=i;}
      const nextOther=Array(n).fill(-1);
      for(let i=n-2;i>=0;i--)nextOther[i]=msgs[i+1].a!==msgs[i].a?i+1:nextOther[i+1];
      for(let i=0;i<n;i++){sent[msgs[i].a]++;const j=nextOther[i];if(j>=0&&msgs[j].t-msgs[i].t<=5)answered[msgs[i].a]++;}
      const people=P.map((name,i)=>({name,opens,closes,answered:sent[i]?Math.round(answered[i]/sent[i]*1000)/10:0,sent:sent[i]})).map((x,i)=>({name:x.name,opens:opens[i],closes:closes[i],answered:x.answered})).filter((x,i)=>sent[i]>0).sort((a,b)=>b.opens-a.opens||b.closes-a.closes);
      out.push(['initiative','people',60,{people,conversations:convs},convs>=1]);
    }
    /* 2. 예상 달성: 지금까지 쓴 글자와 최근 90일 속도로 다음 책까지 */
    {
      let total=0,recent=0;const last=msgs[n-1].t;
      for(const m of msgs)if(isText(m)){const L=Array.from(m.text.replace(/\s/gu,'')).length;total+=L;if(last-m.t<=90*1440)recent+=L;}
      const spanDays=Math.min(90,Math.max(1,day(last)-day(msgs[0].t)+1)),pace=recent/spanDays;
      const BOOKS=Ph.lang()==='ja'?BOOKS_JA:BOOKS_KO;
      const done=BOOKS.filter(b=>b.chars<=total),next=BOOKS.find(b=>b.chars>total)||null;
      const etaDays=next&&pace>0?Math.ceil((next.chars-total)/pace):null;
      let eta=null;if(etaDays!=null&&etaDays<36500){const d=dayInfo(day(last)+etaDays);eta={y:d.y,mo:d.mo,days:etaDays};}
      const top=done[done.length-1]||null;
      out.push(['milestone','volume',58,{total,pace:Math.round(pace),books:BOOKS.map(b=>({name:b.name,chars:b.chars,done:b.chars<=total})),top:top?{name:top.name,times:Math.round(total/top.chars*10)/10}:null,next:next?{name:next.name,chars:next.chars,progress:Math.round(total/next.chars*1000)/10}:null,eta,estimated:true},total>0]);
    }
    /* 3. 유행어 생애: 대화 중간에 생겨 여러 사람이 돌려 쓴 말 최대 5개.
       여러 낱말은 조사를 떼고 묶음(분위기가 좋아 · 분위기는 좋아 · 분좋 → 한 말), 누구나 쓰는 말(사랑해 · 고마워 …)과 한 해 내내 고르게 쓰는 말은 뺌 */
    {
      const R=typeof module!=='undefined'&&module.exports?require('./phrases.js'):root.Phrases;
      const common=new Set([...(R&&R.memeCommon||[]),...stop]),key=R&&R.phraseKey,abbrOf=R&&R.phraseAbbr;
      const lex=new Map(),abbr=new Map(),nameSet=new Set(P.flatMap(x=>String(x).trim().split(/\s+/u)).filter(Boolean));
      const row=k=>{let r=lex.get(k);if(!r){r={count:0,whole:0,solo:0,born:Infinity,days:new Set(),people:new Map(),months:Array(12).fill(0),weeks:new Map(),first:null,last:null,forms:new Map(),wforms:new Map()};lex.set(k,r);}return r;};
      const hit=(r,i,m,form,solo,whole)=>{r.count++;if(whole)r.whole++;if(solo)r.solo++;r.born=Math.min(r.born,i);r.days.add(day(m.t));r.people.set(m.a,(r.people.get(m.a)||0)+1);r.months[month(m.t)-1]++;
        if(!r.first)r.first={a:m.a,t:m.t};r.last={t:m.t};r.forms.set(form,(r.forms.get(form)||0)+1);if(whole)r.wforms.set(form,(r.wforms.get(form)||0)+1);const wk=Math.floor(day(m.t)/7);r.weeks.set(wk,(r.weeks.get(wk)||0)+1);};
      for(let i=0;i<n;i++){
        const m=msgs[i];if(!isText(m))continue;
        const txt=m.text.trim();if(txt.length>40)continue;
        const clean=txt.normalize('NFC').replace(/[ㅋㅎㅠㅜ]+|[\s,.!?~…]+$/gu,'').trim(),squash=(clean.match(/[가-힣]/gu)||[]).join('');
        const toks=clean.match(/[가-힣]{1,}/gu)||[];if(!toks.length)continue;
        const seen=new Set();
        /* 짧은 메시지 통째(여러 낱말이면 조사 뗀 묶음 키) */
        if(/^[가-힣\s]+$/.test(clean)&&squash.length>=2&&clean.length<=14&&!common.has(clean)&&!common.has(squash)){
          const k=toks.length>1&&key?key(toks):squash;
          if(k.length>=2&&!common.has(k)){seen.add(k);hit(row(k),i,m,clean,true,true);if(toks.length>1&&abbrOf)abbr.set(abbrOf(toks),k);}
        }
        /* 낱말 앞부분(신조어) */
        for(const t of toks)if(t.length>=2)for(let L=2;L<=Math.min(4,t.length);L++){const k=t.slice(0,L);if(seen.has(k)||common.has(k)||common.has(t))continue;seen.add(k);hit(row(k),i,m,t,squash.length<=k.length+2,false);}
      }
      /* 줄임말(분좋)을 원래 말(분위기좋)에 합침 */
      for(const [ab,full] of abbr){const a=lex.get(ab),f=lex.get(full);if(!a||!f||a===f)continue;
        f.count+=a.count;f.whole+=a.whole;f.solo+=a.solo;f.born=Math.min(f.born,a.born);a.days.forEach(d=>f.days.add(d));a.people.forEach((v,p)=>f.people.set(p,(f.people.get(p)||0)+v));a.months.forEach((v,k)=>f.months[k]+=v);a.forms.forEach((v,fm)=>f.forms.set(fm,(f.forms.get(fm)||0)+v));a.wforms.forEach((v,fm)=>f.wforms.set(fm,(f.wforms.get(fm)||0)+v));a.weeks.forEach((v,wk)=>f.weeks.set(wk,(f.weeks.get(wk)||0)+v));
        if(a.first&&(!f.first||a.first.t<f.first.t))f.first=a.first;if(a.last&&(!f.last||a.last.t>f.last.t))f.last=a.last;lex.delete(ab);}
      const PARTICLE_END=/(?:이랑|에서|으로|하고|은|는|이|가|을|를|도|만|의|에|로|랑)$/u;
      const minCount=8,picked=[];
      const cands=[...lex].filter(([w,r])=>{
        const whole=r.whole>=r.count*.5,born=r.born/n,active=r.months.filter(v=>v>0);
        if(r.count<minCount||r.days.size<3||r.people.size<2)return false;
        if([...nameSet].some(nm=>nm.length>=2&&(w.includes(nm)||nm.includes(w))))return false;
        /* 유행은 오르내림이 있음: 가장 많은 달이 평균의 1.6배 미만이면 늘 쓰는 말 */
        if(active.length>=4&&Math.max(...active)<1.6*active.reduce((a,b)=>a+b,0)/active.length)return false;
        /* 유행어는 대화 도중에 생김: 처음부터 있던 말(통째 말은 앞 10%, 낱말은 앞 20%)은 평범한 말 */
        return whole?(w.length>=2&&born>=.1):(r.solo>=r.count*.3&&born>=.2);
      }).sort((a,b)=>b[1].count*b[1].people.size-a[1].count*a[1].people.size);
      for(const [w,r] of cands){if(picked.length>=5)break;if(picked.some(p=>p.key.startsWith(w)||w.startsWith(p.key)||p.all.some(f=>f.replace(/\s/g,'').includes(w))))continue;
        const forms=[...r.forms].sort((a,b)=>b[1]-a[1]).map(x=>x[0]),wf=[...r.wforms].sort((a,b)=>b[1]-a[1]).map(x=>x[0]),peak=r.months.indexOf(Math.max(...r.months));
        /* 통째 말이면 가장 많이 쓴 모양, 낱말 신조어면 그 앞부분. '같은 말'은 통째로 쓴 다른 모양만 */
        /* 낱말 앞부분은 잘린 채 보이지 않게 늘림: 그 앞부분으로 시작한 낱말의 75% 이상이 같은 더 긴 앞부분을 쓰면 그만큼 늘림(과메 → 과메기, 조사 붙은 과메기가 · 과메기는도 과메기) */
        const grow=k=>{let best=k,tot=0;r.forms.forEach(v=>{tot+=v;});for(let L=k.length+1;L<=8;L++){const c=new Map();r.forms.forEach((v,f)=>{const t=f.replace(/\s/g,'');if(t.startsWith(best)&&t.length>=L)c.set(t.slice(0,L),(c.get(t.slice(0,L))||0)+v);});const top=[...c].sort((x,y)=>y[1]-x[1])[0];if(!top||top[1]<tot*.75)break;best=top[0];}return PARTICLE_END.test(best)&&best.length>k.length?best.replace(PARTICLE_END,'')||best:best;};
        const word=r.whole>=r.count*.5&&wf.length?wf[0]:grow(w);
        picked.push({key:w,all:forms,weeks:r.weeks,word,variants:wf.filter(f=>f!==word).slice(0,3),starter:P[r.first.a],born:{mo:month(r.first.t),da:dayInfo(day(r.first.t)).da},peak:peak+1,last:{mo:month(r.last.t),da:dayInfo(day(r.last.t)).da},users:r.people.size,count:r.count,monthly:r.months});}
      /* 자세한 그래프: 주 단위, 가장 먼저 생긴 유행어 2주 전부터 마지막 메시지까지 */
      let chart=null;
      if(picked.length){
        const first=Math.max(Math.floor(day(msgs[0].t)/7),Math.min(...picked.map(p=>Math.min(...p.weeks.keys())))-2),last=Math.floor(day(msgs[n-1].t)/7);
        const ticks=[];let prevMo=-1;for(let w2=first;w2<=last;w2++){const mo2=dayInfo(w2*7).mo;if(mo2!==prevMo){ticks.push({i:w2-first,label:mo2+'월'});prevMo=mo2;}}
        chart={weeks:last-first+1,ticks};picked.forEach(p=>{p.weekly=Array.from({length:last-first+1},(_,k)=>p.weeks.get(first+k)||0);});
      }
      out.push(['memes','language',66,{memes:picked.map(({key,all,weeks,...x})=>x),chart},picked.length>=1]);
    }
    /* 4. 말투 유사도: 가장 많이 말한 6명, 기간마다 버로스 델타 + 2차원 말투 지도 */
    {
      const counts=Array(N).fill(0);for(const m of msgs)counts[m.a]++;
      const top=counts.map((v,i)=>[v,i]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,6).map(x=>x[1]);
      const monthly=top.map(i=>{const c=Array(12).fill(0);for(const m of msgs)if(m.a===i)c[month(m.t)-1]++;return c;});
      const busy=monthly.map(c=>median2(c.filter(v=>v>0)));
      const quarter=busy.filter(v=>v>=30).length<2, /* 달마다 그리려면 두 명 이상이 한 달 30개쯤 말해야 함 (아니면 분기) */per=quarter?4:12,bin=t=>quarter?Math.floor((month(t)-1)/3):month(t)-1;
      /* 문체 계량(stylometry) · 버로스 델타(Burrows' Delta), 말투만 보도록 (Hans 12-24: 말투 계산 개선).
         예전엔 글자 2개 묶음을 다 셌더니 같은 시기에 같은 얘기를 하면(주제) 말투가 닮았다고 나왔음 → 주제 글자는 빼고 말버릇만 셈.
         ㄱ. 말끝 · 말머리: 메시지 끝 1~2글자(-요$ · -임$ · ㅋㅋ$ · ?$), 첫 글자(^ㅇ · ^아) — 메시지 하나당 몇 번
         ㄴ. 기호 묶음: 자모 · 문장부호 · 이모지가 낀 2글자 묶음(ㅋㅋ · ㅠㅠ · ?? · ~ · ..). 한글 음절끼리 · 영어끼리 묶음은 주제라 뺌
         ㄷ. 버릇 비율: ㅋ · ㅎ · ㅠ 쓰는 메시지, 물음표 · 느낌표 · 물결 · 마침표, 이모지 · 영어 · 숫자, 자모만 쓴 메시지, 띄어쓰기 없음, 길이 구간
         세 무리를 각각 z점수 맨해튼 거리로 재서 같은 무게로 평균(특징 수가 많은 무리가 결과를 휩쓸지 않게).
         같은 글자 반복은 3개까지만(ㅋㅋㅋㅋ → ㅋㅋㅋ). 멤버 이름 글자는 뺌(서로 부르는 말이 말투로 잡히지 않게) */
      const K=160,minN=15;
      const SYL=/[\uac00-\ud7a3]/u,LAT=/[a-z]/,JAMO=/[\u3131-\u318e]/u,EMO=/\p{Extended_Pictographic}/u;
      const norm=t=>t.toLowerCase().replace(/\s+/g,' ').replace(/(.)\1{3,}/gu,'$1$1$1').trim();
      const nameCh=new Set();for(const nm of P)for(const ch of Array.from(String(nm).toLowerCase()))if(SYL.test(ch))nameCh.add(ch);
      const styleGrams=t=>{const a=Array.from(t),g=[],L=a.length;if(!L)return g;
        const ok=ch=>!nameCh.has(ch);
        if(ok(a[L-1]))g.push('$'+a[L-1]);if(L>=2&&ok(a[L-1])&&ok(a[L-2]))g.push('$'+a[L-2]+a[L-1]);if(ok(a[0]))g.push('^'+a[0]);
        for(let i=0;i+1<L;i++){const x=a[i],y=a[i+1];if(x===' '&&y===' ')continue;const sx=SYL.test(x)||LAT.test(x)||x===' ',sy=SYL.test(y)||LAT.test(y)||y===' ';if(sx&&sy)continue;g.push('~'+x+y);}
        return g;};
      const HAB=[t=>/ㅋ/.test(t),t=>/ㅎ/.test(t),t=>/[ㅠㅜ]/.test(t),t=>/\?/.test(t),t=>/!/.test(t),t=>/[~∼]/.test(t),t=>/\.$/.test(t),t=>/\.\./.test(t),t=>/[?!]{2}/.test(t),
        t=>EMO.test(t),t=>/[a-z]{2}/.test(t),t=>/\d/.test(t),t=>!SYL.test(t)&&JAMO.test(t),t=>!/ /.test(t),t=>!/ /.test(t)&&Array.from(t).length>10,
        t=>Array.from(t).length<=3,t=>{const n=Array.from(t).length;return n>3&&n<=10;},t=>{const n=Array.from(t).length;return n>10&&n<=25;},t=>Array.from(t).length>25];
      const raw=new Map(),allG=new Map();
      for(const m of msgs){if(!isText(m)||!top.includes(m.a))continue;const t=norm(m.text);if(!t)continue;const k=m.a+'|'+bin(m.t);let pf=raw.get(k);if(!pf)raw.set(k,pf={n:0,c:new Map(),h:HAB.map(()=>0)});
        pf.n++;for(const g of new Set(styleGrams(t))){pf.c.set(g,(pf.c.get(g)||0)+1);allG.set(g,(allG.get(g)||0)+1);}HAB.forEach((f,d)=>{if(f(t))pf.h[d]++;});}
      const famOf=g=>g[0]==='~'?1:0;
      const feats=[...allG].filter(([g,c])=>c>=3).sort((x,y)=>y[1]-x[1]).slice(0,K).map(x=>x[0]);
      /* 달마다면 앞뒤 달을 합친 3개월 구간(잡음 줄이기), 분기면 그대로. 구간에 메시지가 minN개 미만이면 비움 */
      const win=quarter?0:1,PR=[];
      for(const i of top)for(let b2=0;b2<per;b2++){
        if(!raw.get(i+'|'+b2))continue;
        let n=0;const f=feats.map(()=>0),h=HAB.map(()=>0);
        for(let w=b2-win;w<=b2+win;w++){const r=raw.get(i+'|'+w);if(!r)continue;n+=r.n;feats.forEach((g,d)=>{f[d]+=r.c.get(g)||0;});r.h.forEach((v,d)=>{h[d]+=v;});}
        if(n>=minN)PR.push({a:i,b:b2,n,f:f.concat(h).map(v=>v/n)});
      }
      const fam=feats.map(famOf).concat(HAB.map(()=>2));
      const mu=fam.map((_,d)=>PR.reduce((x,pf)=>x+pf.f[d],0)/Math.max(1,PR.length));
      const sd=fam.map((_,d)=>Math.sqrt(PR.reduce((x,pf)=>x+(pf.f[d]-mu[d])**2,0)/Math.max(1,PR.length)));
      const use=fam.map((_,d)=>d).filter(d=>sd[d]>1e-9),useFam=use.map(d=>fam[d]),famN=[0,1,2].map(k=>useFam.filter(x=>x===k).length);
      PR.forEach(pf=>{pf.z=use.map(d=>Math.max(-4,Math.min(4,(pf.f[d]-mu[d])/sd[d])));}); /* 한 특징이 튀어도 거리를 혼자 끌지 않게 ±4에서 자름 */
      const famK=famN.filter(x=>x>0).length||1;
      const delta=(p,q)=>{const s2=[0,0,0];for(let d=0;d<use.length;d++)s2[useFam[d]]+=Math.abs(p.z[d]-q.z[d]);let t=0;for(let k=0;k<3;k++)if(famN[k])t+=s2[k]/famN[k];return t/famK;};
      /* 닮은 정도(%)는 방 안에서 잡음: 같은 사람의 겹치지 않는 시기끼리 거리(중앙값) = 100%,
         다른 사람끼리 거리의 상위 10% = 0% */
      const same=[],cross=[];
      for(let x=0;x<PR.length;x++)for(let y=x+1;y<PR.length;y++){const p=PR[x],q=PR[y],dl=delta(p,q);if(p.a===q.a){if(Math.abs(p.b-q.b)>2*win)same.push(dl);}else cross.push(dl);}
      const q=(a,r)=>{if(!a.length)return null;const s3=a.slice().sort((x,y)=>x-y);return s3[Math.min(s3.length-1,Math.floor(r*(s3.length-1)))];};
      /* 100%는 '같은 사람이 다른 때와 닮은 만큼'(같은 사람 거리의 하위 1/3), 0%는 다른 사람끼리 거리의 상위 10%.
         그 사이는 부드러운 곡선으로, 끝은 1~99%에서 멈춤(딱 100% · 0%로 몰리지 않게) */
      const far=q(cross,.9)||1.128,near=Math.min(q(same,.33)!=null?q(same,.33):(q(cross,.05)||0),far*.85);
      const simOf=dl=>{const x=(far-dl)/Math.max(1e-6,far-near),y=1/(1+Math.exp(-6*(x-.5)));return Math.max(1,Math.min(99,Math.round(100*(y-.0474)/(.9526-.0474))));};
      const byKey=new Map(PR.map(pf=>[pf.a+'|'+pf.b,pf]));
      const pairs=[];
      for(let x=0;x<top.length;x++)for(let y=x+1;y<top.length;y++){
        const a=top[x],b=top[y],series=[];
        for(let b2=0;b2<per;b2++){const pa=byKey.get(a+'|'+b2),pb=byKey.get(b+'|'+b2);series.push(pa&&pb?simOf(delta(pa,pb)):null);}
        const vals=series.filter(v=>v!=null);if(!vals.length)continue;
        /* 처음 · 지금은 앞 · 뒤 세 기간 평균(한 달 튀는 값에 흔들리지 않게) */
        const avg=a2=>Math.round(a2.reduce((x,v)=>x+v,0)/a2.length),k3=Math.min(3,Math.max(1,Math.floor(vals.length/2))),first=avg(vals.slice(0,k3)),last=avg(vals.slice(-k3));
        pairs.push({a:P[a],b:P[b],series,first,last,rise:last-first,periods:vals.length});
      }
      /* 제목 짝 = 지금 가장 닮은 짝(지금 %가 가장 높은 짝, 함께 말한 기간이 두 번 이상인 짝 먼저). 같으면 더 많이 닮아진 짝 */
      const closest=(p,q)=>(q.periods>=2)-(p.periods>=2)||q.last-p.last||q.rise-p.rise;
      const rising=pairs.filter(x=>x.rise>=5&&x.periods>=2).sort((p,q)=>q.rise-p.rise)[0]||null;
      /* 말투 지도: 모든 (사람, 기간)을 한 번에 고전 MDS로 2차원에 놓음 → 기간이 바뀌어도 같은 좌표계라 사람마다 움직인 길이 그려짐.
         좌표는 300 × 200 지도 칸 안에 가로 · 세로 같은 비율로 맞춤 */
      let map=null;
      if(PR.length>=2){
        const m2=PR.length,D2=PR.map(p=>PR.map(q=>delta(p,q)**2));
        const rowM=D2.map(r=>r.reduce((x,v)=>x+v,0)/m2),allM=rowM.reduce((x,v)=>x+v,0)/m2;
        const B=D2.map((r,i)=>r.map((v,j)=>-.5*(v-rowM[i]-rowM[j]+allM)));
        const eig=(M2,nots)=>{let e=M2.map((_,i)=>Math.sin(i*1.7+1)),lam=0;for(let it=0;it<120;it++){let nx=M2.map(r=>r.reduce((x,v,j)=>x+v*e[j],0));(nots||[]).forEach(nt=>{const dt=nx.reduce((x,v,i)=>x+v*nt[i],0);nx=nx.map((v,i)=>v-dt*nt[i]);});const nn=Math.hypot(...nx)||1;lam=nn;e=nx.map(v=>v/nn);}return {e,lam};};
        const e1=eig(B),e2=eig(B,[e1.e]),e3=eig(B,[e1.e,e2.e]);let pts3=null;
        const pts=PR.map((_,i)=>[e1.e[i]*Math.sqrt(Math.max(0,e1.lam)),e2.e[i]*Math.sqrt(Math.max(0,e2.lam))]);
        /* 2차원에 누르면 거리가 틀어짐 → 가중 스트레스 최소화로 다듬음(고전 MDS에서 출발).
           같은 기간의 다른 사람끼리(지도에서 서로 비교하는 거리)는 8배, 같은 사람의 이웃 기간은 3배로 맞춤 */
        {
          /* 카드 제목의 두 사람(지금 가장 닮은 짝)은 같은 기간 거리를 40배로: 제목 · %와 지도가 어긋나지 않게 */
        const hot=pairs.slice().sort(closest)[0],hotSet=new Set(hot?[P.indexOf(hot.a),P.indexOf(hot.b)]:[]);
        /* 목표 거리는 '같은 사람 수준'(near)을 뺀 만큼: 100%면 지도에서 거의 붙어 보이게 */
        const D1=PR.map(p=>PR.map(q=>p===q?0:Math.max(0,delta(p,q)-near))),W=PR.map(p=>PR.map(q=>p===q?0:p.b===q.b?(hotSet.has(p.a)&&hotSet.has(q.a)?40:8):p.a===q.a&&Math.abs(p.b-q.b)===1?3:1));
          const ws=W.map(r=>r.reduce((x,v)=>x+v,0));
          for(let it=0;it<400;it++){
            const nx=pts.map((pi,i)=>{let gx=0,gy=0;for(let j=0;j<m2;j++){if(i===j)continue;const dx=pi[0]-pts[j][0],dy=pi[1]-pts[j][1],dd=Math.hypot(dx,dy)||1e-9,k=W[i][j]*(dd-D1[i][j])/dd;gx+=k*dx;gy+=k*dy;}return [pi[0]-.5*gx/ws[i],pi[1]-.5*gy/ws[i]];});
            for(let i=0;i<m2;i++)pts[i]=nx[i];
          }
          /* 상세보기의 3D 말투 공간: 같은 목표 거리 · 가중치로 3차원에서도 다듬음, 가로 · 세로 · 깊이 같은 비율로 -1 … 1 */
          const p3=PR.map((_,i)=>[e1,e2,e3].map(ev=>ev.e[i]*Math.sqrt(Math.max(0,ev.lam))));
          for(let it=0;it<300;it++){
            const nx=p3.map((pi,i)=>{const g=[0,0,0];for(let j=0;j<m2;j++){if(i===j)continue;const d3=[0,1,2].map(a2=>pi[a2]-p3[j][a2]),dd=Math.hypot(...d3)||1e-9,k=W[i][j]*(dd-D1[i][j])/dd;for(let a2=0;a2<3;a2++)g[a2]+=k*d3[a2];}return pi.map((v,a2)=>v-.5*g[a2]/ws[i]);});
            for(let i=0;i<m2;i++)p3[i]=nx[i];
          }
          const mid=[0,1,2].map(a2=>{const v=p3.map(x=>x[a2]);return (q(v,.05)+q(v,.95))/2;}),half=Math.max(...[0,1,2].map(a2=>{const v=p3.map(x=>x[a2]);return (q(v,.95)-q(v,.05))/2;}),1e-6);
          pts3=new Map(PR.map((pf,i)=>[pf.a+'|'+pf.b,p3[i].map((v,a2)=>Math.round(Math.max(-1.15,Math.min(1.15,(v-mid[a2])/half))*1000)/1000)]));
        }
        /* 크기는 가운데 90%가 칸을 채우게(한두 점이 멀리 튀어도 나머지가 뭉치지 않게), 튄 점은 가장자리에 붙임 */
        const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),x0=q(xs,.05),x1=q(xs,.95),y0=q(ys,.05),y1=q(ys,.95),cx=(x0+x1)/2,cy=(y0+y1)/2;
        const sc=Math.min(230/Math.max(1e-6,x1-x0),140/Math.max(1e-6,y1-y0)),cl=(v,a2,b2)=>Math.max(a2,Math.min(b2,v));
        const at=new Map(PR.map((pf,i)=>[pf.a+'|'+pf.b,[Math.round(cl(150+(pts[i][0]-cx)*sc,12,288)),Math.round(cl(100+(pts[i][1]-cy)*sc,12,188))]]));
        map={people:top.map(i=>({name:P[i],pts:Array.from({length:per},(_,b2)=>at.get(i+'|'+b2)||null),pts3:Array.from({length:per},(_,b2)=>pts3&&pts3.get(i+'|'+b2)||null)})).filter(q=>q.pts.some(Boolean)),features:use.length};
      }
            pairs.sort(closest);
      out.push(['styleMatch','people',62,{pairs,rising:rising&&{a:rising.a,b:rising.b,first:rising.first,last:rising.last,rise:rising.rise},map,unit:quarter?'quarter':'month'},pairs.length>=1]);
    }
    /* 6. 기분과 스트레스: 주마다 웃음 · 좋은 말 − ㅠㅠ · 불평 (z점수), 3주 평균. 달마다 보여 줌 */
    {
      const weeks=new Map();
      for(const m of msgs){if(!isText(m))continue;const w=Math.floor(day(m.t)/7);let r=weeks.get(w);if(!r){r={n:0,laugh:0,sad:0,complain:0,deadline:0,happy:0,mo:month(m.t)};weeks.set(w,r);}
        r.n++;for(const k in MOOD)if(MOOD[k].test(m.text))r[k]++;}
      const rows=[...weeks].filter(x=>x[1].n>=3).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
      if(rows.length>=2){
        const z=k=>{const v=rows.map(r=>r[k]/r.n),mu=v.reduce((a,b)=>a+b,0)/v.length,sd=Math.sqrt(v.reduce((a,b)=>a+(b-mu)**2,0)/v.length)||1;return v.map(x=>(x-mu)/sd);};
        const L=z('laugh'),H=z('happy'),S=z('sad'),C=z('complain'),Dd=z('deadline');
        const raw=rows.map((r,i)=>L[i]+H[i]-S[i]-C[i]),stress=rows.map((r,i)=>Dd[i]+C[i]);
        const smooth=raw.map((v,i)=>{const s=raw.slice(Math.max(0,i-1),i+2);return s.reduce((a,b)=>a+b,0)/s.length;});
        const months=Array.from({length:12},()=>({mood:0,stress:0,w:0,deadline:0,complain:0}));
        rows.forEach((r,i)=>{const mo=months[r.mo-1];mo.mood+=smooth[i];mo.stress+=stress[i];mo.w++;mo.deadline+=r.deadline;mo.complain+=r.complain;});
        const line=months.map(m=>m.w?Math.round(m.mood/m.w*100)/100:null),present=line.map((v,i)=>v==null?null:i).filter(v=>v!=null);
        const best=present.reduce((a,b)=>line[b]>line[a]?b:a,present[0]),worst=present.reduce((a,b)=>line[b]<line[a]?b:a,present[0]);
        const why=months[worst].deadline>=months[worst].complain&&months[worst].deadline>0?'시험 · 마감 시즌':(months[worst].complain>0?'불평이 많았던 달':'');
        out.push(['mood','language',63,{line,best:best+1,worst:worst+1,why},present.length>=2]);
      }
    }
    /* 7. 만남 추정 (Hans 방식): 낮에 대화가 끊긴 시간(10분 이상, 9–19시에 시작, 밤잠 제외)의 분포를 방마다 구하고(로그 평균 · 표준편차),
       평소보다 아주 긴 공백(z ≥ 2.1)을 만남으로 봄. 공백 직전 3시간 안에 약속 · 도착 말이 있으면 기준을 0.5 낮춤.
       실제 대화(9월 7 · 10월 4 · 11월 5번)로 맞춘 값 */
    {
      const breaks=[];
      for(let i=1;i<n;i++){const g=msgs[i].t-msgs[i-1].t,h=hourOf(msgs[i-1].t);if(g<10||h<9||h>19)continue;if(hourOf(msgs[i].t)<7&&g>360)continue;breaks.push({i,g});}
      const days=new Set();let typical=0,cut=0,cutWords=0;
      if(breaks.length>=10){
        const L=breaks.map(b=>Math.log(b.g)),mu=L.reduce((a,b)=>a+b,0)/L.length,sd=Math.max(.3,Math.sqrt(L.reduce((a,b)=>a+(b-mu)**2,0)/L.length));
        const Z=2.1,BONUS=.5;typical=Math.round(Math.exp(mu));cut=Math.round(Math.exp(mu+Z*sd));cutWords=Math.round(Math.exp(mu+(Z-BONUS)*sd));
        breaks.forEach((b,k)=>{
          let words=false;
          for(let j=b.i-1;j>=0&&msgs[b.i-1].t-msgs[j].t<=180;j--){const m=msgs[j];if(isText(m)&&m.text.length<=40&&MEET_WORDS.test(m.text)&&!/집/u.test(m.text)){words=true;break;}}
          if((L[k]-mu)/sd+(words?BONUS:0)>=Z)days.add(day(msgs[b.i-1].t));
        });
      }
      const list=[...days].sort((a,b)=>a-b),byMonth=Array(12).fill(0);list.forEach(d=>byMonth[dayInfo(d).mo-1]++);
      let longest=0;for(let i=1;i<list.length;i++)longest=Math.max(longest,list[i]-list[i-1]);
      out.push(['meetups','time',61,{count:list.length,byMonth,longestGap:longest,typical,cut,cutWords,estimated:true},list.length>=1]);
    }
    return out;
  }

  const RANK_MEDIAN=8,RANK_SIGMA=1.1;
  function topPercentOf(perDay){
    const z=(Math.log(perDay)-Math.log(RANK_MEDIAN))/RANK_SIGMA,t=1/(1+.3275911*Math.abs(z)/Math.SQRT2);
    const erf=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-z*z/2);
    const cdf=.5*(1+(z<0?-erf:erf));
    return Math.max(.1,Math.min(99.9,Math.round((1-cdf)*1000)/10));
  }
  function statCandidates(chat, c=compute(chat), options={}) {
    const LANG=useLang(chat);
    const msgs=chat.msgs,P=chat.people,N=P.length, n=msgs.length;
    const names=P.map((name,i)=>({name,i}));
    const chars=Array(N).fill(0),kkBy=Array(N).fill(0),kkMonth=Array(12).fill(0),longBy=Array(N).fill(0),settleMonth=Array(12).fill(0),lenHist=[0,0,0,0,0],eng=Array(N).fill(0),tags=Array(N).fill(0),photoMonth=Array(12).fill(0),photoBy=Array(N).fill(0),photoHours=new Map(); /* 사진 달마다 · 사람마다 · 날마다 시간대 (카드 그림용, 숫자만) */
    const months=new Map(),days=new Map(),photoDays=new Map(),words=new Map(),hour=Array(24).fill(0),lengths=[];
    const add=(map,k,v=1)=>map.set(k,(map.get(k)||0)+v);
    const ranked=arr=>names.map(({name,i})=>({name,i,v:arr[i]})).sort((a,b)=>b.v-a.v||a.i-b.i);
    const sorted=map=>[...map].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0])));
    const len=s=>Array.from(s.replace(/\s/gu,'')).length;
    const dateFull=t=>{const d=dayInfo(Math.floor(t/1440));return d.y+'. '+d.mo+'. '+d.da+'.';};
    const clock=t=>{const m=((t%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
    const when=t=>dateFull(t)+' '+clock(t);
    const pct=(v,total)=>total?100*v/total:0;
    const sum=a=>a.reduce((x,y)=>x+y,0);
    let settleSum=0,settleCount=0;const settleSeen=new Set();
    let kk=0,photos=0,short=0,long=0,longest=null,peak={count:0},left=0,drip=null,anchor=null,reactors=new Set(),gap=null,sessionStart=0,continuous=null,sessionMaxGap=0,sessionMembers=new Set(),sessionJoins=0;
    const tagNames=new Map();
    for(let i=0;i<N;i++){const k=P[i].normalize('NFC').toLowerCase();if(tagNames.has(k))tagNames.set(k,null);else tagNames.set(k,i);}
    const replyBy=names.map(()=>[]),wordsBy=names.map(()=>new Map()),week=Array.from({length:7},()=>Array(24).fill(0)),perMsgs=Array(N).fill(0);
    const first=chat.room.firstObserved||msgs[0];
    const validOpening=m=>m&&m.type!=='system'&&(m.type!=='text'||(!isInvitation(m.text)&&String(m.text??'').trim()));
    const firstMessage=[chat.room.firstMessage,first].find(validOpening)||msgs.find(validOpening)||null;
    const today=options.now instanceof Date?options.now:new Date();
    const todayDay=Math.floor((Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())-BASE_DAY)/86400000);
    const firstDay=Math.floor(first.t/1440);
    /* 단골 단어에서 더 뺄 말: 대명사 · 물음말 · 부사 · 맞장구 · 주소 조각 */
    const STOP2=new Set('누가 뭐가 뭐야 뭐임 뭐지 뭐해 뭐함 어디 언제 어떻게 이렇게 그렇게 저렇게 이제 그럼 그니까 그러면 그래도 그래 그건 이건 저건 그게 이게 저게 다들 우리 너희 니가 너는 나도 너도 걔는 얘는 너무 완전 약간 많이 조금 혹시 일단 계속 다시 먼저 이따 아직 벌써 정말 진짜로 그런 이런 저런 무슨 어떤 아니야 아니고 맞아 맞지 그치 응응 웅웅 네네 넹넹 알겠어 오키 있음 없음 있는 없는 하고 해서 해야 했어 했는데 하는데 거야 거지 건데 그거야 요이 http https www com net org html kr co the and you for that this with are was have not but what all can just like get'.split(' '));
    /* 일본어 방은 phrases.js의 흔한 말(조사 · 맞장구)도 뺌 */
    const stop=new Set([...(LANG==='ja'?Ph.jaStop:[]),'그냥','근데','그리고','그래서','진짜','아니','나는','내가','너가','제가','이거','저거','그거','하는','있어','없어','것도','같아','오늘','내일','어제','ㅋㅋ','ㅎㅎ','the','and','you','for','that','this','with','are','was','have']);
    /* 단골 단어는 '우리 방다운' 말만: 누구나 매일 쓰는 말은 뺌 */
    for(const w of EVERYDAY)stop.add(w);
    for(const name of P)for(const w of String(name).normalize('NFC').toLowerCase().match(/[\p{L}]{2,}/gu)||[])stop.add(w);
    /* 성을 뗀 이름(김한서 → 한서)과 부르는 꼴(한서야 · 한서가 …)도 뺌 (Hans 12-24: 입에 붙은 말에 사람 이름) */
    for(const name of P)for(const w of String(name).normalize('NFC').match(/[\uac00-\ud7a3]{3,4}/gu)||[]){const g=w.slice(1);for(const x of ['','아','야','이','이가','가','는','은','도','랑','이랑','한테','이한테','이도','이는','님','씨'])stop.add(g+x);}
    /* 맥락: 끊기기 전 메시지 15개와 다시 시작한 뒤 10개의 낱말(2글자 이상, 누구나 쓰는 말 · 이름 · 웃음 빼고)이 2개 이상 겹치거나,
       다시 시작한 첫 메시지가 앞말을 받는 말(응 · 맞아 · 그거 · 아까 · 그래서 …)로 시작하면 같은 이야기 */
    const CTX_GAP=30,CUE=/^(응|ㅇㅇ|어 |맞아|그거|그건|그럼|아까|그래서|그니까|ㄹㅇ|인정|헐|아 그|오 그|그러면)/u,tokCache=new Map();
    const toks=j=>{if(tokCache.has(j))return tokCache.get(j);const m=msgs[j],t=new Set();if(m&&m.type==='text')for(const w of Ph.words(String(m.text).normalize('NFC').toLowerCase()))if(!stop.has(w)&&!/^([ㅋㅎㅠㅜ])\1*$/.test(w))t.add(w);tokCache.set(j,t);return t;};
    function sameContext(i){
      if(msgs[i].type==='text'&&CUE.test(String(msgs[i].text).trim()))return true;
      const before=new Set();for(let j=Math.max(0,i-15);j<i;j++)for(const w of toks(j))before.add(w);
      let hit=0;for(let j=i;j<Math.min(n,i+10);j++)for(const w of toks(j))if(before.has(w)&&++hit>=2)return true;
      return false;
    }
    function closeDrip(){
      if(anchor&&reactors.size>=2&&(!drip||reactors.size>drip.count))drip={...anchor,count:reactors.size};
      anchor=null;reactors=new Set();
    }
    function closeContinuous(endIndex){
      if(endIndex<sessionStart)return;
      const start=msgs[sessionStart].t,end=msgs[endIndex].t,minutes=end-start,count=endIndex-sessionStart+1;
      if(minutes<60||count<20)return;
      if(!continuous||minutes>continuous.minutes||(minutes===continuous.minutes&&count>continuous.count)){
        const cnt=new Map();for(let j=sessionStart;j<=endIndex;j++)cnt.set(msgs[j].a,(cnt.get(msgs[j].a)||0)+1);
        continuous={minutes,start,end,count,startLabel:when(start),endLabel:when(end),maxGap:sessionMaxGap,memberCount:sessionMembers.size,members:[...cnt].sort((x,y)=>y[1]-x[1]).map(([a])=>P[a]),contextJoins:sessionJoins};
      }
    }
    for(let i=0;i<n;i++){
      const m=msgs[i],d=Math.floor(m.t/1440),h=Math.floor(m.t%1440/60),di=dayInfo(d);
      hour[h]++;week[di.wd][h]++;perMsgs[m.a]++;
      /* 답장 속도: 다른 사람 메시지 뒤 6시간 안에 보낸 첫 메시지까지 걸린 분 */
      if(i&&msgs[i-1].a!==m.a&&m.t-msgs[i-1].t<SESSION_GAP)replyBy[m.a].push(m.t-msgs[i-1].t);
      while(m.t-msgs[left].t>=10)left++;
      if(i-left+1>peak.count)peak={count:i-left+1,start:msgs[left].t,end:m.t};
      if(i){
        const delta=m.t-msgs[i-1].t;
        if(!gap||delta>gap.minutes)gap={minutes:delta,t:m.t,name:P[m.a]};
        /* 10분 넘게 끊겨도 30분 안이고 같은 이야기가 이어지면(맥락) 한 대화로 봄 (Hans 12-23) */
        if(delta>10&&!(delta<=CTX_GAP&&sameContext(i))){closeContinuous(i-1);sessionStart=i;sessionMaxGap=0;sessionMembers=new Set();sessionJoins=0;}
        else{sessionMaxGap=Math.max(sessionMaxGap,delta);if(delta>10)sessionJoins++;}
      }
      sessionMembers.add(m.a);
      // Distinguish actual photos from generic media placeholders.
      const pc=m.type==='photo'?(Number.isInteger(m.photoCount)?m.photoCount:1):0;
      if(pc>0){photos+=pc;add(photoDays,d,pc);photoMonth[di.mo-1]+=pc;photoBy[m.a]+=pc;let ph=photoHours.get(d);if(!ph)photoHours.set(d,ph=Array(24).fill(0));ph[h]+=pc;}
      if(m.type!=='text'){closeDrip();continue;}
      const s=m.text,L=len(s);
      chars[m.a]+=L;lengths.push(L);add(months,di.mo,L);add(days,d,L);
      {const q=Ph.laughN(s);kk+=q;kkBy[m.a]+=q;kkMonth[di.mo-1]+=q;}
      lenHist[L<=5?0:L<=20?1:L<=60?2:L<=200?3:4]++;if(L>longBy[m.a])longBy[m.a]=L;
      /* 정산: 정산 단어와 금액이 함께 있는 메시지. 인당 금액은 방 인원수로 환산, 같은 사람·같은 날·같은 금액은 한 번 */
      if(LANG==='ja'&&/割り勘|割勘|精算|清算|立て替え|立替|送金|PayPay|ペイペイ|一人|ひとり|1人|ずつ|合計/u.test(s)){
        /* 일본어 방 정산: 3,000円 · 3000円 · 3千円 · 1万円 · 1万2千円 (Hans 12-24) */
        let best=0;
        for(const a of s.matchAll(/(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(万\s*(\d)\s*千|万|千)?\s*円/gu)){
          let v=parseFloat(a[1].replace(/,/g,''));if(a[2]){if(a[3])v=v*10000+(+a[3])*1000;else if(a[2][0]==='万')v*=10000;else v*=1000;}
          if(v>best)best=v;
        }
        if(best>=100&&best<=300000){
          if(/一人|ひとり|1人|ずつ/u.test(s)&&!/合計/u.test(s))best*=N;
          const key=m.a+'|'+d+'|'+best;
          if(!settleSeen.has(key)){settleSeen.add(key);settleSum+=best;settleCount++;settleMonth[di.mo-1]+=best;}
        }
      }
      else if(LANG!=='ja'&&/정산|[nN엔]빵|인당|1인|각자|원씩|총액|송금/u.test(s)){
        let best=0;
        for(const a of s.matchAll(/(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(만\s*(\d)\s*천|만|천)?\s*원/gu)){
          let v=parseFloat(a[1].replace(/,/g,''));if(a[2]){if(a[3])v=v*10000+(+a[3])*1000;else if(a[2]==='만')v*=10000;else v*=1000;}
          if(v>best)best=v;
        }
        if(!best&&/만원씩/u.test(s))best=10000;
        if(best>=1000&&best<=3000000){
          if(/인당|1인|각자|원씩/u.test(s)&&!/총/u.test(s))best*=N;
          const key=m.a+'|'+d+'|'+best;
          if(!settleSeen.has(key)){settleSeen.add(key);settleSum+=best;settleCount++;settleMonth[di.mo-1]+=best;}
        }
      }
      if(L<=5)short++;else if(L>=60)long++;
      if(!longest||L>longest.v)longest={v:L,name:P[m.a],t:m.t};
      const plain=s.replace(/https?:\/\/[^\s]+|www\.[^\s]+/giu,'');
      eng[m.a]+=((LANG==='ja'?plain.replace(/(?<![A-Za-z])[wW]+(?![A-Za-z])/g,''):plain).match(/[A-Za-z]/g)||[]).length; /* 일본어 방의 www는 웃음이라 뺌 */
      const lower=plain.normalize('NFC').toLowerCase();
      for(const match of lower.matchAll(/@([\p{L}\p{N}_][\p{L}\p{N}_.-]*)/gu)){
        const target=tagNames.get(match[1]);if(target!==undefined&&target!==null&&target!==m.a)tags[target]++;
      }
      /* 이모티콘은 단골 단어에서 뺌: 카톡 글자 이모티콘 '(하트)' · '(굿)', 스티커 · 이모티콘 표시 */
      for(const token of Ph.words(lower.replace(/\([^()\s]{1,8}\)/gu,' '))){
        if(token.length<=24&&!stop.has(token)&&!STOP2.has(token)&&!EMOTE_WORDS.has(token)&&!/^([ㅋㅎㅠㅜ])\1*$/.test(token)&&!/^[ㄱ-ㅎㅏ-ㅣ]+$/.test(token)&&!(/^[a-z]+$/.test(token)&&token.length<3)){add(words,token);add(wordsBy[m.a],token);} /* 영어 두 글자(an · of) · 자모만 · 흔한 말은 뺌 (Hans 12-24: 이상한 낱말) */
      }
      // Consecutive laughter replies within 2 min / 10 messages; no reply metadata => heuristic.
      if(anchor&&(m.t-anchor.t>2||i-anchor.i>10))closeDrip();
      if((LANG==='ja'?Ph.hasLaugh(s):/ㅋ{2,}/u.test(s))&&anchor&&m.a!==anchor.a){reactors.add(m.a);}
      else if(!Ph.onlyLaugh(s)){closeDrip();anchor={i,a:m.a,name:P[m.a],t:m.t};}
    }
    closeDrip();closeContinuous(n-1);
    /* 최다 활동일은 늘 '날', 달은 곁들임 (Hans 결정) */
    const totalChars=sum(chars),textCount=lengths.length,period='day',periodRows=sorted(days),monthTop=sorted(months)[0];
    const winner=periodRows[0],periodLabel=winner?dateFull(winner[0]*1440):'기록 없음';
    const fixed=[
      {kind:'opening',room:chat.room.name,people:N,day:dateFull(first.t),dplus:Math.max(0,todayDay-firstDay),asOf:dateFull(todayDay*1440),firstType:firstMessage?.type||'text',firstName:firstMessage?(firstMessage.name||P[firstMessage.a]):null,estimated:true,messages:openingMessages(chat,firstMessage,validOpening,false,30),firstTalk:firstTalk(chat,firstMessage)}, /* 인용은 상세보기에서만, 카드에는 첫 대화가 무슨 얘기였는지 한 줄 (Hans 12-24) */
      {kind:'peakPeriod',period,label:periodLabel,chars:winner?.[1]||0,share:pct(winner?.[1]||0,totalChars),totalChars,monthLabel:monthTop?monthTop[0]+'월':'',monthChars:monthTop?.[1]||0,weekday:winner?'일월화수목금토'[dayInfo(winner[0]).wd]:'',monthlyChars:Array.from({length:12},(_,i)=>months.get(i+1)||0),around:period==='day'&&winner?aroundDays(days,winner[0],dayInfo):null},
      {kind:'total',total:n,people:N}
    ];
    const pool=[];
    /* score는 0–100 (종류가 고루 섞이게 고를 때 씀). has = 그릴 숫자가 있는지: 있으면 모두 보여 줌 */
    function candidate(kind,category,score,data,has=true){if(has)pool.push({kind,category,score:Math.min(100,Math.round(score)),...data});}
    const charRank=ranked(chars),engRank=ranked(eng),tagRank=ranked(tags);
    const word=sorted(words)[0],photoDay=sorted(photoDays)[0];
    const topHour=Math.max(...hour),topHourIndex=hour.indexOf(topHour);
    const shortPct=pct(short,textCount),longPct=pct(long,textCount);
    candidate('chars','volume',Math.min(72,35+8*Math.log10(Math.max(1,totalChars))),{total:totalChars,pages:Math.ceil(totalChars/200),meters:totalChars*0.0053,byMonth:Array.from({length:12},(_,i)=>months.get(i+1)||0),by:charRank.filter(x=>x.v>0).slice(0,6).map(x=>({name:x.name,v:x.v}))},totalChars>0);
    candidate('laugh','language',Math.min(85,40+11*Math.log10(Math.max(1,kk))),{total:kk,meters:kk*0.006,byMonth:kkMonth,by:ranked(kkBy).filter(x=>x.v>0).slice(0,6).map(x=>({name:x.name,v:x.v}))},kk>0);
    candidate('photos','media',Math.min(78,40+12*Math.log10(Math.max(1,photos))),{total:photos,byMonth:photoMonth,by:ranked(photoBy).slice(0,6).filter(x=>x.v>0).map(x=>({name:x.name,v:x.v}))},photos>0);
    candidate('talker','people',45+Math.min(35,(pct(charRank[0].v,totalChars)-100/N)*1.4),{top:charRank.map(x=>({name:x.name,chars:x.v,share:pct(x.v,totalChars),messages:c.M[x.i].msgs})),total:totalChars},totalChars>0);
    let wk=[0,0,0];week.forEach((row,w)=>row.forEach((v,h)=>{if(v>wk[0])wk=[v,w,h];}));
    /* 1년 날짜 칸: 마지막 메시지가 있는 해의 1월 1일부터 하루씩 메시지 수 (Hans 12-23) */
    const lastY=dayInfo(Math.floor(msgs[n-1].t/1440)).y,y0=Math.round((Date.UTC(lastY,0,1)-BASE_DAY)/86400000),yLen=Math.round((Date.UTC(lastY+1,0,1)-Date.UTC(lastY,0,1))/86400000),daily=Array(yLen).fill(0);
    for(const m of msgs){const k=Math.floor(m.t/1440)-y0;if(k>=0&&k<yLen)daily[k]++;}
    candidate('hours','time',40+Math.min(45,pct(topHour,n)),{hours:hour,peakHour:topHourIndex,week,peak:{count:wk[0],weekday:wk[1],hour:wk[2]},daily,year:lastY},n>0);
    /* 사람마다 답장 속도(중앙값, 분): 빠른 순 */
    const RB=[1,3,10,30,60]; /* 답장 시간 구간: 1분 안 · 1–3분 · 3–10분 · 10–30분 · 30분–1시간 · 1시간+ */
    const speed=names.map(({name,i})=>{const r=replyBy[i],h=Array(6).fill(0);for(const v of r){let k=RB.findIndex(b=>v<b);if(k<0)k=5;h[k]++;}return {name,n:r.length,median:r.length?median(r):null,mean:r.length?Math.round(sum(r)/r.length*10)/10:null,hist:h};}).filter(x=>x.n>=1).sort((a,b)=>a.mean-b.mean||b.n-a.n); /* 평균값으로 (Hans 12-23) */
    candidate('replySpeed','people',55,{people:speed},speed.length>=1);
    /* 사람마다 대화량 순위: 하루 평균 메시지를 보통 단톡방 이용자 분포(추정: 로그정규, 중앙값 하루 8개)와 비교 */
    const spanDays=Math.max(1,Math.floor(msgs[n-1].t/1440)-Math.floor(msgs[0].t/1440)+1);
    const rank=names.map(({name,i})=>{const perDay=perMsgs[i]/spanDays;return {name,perDay,topPercent:perDay>0?topPercentOf(perDay):100};}).filter(x=>x.perDay>0).sort((a,b)=>a.topPercent-b.topPercent);
    candidate('personRank','people',58,{people:rank,days:spanDays,assumedMedian:RANK_MEDIAN,estimated:true},rank.length>=1);
    /* 터진 10분: 분마다 메시지 수 · 사람마다 (카드 그림용) */
    const bMin=Array(10).fill(0),bBy=Array(N).fill(0);
    if(peak.count>1)for(const m of msgs){if(m.t<peak.start)continue;if(m.t-peak.start>=10)break;bMin[Math.min(9,m.t-peak.start)]++;bBy[m.a]++;}
    const bStart=peak.count>1?msgs.findIndex(m=>m.t>=peak.start):-1,burstMsgs=bStart>=0?openingMessages(chat,msgs[bStart],m=>m.type!=='system'&&m.t>=peak.start&&m.t-peak.start<10,true,20).map(x=>({...x,text:x.text&&maskLine(x.text)})):[]; /* 그 10분의 대화 인용 (Hans 12-23) */
    candidate('burst','time',55+18*Math.log10(Math.max(1,peak.count)),{...peak,label:when(peak.start),mins:bMin,messages:burstMsgs,by:ranked(bBy).filter(x=>x.v>0).slice(0,6).map(x=>({name:x.name,v:x.v}))},peak.count>1);
    /* 올해 드립: 드립 한 줄 + 2분 안의 반응을 상자에 (사진 · 링크 저장 때는 빠짐) */
    const dripMsgs=drip?openingMessages(chat,msgs[drip.i],m=>m.t>=msgs[drip.i].t&&m.t-msgs[drip.i].t<=10,false,15).map(x=>({...x,text:x.text&&maskLine(x.text)})):[];
    /* 따라온 ㅋ: 메시지마다 뒤 2분 · 10개 안에서 다른 사람이 친 ㅋ 글자 수. 분포는 웃음만 있는 메시지를 뺀 글 메시지 전체 (Hans 12-23) */
    const KB=[1,3,6,11,21],kkDist=Array(6).fill(0),kkOf=i=>{let q=0;for(let j=i+1;j<n&&j<=i+10&&msgs[j].t-msgs[i].t<=2;j++)if(msgs[j].a!==msgs[i].a&&msgs[j].type==='text')q+=Ph.laughN(msgs[j].text);return q;};
    for(let i=0;i<n;i++){const m=msgs[i];if(m.type!=='text'||Ph.onlyLaugh(m.text))continue;const q=kkOf(i);let k=KB.findIndex(b=>q<b);if(k<0)k=5;kkDist[k]++;}
    if(drip){drip.kk=kkOf(drip.i);drip.kkDist=kkDist;}
    candidate('drip','language',74+Math.min(25,drip?drip.count*6:0),{...(drip||{}),label:drip?when(drip.t):'',messages:dripMsgs},!!drip);
    candidate('photoDay','media',50+14*Math.log10(Math.max(1,photoDay?.[1]||0)),{total:photoDay?.[1]||0,label:photoDay?dateFull(photoDay[0]*1440):'',share:pct(photoDay?.[1]||0,photos),hours:photoDay?photoHours.get(photoDay[0]):null},!!photoDay);
    // Global percentile requires a real population baseline; never fabricate.
    const reference=options.reference;
    if(reference?.length>=100){const valid=reference.filter(v=>Number.isFinite(v)&&v>=0);if(valid.length>=100)candidate('percentile','volume',85,{topPercent:100*valid.filter(v=>v>=n).length/valid.length,sampleSize:valid.length,metric:'messageCount'});}
    /* 최장 대화 타임라인: 구간을 24칸으로 나눠 칸마다 메시지 수 */
    if(continuous){const B=24,w=Math.max(1,continuous.minutes/B),h=new Array(B).fill(0);for(const m of msgs){if(m.t<continuous.start)continue;if(m.t>continuous.end)break;h[Math.min(B-1,Math.floor((m.t-continuous.start)/w))]++;}continuous.hist=h;}
    candidate('continuous','time',40+15*Math.log10(Math.max(1,continuous?.minutes||0)),{...continuous,label:continuous?.startLabel||''},!!continuous);
    /* 단골 단어: 방 전체 + 사람마다 (공유는 본인 선택, Hans 결정 — 스냅숏에서는 빠짐) */
    const personWords=names.map(({name,i})=>{const top=sorted(wordsBy[i])[0];return top&&top[1]>=5?{name,word:top[0],count:top[1]}:null;}).filter(Boolean); /* 다섯 번은 써야 단골 */
    candidate('word','language',Math.min(74,42+10*Math.log10(Math.max(1,word?.[1]||0))),{word:word?.[0],count:word?.[1],days:Math.max(1,Math.floor(msgs[n-1].t/1440)-Math.floor(msgs[0].t/1440)+1),words:personWords},!!word&&word[1]>=8); /* 여덟 번도 안 나온 말은 '입에 붙은 말'이 아님 */
    candidate('longest','language',40+15*Math.log10(Math.max(1,longest?.v||0)),{...longest,label:longest?when(longest.t):'',by:ranked(longBy).filter(x=>x.v>0).slice(0,6).map(x=>({name:x.name,v:x.v})),lenHist},!!longest);
    /* 긴 침묵 5개 (상세보기 그림용) */
    const gaps=[];for(let i=1;i<n;i++){const g=msgs[i].t-msgs[i-1].t;if(g>=60)gaps.push([g,msgs[i].t]);}gaps.sort((a,b)=>b[0]-a[0]);
    candidate('silence','time',40+10*Math.log10(Math.max(1,(gap?.minutes||0)/60)),{...gap,label:gap?when(gap.t):'',startLabel:gap?when(gap.t-gap.minutes):'',endLabel:gap?when(gap.t):'',top:gaps.slice(0,5).map(([m,t])=>({minutes:m,label:dateFull(t-m)}))},!!gap);
    candidate('english','people',40+15*Math.log10(Math.max(1,engRank[0].v)),{name:engRank[0].name,letters:engRank[0].v,share:pct(engRank[0].v,sum(eng)),people:engRank.filter(x=>x.v>0).slice(0,6).map(x=>({name:x.name,v:x.v,share:pct(x.v,sum(eng))}))},engRank[0].v>0);
    /* 정산은 카카오톡만 (다른 앱은 송금 문화가 달라 금액이 엉뚱해짐) */
    /* 일본어 방은 엔으로 (단가: 라멘 한 그릇 1,000円). 한국어 방은 카카오톡만 (치킨 26,000원) */
    if(LANG==='ja')candidate('settlement','money',50+10*Math.log10(Math.max(1,settleSum/1000)),{amount:settleSum,count:settleCount,cur:'円',unitPrice:1000,units:Math.floor(settleSum/1000),byMonth:settleMonth},settleSum>0);
    else if(!chat.room.app||chat.room.app==='kakao')candidate('settlement','money',50+10*Math.log10(Math.max(1,settleSum/10000)),{amount:settleSum,count:settleCount,unitPrice:26000,units:Math.floor(settleSum/26000),byMonth:settleMonth},settleSum>0);
    candidate('tagged','people',45+15*Math.log10(Math.max(1,tagRank[0].v)),{name:tagRank[0].name,count:tagRank[0].v,people:tagRank.filter(x=>x.v>0).slice(0,6).map(x=>({name:x.name,v:x.v}))},tagRank[0].v>0);
    for(const [kind,category,score,data,has] of complexStats(chat,stop))candidate(kind,category,score,data,has);
    return {fixed,pool};
  }
  /* 첫 메시지부터 다섯 개: 통계 화면에서만 쓰고, 저장 · 공유 · 스냅샷에는 넣지 않음 */
  /* 최다 활동일 전후 29일(4주): 대화 기간 안에서만, 끝에 가까우면 창을 옮김. 이름표는 그날과 7일 간격만 */
  function aroundDays(days,peak,dayInfo){
    const ks=[...days.keys()],lo=Math.min(...ks),hi=Math.max(...ks),W=29;
    let a=Math.max(lo,peak-14);const b=Math.min(hi,a+W-1);a=Math.max(lo,b-W+1);
    const out=[];for(let d=a;d<=b;d++){const di=dayInfo(d),k=d-peak;out.push({label:k%7===0?di.mo+'/'+di.da:'',date:di.mo+'/'+di.da,chars:days.get(d)||0,on:k===0});}
    return out;
  }
  /* 첫 대화는 무슨 얘기였나 (Hans 12-24): 첫 메시지부터 60개(또는 첫날)를 낱말 묶음으로 세어 가장 많이 나온 갈래 하나.
     결과에는 갈래 이름만 남음(대화 글은 안 남김) */
  function firstTalk(chat,firstMessage){
    if(!firstMessage)return null;
    const msgs=chat.msgs;let i=msgs.indexOf(firstMessage);if(i<0)i=msgs.findIndex(m=>m.t>=firstMessage.t);if(i<0)return null;
    const rows=[];for(let k=i;k<msgs.length&&rows.length<60;k++){const m=msgs[k];if(m.type==='system')continue;if(rows.length>=20&&m.t-firstMessage.t>1440)break;rows.push(m);}
    const B={greet:/(안녕|ㅎㅇ|하이|반가|초대|들어왔|환영|잘 ?부탁|はじめまして|よろしく|招待|参加|ようこそ|こんにちは)/,plan:/(언제|몇 ?시|어디서|만나|보자|약속|모이|모임|일정|いつ|何時|どこで|会おう|集合|予定|待ち合わせ|空いてる)/,study:/(시험|과제|공부|팀플|조별|발표|수업|레포트|강의|試験|テスト|課題|勉強|レポート|ゼミ)/,
      work:/(회사|출근|퇴근|회의|업무|야근|보고서|会社|出勤|退勤|会議|仕事|残業|バイト)/,food:/(배고|야식|치킨|배달|떡볶이|라면|피자|맛집|먹자|먹을래|밥|お腹すいた|腹減|ラーメン|ご飯|飯|食べよ|焼肉|ピザ|ランチ)/,game:/(게임|롤|랭겜|피시방|PC방|배그|발로|듀오|ゲーム|スプラ|ポケモン|ガチャ|ランク)/,
      travel:/(여행|숙소|비행기|항공권|공항|펜션|에어비앤비|旅行|ホテル|飛行機|空港|新幹線|宿)/,money:/(정산|입금|송금|계좌|[nN엔]빵|인당|割り勘|精算|送金|PayPay|振込)/,alcohol:/(소주|맥주|한잔|술|해장|飲み会|ビール|酒|乾杯|居酒屋|ハイボール)/,link:/https?:\/\//};
    const c={};let photo=0,kk=0,text=0;
    for(const m of rows){if(m.type!=='text'){if(m.type==='photo'||m.type==='video'||m.type==='media')photo++;continue;}const t=String(m.text||'');text++;if(Ph.lang()==='ja'?Ph.laughN(t)>=2:/[ㅋㅎ]{3}/.test(t))kk++;for(const k in B)if(B[k].test(t))c[k]=(c[k]||0)+1;}
    if(photo>=Math.max(4,rows.length*.35))c.photo=photo;
    if(text&&kk>=Math.max(4,text*.35))c.laugh=kk*.8;
    let best=null;for(const k in c)if(c[k]>=2&&(!best||c[k]>c[best]))best=k;
    return best?{k:best,n:rows.length}:{k:'chat',n:rows.length};
  }
  function openingMessages(chat,firstMessage,valid,keepSame,max){ /* max: 몇 개까지 (기본 5) */ /* keepSame: 같은 사람 · 같은 말 · 같은 분도 따로 (메아리) */
    if(!firstMessage)return [];
    const msgs=chat.msgs,P=chat.people,label={photo:'사진',emoticon:'이모티콘',video:'동영상',file:'파일',media:'미디어'};
    const clock=t=>{const m=((t%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
    /* 파서가 따로 기억한 첫 메시지(room.firstMessage)는 목록의 같은 메시지와 다른 객체일 수 있음 → 같은 시각 · 사람 · 내용이면 한 번만 */
    /* 파서의 첫 메시지는 사람 번호(a) 없이 이름(name)만, 글은 180자까지 → 이름 · 앞 180자로 비교 */
    const key=m=>m.t+'|'+(m.name||P[m.a]||'')+'|'+m.type+'|'+Array.from(String(m.text??'').trim()).slice(0,180).join('');
    let start=msgs.indexOf(firstMessage);if(start<0){const k=key(firstMessage);start=msgs.findIndex(m=>key(m)===k);}
    const rows=start>=0?msgs.slice(start):[firstMessage,...msgs.filter(m=>m.t>=firstMessage.t)];
    const out=[],seen=new Set();
    for(const m of rows){
      if(out.length>=(max||5))break;
      if(!valid(m)||(!keepSame&&seen.has(key(m))))continue;seen.add(key(m));
      const text=m.type==='text'?Array.from(String(m.text).trim().replace(/\s+/g,' ')):null;
      out.push({who:m.name||P[m.a]||'',a:m.a,at:clock(m.t),text:text?(text.length>60?text.slice(0,60).join('')+'…':text.join('')):null,media:text?null:(label[m.type]||'미디어')});
    }
    return out;
  }

  return { SESSION_GAP, STATS, compute, monthComparisons, spacingCounts, spamCounts, statCandidates, weekdayPattern };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = part; else (root.EngineParts = root.EngineParts || {}).stats = part;
})(typeof self !== 'undefined' ? self : this);

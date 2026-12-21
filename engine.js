/* 이방뭐야 인증서 발급 엔진 (목업용). 브라우저와 node 둘 다에서 동작. */
(function (root) {
  'use strict';

  // ---------- 공통 유틸 ----------
  function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const pct = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const fmt = (n) => (typeof n === 'number' ? (Number.isInteger(n) ? n.toLocaleString('ko-KR') : n.toLocaleString('ko-KR', { maximumFractionDigits: 1 })) : n);
  const BASE_DAY = Date.UTC(2026, 0, 1);
  function dayInfo(d) { const dt = new Date(BASE_DAY + d * 86400000); return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, da: dt.getUTCDate(), wd: dt.getUTCDay() }; }
  const dateLabel = (d) => { const x = dayInfo(d); return x.mo + '월 ' + x.da + '일'; };

  // ---------- 사전 ----------
  const TYPOS = [['됬', '됐'], ['몇일', '며칠'], ['할께', '할게'], ['어의없', '어이없'], ['금새', '금세'], ['왠만', '웬만'], ['오랫만', '오랜만'], ['희안', '희한'], ['역활', '역할'], ['어떻해', '어떡해'], ['설겆이', '설거지'], ['않되', '안 돼']];
  const EMOTE_WORDS = new Set(['이모티콘','이모지','스티커','움짤','emoticon','emoticons','emoji','sticker','stickers','omitted','gif','スタンプ','絵文字']);
  const EVERYDAY = ['그럼','그래','그래도','그런데','그러니까','그러면','그렇게','이렇게','저렇게','어떻게','왜냐면','우리','너무','지금','이제','나도','너도','아니야','아니면','진짜로','완전','정말','엄청','조금','약간','많이','다들','같이','혼자',
    '언제','어디','뭐야','뭐해','뭐지','뭐가','뭔가','무슨','그게','이게','저게','이건','그건','저건','여기','거기','저기','이번','다음','저번','오늘은','내일은','지금은','아까','이따','나중에','먼저','빨리','천천히',
    '맞아','맞아요','맞지','그치','그쵸','응응','웅웅','ㅇㅇ','네네','넵넵','알겠어','알았어','알겠습니다','감사합니다','고마워','고맙습니다','미안','미안해','죄송합니다','괜찮아','괜찮아요','좋아','좋다','좋아요','싫어',
    '했어','했는데','하고','해서','하면','하자','해야','하는데','할게','할까','했다','한다','했지','하네','하지','하기','하려고','있는','있고','있음','없음','없는','없고','되는','되면','된다','됐어','같은','같이','보고','봤어','보자','보면',
    '가자','갈게','가는','왔어','오는','먹고','먹자','먹을','근데요','그리고요','아니요','이모티콘','사진','동영상','삭제된','메시지입니다','님이','들어왔습니다','나갔습니다','ㄹㅇ','ㅋㅋㅋ','ㅎㅎㅎ','ㅠㅠ','ㅜㅜ',
    '그래서요','그러게','그니까','근까','암튼','아무튼','일단','혹시','제발','대박','헐','와우','오케이','ㅇㅋ','오키','넹','네','응','웅','어어','아아','음음','흠','에이','야야','너는','저는','우리는','걔는','그냥요','진짜요','완전히',
    '줄게','얘기해','생각','해줘','해봐','알려줘','보내줘','갔어','했음','있어서','없어서','그래야','되나','될까','해도','하면서','했는데요','시간','오늘도','내일도','어제는','요즘','이거는','그거는','근데이제','하나','두개','이상','정도','때문에','그래서그런지','어쩌다','갑자기','다시','계속','항상','매일','자주'];
  const KW = {
    dog: ['강아지', '댕댕이', '멍멍', '산책'], animal: ['강아지', '고양이', '냥이', '댕댕이', '햄스터', '동물원'],
    alcohol: ['소주', '맥주', '한잔', '술', '와인'], music: ['노래', '음악', '플리', '콘서트', '가수'], battery: ['배터리', '충전기', '폰 꺼질'],
    thanks: ['고마워', '감사', '땡큐', '고맙'], cheer: ['화이팅', '파이팅', '힘내', '응원'], hello: ['잘 지내', '밥은', '괜찮아?', '컨디션'],
    settle: ['인당', '각자', 'n빵', 'N빵', '정산'], account: ['계좌', '송금', '입금'], amount: ['원씩', '만원', '천원'],
    /* 방 이름 주제 (20대 단톡에서 흔한 것들. 기준은 ROOM_CAL로 방 158개 분포에서 잡음) */
    game: ['게임', '롤하', '롤 하', '랭겜', '피시방', 'PC방', '배그', '발로란트', '듀오 ㄱ', '롤 ㄱ'], food: ['치킨', '배달', '야식', '떡볶이', '마라탕', '배민', '맛집'],
    gym: ['헬스', '운동', '하체', '러닝', '필라테스', '오운완'], study: ['시험', '과제', '공부', '도서관', '중간고사', '기말', '독서실'],
    love: ['연애', '소개팅', '썸타', '썸 타', '남친', '여친', '애인'], travel: ['여행', '비행기', '숙소', '항공권', '공항'],
    stock: ['주식', '코인', '매수', '매도', '떡상', '떡락', '존버'], sports: ['축구', '야구', '직관', '농구', '경기 봤'],
    work: ['알바', '출근', '퇴근', '회사', '월급', '야근'], idol: ['덕질', '포카', '앨범', '팬싸', '최애'],
    coffee: ['커피', '카페', '아아', '스벅', '라떼'], movie: ['영화', '드라마', '넷플', '왓챠', '정주행'],
    shop: ['택배', '쿠팡', '장바구니', '주문했', '직구'], army: ['군대', '휴가 나', '전역', '부대', '훈련소']
  };
  /* '술'은 낱말로만: 기술 · 수술 · 미술 · 마술 · 예술 · 학술 · 무술 · 화술 · 술술 · 술래 안의 술은 빼고 셈 */
  const SOLO = { '술': /(^|[^가-힣]|[^기수미마예학무화외심상요술])술(?!술|래|수|책|어)/u };
  const hasAny = (t, list) => list.some((w) => SOLO[w] ? SOLO[w].test(t) : t.indexOf(w) >= 0);
  const EMOJI_RE = /\p{Extended_Pictographic}/gu;
  const CHO_ONLY = /^[ㄱ-ㅎ]+$/;
  const ONE_SYL = ['응', '웅', '넵', '넹', 'ㅇㅇ', '네', '엉', 'ㅇㅋ'];

  // ---------- 샘플 대화 생성 ----------
  const P = (o) => Object.assign({ w: 1, start: 1, peak: 21, delay: 4, kk: 0.3, run: [2, 6], q: 0.12, ex: 0.08, mix: 0.01, tilde: 0.03, ell: 0.03, gg: 0.005, cho: 0.03, emoji: 0.01, emoticon: 0.04, photo: 0.006, long: 0.01, spread: 2, oneSyl: 0.06, typo: 0.02, kw: {}, gapFrom: null, gapLen: 0 }, o);
  const ROOMS = {
    group: {
      id: 'group', name: '야식 원정대', kind: 'group', seed: 7, days: 339, activity: 0.86, sessions: [1, 3], len: [6, 46],
      people: [
        P({ name: '지우', w: 1.5, start: 1.1, peak: 21, delay: 3, kk: 0.55, run: [3, 18], q: 0.1, emoji: 0.03, kw: { alcohol: 0.02 } }),
        P({ name: '서연', w: 1.1, start: 1.5, peak: 0, spread: 2, delay: 5, kk: 0.25, q: 0.22, ex: 0.06, kw: { hello: 0.03, thanks: 0.02 } }),
        P({ name: '민준', w: 1.0, start: 0.8, peak: 20, delay: 8, kk: 0.2, photo: 0.07, long: 0.03, kw: { music: 0.05, dog: 0.03 } }),
        P({ name: '하린', w: 1.0, start: 0.7, peak: 19, delay: 6, emoji: 0.22, emoticon: 0.2, ex: 0.22, mix: 0.04, kw: { thanks: 0.05, cheer: 0.05 } }),
        P({ name: '도윤', w: 0.9, start: 0.5, peak: 20, delay: 10, kk: 0.15, cho: 0.18, gg: 0.04, oneSyl: 0.2, typo: 0.12, ell: 0.12, kw: { settle: 0.05, account: 0.02, amount: 0.03, battery: 0.02 } }),
        P({ name: '유나', w: 0.015, start: 0.05, peak: 18, delay: 30, kk: 0.2, gapFrom: 140, gapLen: 45 })
      ]
    },
    duo: {
      id: 'duo', name: '우리 둘만의 방', kind: 'duo', seed: 11, days: 339, activity: 0.95, sessions: [1, 3], len: [8, 50], breaks: [[60, 4], [151, 5], [230, 3], [301, 6]],
      people: [
        P({ name: '지우', w: 1.25, start: 0.7, peak: 20, delay: 1, kk: 0.5, run: [3, 22], long: 0.06, oneSyl: 0.03, typo: 0.01, kw: { dog: 0.02 } }),
        P({ name: '서연', w: 1.0, start: 1.6, peak: 0, spread: 2, delay: 6, kk: 0.22, q: 0.2, long: 0.05, oneSyl: 0.14, emoji: 0.12, kw: { hello: 0.03, thanks: 0.03, music: 0.03 } })
      ]
    }
  };
  const BASE = ['오늘 뭐해', '나 지금 집 가는 중', '이거 봤어', '배고프다', '내일 시간 돼', '아 진짜 웃기다', '그거 어디서 샀어', '나도 그 생각 했는데', '잠깐만', '이따 연락할게', '헐 대박', '그래서 어떻게 됐어', '오늘 너무 피곤해', '주말에 뭐 할까', '그거 완전 내 스타일', '진짜로', '아 맞다', '나중에 얘기해 줄게', '야식 먹을 사람', '며칠 남았지', '할게 그럼', '어이없네', '금세 끝나', '웬만하면 가자', '오랜만이다', '희한하네', '역할 나누자', '어떡해', '설거지 해야 돼', '안 돼'];
  const LONGS = ['오늘 있었던 일 들어봐 아침에 버스를 놓쳐서 택시를 탔는데 기사님이 갑자기 라디오 사연을 읽어 주시는 거야 근데 그게 완전 우리 얘기 같아서 혼자 웃다가 내릴 곳을 지나쳤어 결국 걸어서 다시 돌아왔는데 그 길에서 우연히 예전 동아리 선배를 만나서 커피까지 마시고 왔다니까 하루가 이렇게 길 수가 있나 싶었어 진짜로 다음에 만나면 자세히 얘기해 줄게 기대해 그리고 그 선배가 너 안부도 물어봤어', '이번 주 일정 정리해 볼게 월요일은 과제 마감이고 화요일은 알바 끝나고 바로 스터디 수요일은 비어 있어서 그날 보면 좋을 것 같고 목요일은 가족 모임 금요일은 아직 모르겠어 혹시 수요일 안 되면 토요일 오후도 괜찮아 장소는 지난번 거기 말고 새로 생긴 데 가 보자 리뷰 보니까 디저트가 맛있대 시간은 일곱 시 어때'];
  const KWTEXT = { dog: ['강아지 산책 시켰어', '댕댕이 너무 귀여워'], animal: ['고양이 봤어'], alcohol: ['오늘 한잔 할까', '맥주 땡긴다'], music: ['이 노래 들어봐', '플리 공유해 줄게', '콘서트 예매했어'], battery: ['배터리 3퍼야', '충전기 있어?'], thanks: ['고마워 진짜', '감사합니다 ㅎㅎ'], cheer: ['화이팅!!', '힘내 내일 잘 될 거야'], hello: ['잘 지내지?', '밥은 먹었어?', '컨디션 괜찮아?'], settle: ['인당 얼마야', 'n빵 하자', '정산 해야지'], account: ['계좌 보내 줄게', '송금했어'], amount: ['1인 23,500원씩', '만원씩 내자'] };
  const EMOJIS = ['😂', '😭', '🥹', '❤️', '👍', '🔥', '✨', '🙏', '😎', '🤔', '🥲', '💀', '🎉', '😴', '🍜', '🍺', '🐶', '🎧', '📸', '🤣', '😡', '😳', '🫠', '🙌', '💯'];

  function makeText(r, p) {
    if (r() < p.photo) return { type: 'photo', text: '' };
    if (r() < p.emoticon) return { type: 'emoticon', text: '' };
    if (r() < p.oneSyl) return { type: 'text', text: pick(r, ONE_SYL) };
    if (r() < p.cho) return { type: 'text', text: pick(r, ['ㅇㅋ', 'ㄱㄱ', 'ㅎㅇ', 'ㄴㄴ', 'ㅇㅈ', 'ㄹㅇ', 'ㅂㅂ']) };
    if (r() < p.gg) return { type: 'text', text: 'ㄱㄱ' };
    let t = r() < p.long ? pick(r, LONGS) : pick(r, BASE);
    for (const k in p.kw) if (r() < p.kw[k]) t = pick(r, KWTEXT[k]);
    if (r() < p.typo) for (const [bad, good] of TYPOS) if (t.indexOf(good) >= 0) { t = t.replace(good, bad); break; }
    if (r() < p.kk) { const n = p.run[0] + Math.floor(r() * (p.run[1] - p.run[0] + 1)); t = (r() < 0.25 ? '' : t + ' ') + 'ㅋ'.repeat(n); if (r() < 0.05) t += ' 아 ' + 'ㅋ'.repeat(2 + Math.floor(r() * 4)); }
    if (r() < p.q) t += '?'; else if (r() < p.ex) t += '!'.repeat(1 + Math.floor(r() * 2)); else if (r() < p.mix) t += '?!'; else if (r() < p.tilde) t += '~'; else if (r() < p.ell) t += '...';
    if (r() < p.emoji) t += ' ' + pick(r, EMOJIS) + (r() < 0.3 ? pick(r, EMOJIS) : '');
    return { type: 'text', text: t.trim() };
  }
  function hourFrom(r, peak, spread) { const off = Math.round((r() + r() + r() - 1.5) * (spread || 2)); return ((peak + off) % 24 + 24) % 24; }
  function gen(room) {
    const r = rng(room.seed); const ppl = room.people; const msgs = [];
    const away = (p, d) => p.gapFrom != null && d >= p.gapFrom && d < p.gapFrom + p.gapLen;
    for (let d = 0; d < room.days; d++) {
      if (r() > room.activity) continue;
      if (room.breaks && room.breaks.some((b) => d >= b[0] && d < b[0] + b[1])) continue;
      const ns = room.sessions[0] + Math.floor(r() * (room.sessions[1] - room.sessions[0] + 1));
      const used = [];
      for (let s = 0; s < ns; s++) {
        const pool = ppl.filter((p) => !away(p, d)); if (!pool.length) continue;
        let tw = pool.reduce((a, p) => a + p.start, 0), x = r() * tw, starter = pool[0];
        for (const p of pool) { x -= p.start; if (x <= 0) { starter = p; break; } }
        let h = hourFrom(r, starter.peak, starter.spread); let guard = 0; while (used.some((u) => Math.abs(u - h) < 2) && guard++ < 6) h = (h + 21) % 24; used.push(h);
        let t = d * 1440 + h * 60 + Math.floor(r() * 50);
        const len = room.len[0] + Math.floor(r() * (room.len[1] - room.len[0]));
        let cur = starter;
        for (let i = 0; i < len; i++) {
          const m = makeText(r, cur); msgs.push({ a: ppl.indexOf(cur), t: t, type: m.type, text: m.text });
          let next = cur;
          if (r() < (ppl.length === 2 ? 0.55 : 0.65)) {
            const others = pool.filter((p) => p !== cur); let w2 = others.reduce((a, p) => a + p.w, 0), y = r() * w2; next = others[0];
            for (const p of others) { y -= p.w; if (y <= 0) { next = p; break; } }
            const dl = Math.max(0, Math.round(-Math.log(1 - r() * 0.98) * next.delay));
            t += dl;
          } else t += r() < 0.7 ? 0 : 1;
          cur = next;
        }
      }
    }
    msgs.sort((a, b) => a.t - b.t || 0);
    return { room: room, people: ppl.map((p) => p.name), msgs: msgs };
  }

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
        const runs = t.match(/ㅋ+/g) || []; const kc = runs.reduce((a, s) => a + s.length, 0);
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
        if (m.type === 'text') { if (ONE_SYL.indexOf(m.text) >= 0) p.oneSylR++; if (m.text === 'ㅋ') p.kSingleR++; }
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
      let relay = 0, best = 0, lastA = -1; msgs.forEach((m) => { const lo = m.type === 'text' && /^ㅋ+$/.test(m.text); if (lo && m.a !== lastA) { relay++; lastA = m.a; } else if (lo) { relay = 1; lastA = m.a; } else { relay = 0; lastA = -1; } if (relay > best) best = relay; });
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
  /* 통계 화면 설정 (Hans 결정): 순서는 고정, 항목마다 켜고 끔. 기준(thresholds)은 당분간 끔 → 숫자가 있으면 모두 보여 줌 */
  const STATS={
    thresholds:false,
    order:['chars','milestone','laugh','photos','talker','personRank','replySpeed','initiative','styleMatch','callNames','hours','mood','burst','drip','quote','photoDay','percentile','continuous','meetups','word','memes','shortLong','longest','median','echo','silence','settlement','tagged','domain','linker','english'],
    on:{opening:true,peakPeriod:true,total:true,chars:true,laugh:true,photos:true,talker:true,hours:true,burst:true,drip:true,photoDay:true,percentile:true,continuous:true,
      word:true,milestone:true,initiative:true,styleMatch:true,callNames:false,mood:true,meetups:true,memes:true,personRank:true,replySpeed:true,quote:false,shortLong:true,longest:true,median:false,echo:true,silence:true,settlement:true,tagged:true,domain:false,linker:false,english:true,records:true}
  };
  /* ---------- 복잡한 통계 (개편안 1–7). 모두 기기 안에서, 규칙과 셈으로 ---------- */
  const BOOKS=[ /* 추정 분량(공백 뺀 글자): 쪽수 × 쪽당 글자 수로 어림. 값은 여기서만 고침 */
    {name:'어린 왕자',chars:50000},{name:'데미안',chars:120000},{name:'해리 포터와 마법사의 돌',chars:230000},
    {name:'삼국지 10권',chars:2400000},{name:'토지 20권',chars:6200000}];
  const MEET_WORDS=/보자|만나|언제\s?와|언제\s?(?:와|올|도착)|만나자|만날래|만날까|만나서|몇\s?시에|어디서\s?볼까|어디서\s?봐|이따\s?봐|(?:내일|이따|그때|거기서|주말에?|[월화수목금토일]요일에?)\s?보자|어디야|어디쯤|도착|다\s?왔어|다\s?옴|거의\s?다|몇\s?번\s?출구|앞이야|앞인데|출발|가는\s?중|가고\s?있어|곧\s?가|지금\s?감|늦을\s?듯|늦을\s?것\s?같|기다려|나와/u;
  const AFTER_WORDS=/잘\s?들어가|오늘\s?재밌었|오늘\s?즐거웠|사진\s?보내|집\s?도착|들어갔어/u;
  const MOOD={laugh:/ㅋㅋ|ㅎㅎ/u,sad:/[ㅠㅜ]/u,complain:/짜증|힘들|피곤|미치겠|망했|우울|스트레스|빡치|지친/u,deadline:/시험|마감|야근|과제|중간고사|기말|발표|출근/u,happy:/좋다|좋아|행복|최고|맛있|신난|재밌/u};
  const CALL_SUFFIX=[['님',0],['씨',1],['선배',1],['쌤',1],['형',4],['누나',4],['언니',4],['오빠',4],['아',3],['야',3],['이',3]];
  function complexStats(chat,strict,stop){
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
      out.push(['initiative','people',60,convs>=20&&N>=2,{people,conversations:convs},convs>=1]);
    }
    /* 2. 예상 달성: 지금까지 쓴 글자와 최근 90일 속도로 다음 책까지 */
    {
      let total=0,recent=0;const last=msgs[n-1].t;
      for(const m of msgs)if(isText(m)){const L=Array.from(m.text.replace(/\s/gu,'')).length;total+=L;if(last-m.t<=90*1440)recent+=L;}
      const spanDays=Math.min(90,Math.max(1,day(last)-day(msgs[0].t)+1)),pace=recent/spanDays;
      const done=BOOKS.filter(b=>b.chars<=total),next=BOOKS.find(b=>b.chars>total)||null;
      const etaDays=next&&pace>0?Math.ceil((next.chars-total)/pace):null;
      let eta=null;if(etaDays!=null&&etaDays<36500){const d=dayInfo(day(last)+etaDays);eta={y:d.y,mo:d.mo,days:etaDays};}
      const top=done[done.length-1]||null;
      out.push(['milestone','volume',58,total>=10000,{total,pace:Math.round(pace),books:BOOKS.map(b=>({name:b.name,chars:b.chars,done:b.chars<=total})),top:top?{name:top.name,times:Math.round(total/top.chars*10)/10}:null,next:next?{name:next.name,chars:next.chars,progress:Math.round(total/next.chars*1000)/10}:null,eta,estimated:true},total>0]);
    }
    /* 3. 유행어 생애: 대화 중간에 생겨 여러 사람이 돌려 쓴 말 최대 5개.
       여러 낱말은 조사를 떼고 묶음(분위기가 좋아 · 분위기는 좋아 · 분좋 → 한 말), 누구나 쓰는 말(사랑해 · 고마워 …)과 한 해 내내 고르게 쓰는 말은 뺌 */
    {
      const R=typeof module!=='undefined'&&module.exports?require('./recap.js'):root.Recap;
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
      const minCount=strict?15:8,picked=[];
      const cands=[...lex].filter(([w,r])=>{
        const whole=r.whole>=r.count*.5,born=r.born/n,active=r.months.filter(v=>v>0);
        if(r.count<minCount||r.days.size<(strict?5:3)||r.people.size<2)return false;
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
      out.push(['memes','language',66,picked.length>=1,{memes:picked.map(({key,all,weeks,...x})=>x),chart},picked.length>=1]);
    }
    /* 4. 말투 유사도: 가장 많이 말한 6명, 기간마다 버로스 델타 + 2차원 말투 지도 */
    {
      const counts=Array(N).fill(0);for(const m of msgs)counts[m.a]++;
      const top=counts.map((v,i)=>[v,i]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,6).map(x=>x[1]);
      const monthly=top.map(i=>{const c=Array(12).fill(0);for(const m of msgs)if(m.a===i)c[month(m.t)-1]++;return c;});
      const busy=monthly.map(c=>median2(c.filter(v=>v>0)));
      const quarter=busy.filter(v=>v>=30).length<2, /* 달마다 그리려면 두 명 이상이 한 달 30개쯤 말해야 함 (아니면 분기) */per=quarter?4:12,bin=t=>quarter?Math.floor((month(t)-1)/3):month(t)-1;
      /* 문체 계량(stylometry) · 버로스 델타(Burrows' Delta): 방 전체에서 자주 나온 글자 2개 묶음(2-그램) 250가지를
         사람 · 기간마다 빈도로 세고, 특징마다 z점수로 바꾼 뒤 두 사람의 평균 절댓값 차이(맨해튼)를 거리로 씀.
         메시지 앞뒤 표시(^ $)를 붙여 말끝(-요$ · -임$ · ㅋㅋ$)도 잡음. 같은 글자 반복은 3개까지만(ㅋㅋㅋㅋ → ㅋㅋㅋ).
         멤버 이름에서 나오는 묶음은 특징에서 뺌(서로 부르는 말이 말투로 잡히지 않게) */
      const K=250,minN=strict?50:5;
      const grams=t=>{const a=Array.from('^'+t.toLowerCase().replace(/\s+/g,' ').replace(/(.)\1{3,}/gu,'$1$1$1')+'$'),g=[];for(let i=0;i+1<a.length;i++)g.push(a[i]+a[i+1]);return g;};
      const nameGrams=new Set();for(const nm of P){const a=Array.from(String(nm).toLowerCase());for(let i=0;i+1<a.length;i++)nameGrams.add(a[i]+a[i+1]);}
      const raw=new Map(),allG=new Map();
      for(const m of msgs){if(!isText(m)||!top.includes(m.a))continue;const t=m.text.trim();if(!t)continue;const k=m.a+'|'+bin(m.t);let pf=raw.get(k);if(!pf)raw.set(k,pf={n:0,tot:0,c:new Map()});
        pf.n++;for(const g of grams(t)){pf.c.set(g,(pf.c.get(g)||0)+1);pf.tot++;allG.set(g,(allG.get(g)||0)+1);}}
      const feats=[...allG].filter(([g])=>!nameGrams.has(g)&&g!=='^$'&&g.trim().length>0).sort((x,y)=>y[1]-x[1]).slice(0,K).map(x=>x[0]);
      /* 달마다면 앞뒤 달을 합친 3개월 구간(잡음 줄이기), 분기면 그대로. 구간에 메시지 minN개 · 묶음 150개 미만이면 비움 */
      const win=quarter?0:1,PR=[];
      for(const i of top)for(let b2=0;b2<per;b2++){
        if(!raw.get(i+'|'+b2))continue;
        let n=0,tot=0;const f=feats.map(()=>0);
        for(let w=b2-win;w<=b2+win;w++){const r=raw.get(i+'|'+w);if(!r)continue;n+=r.n;tot+=r.tot;feats.forEach((g,d)=>{f[d]+=r.c.get(g)||0;});}
        if(n>=minN&&tot>=150)PR.push({a:i,b:b2,n,f:f.map(v=>v/tot)});
      }
      const mu=feats.map((_,d)=>PR.reduce((x,pf)=>x+pf.f[d],0)/Math.max(1,PR.length));
      const sd=feats.map((_,d)=>Math.sqrt(PR.reduce((x,pf)=>x+(pf.f[d]-mu[d])**2,0)/Math.max(1,PR.length)));
      const use=feats.map((_,d)=>d).filter(d=>sd[d]>0);
      PR.forEach(pf=>{pf.z=use.map(d=>(pf.f[d]-mu[d])/sd[d]);});
      const delta=(p,q)=>{let s2=0;for(let d=0;d<use.length;d++)s2+=Math.abs(p.z[d]-q.z[d]);return use.length?s2/use.length:0;};
      /* 닮은 정도(%)는 방 안에서 잡음: 같은 사람의 겹치지 않는 시기끼리 거리(중앙값) = 100%,
         다른 사람끼리 거리의 상위 10% = 0% */
      const same=[],cross=[];
      for(let x=0;x<PR.length;x++)for(let y=x+1;y<PR.length;y++){const p=PR[x],q=PR[y],dl=delta(p,q);if(p.a===q.a){if(Math.abs(p.b-q.b)>2*win)same.push(dl);}else cross.push(dl);}
      const q=(a,r)=>{if(!a.length)return null;const s3=a.slice().sort((x,y)=>x-y);return s3[Math.min(s3.length-1,Math.floor(r*(s3.length-1)))];};
      const far=q(cross,.9)||1.128,near=Math.min(q(same,.5)!=null?q(same,.5):(q(cross,.1)||0),far*.9);
      const simOf=dl=>Math.max(0,Math.min(100,Math.round(100*(far-dl)/Math.max(1e-6,far-near))));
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
      out.push(['styleMatch','people',62,pairs.length>=1&&(pairs[0].last>=70||!!rising&&rising.rise>=10),{pairs,rising:rising&&{a:rising.a,b:rising.b,first:rising.first,last:rising.last,rise:rising.rise},map,unit:quarter?'quarter':'month'},pairs.length>=1]);
    }
    /* 5. 호칭 변화: 다른 사람이 그 사람을 부르는 말. 이름(세 글자면 뒤 두 글자) + 씨 · 님 · 아 · 야 · 형 …, 끝 글자 애칭(빈아 · 빈이),
       두 명 방이면 자기 · 여보 · 애기도. 몇 번만 불러도 셈: 처음과 마지막을 비교하고, 바뀐 게 없으면 가장 많이 부른 말 */
    {
      const given=name=>{const s2=String(name).replace(/[^가-힣a-zA-Z]/g,'');return /^[가-힣]{3}$/.test(s2)?s2.slice(1):s2;};
      const esc2=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),PET=/(자기야|자기|여보|애기야|애기|베이비|공주님|왕자님)(?![가-힣])/u;
      const changes=[];
      P.forEach((name,target)=>{
        const g=given(name),last=/^[가-힣]{2,3}$/.test(g)?g.slice(-1):'';
        const re=g.length>=2&&!EVERYDAY.includes(g)?new RegExp('(^|[^가-힣])@?'+esc2(g)+'(님|씨|선배|쌤|형|누나|언니|오빠|아|야|이)?','u'):null;
        const nick=last?new RegExp('(^|[^가-힣])'+esc2(last)+'(아|야|이|쓰|짱)(?![가-힣])','u'):null;
        const by=new Map();
        for(const m of msgs){if(m.a===target||!isText(m))continue;
          let form=null,lv=2,hit;
          if(re&&(hit=re.exec(m.text))){const suf=hit[2]||'';lv=suf?CALL_SUFFIX.find(x=>x[0]===suf)[1]:2;form=g+suf;}
          else if(nick&&(hit=nick.exec(m.text))){form=last+hit[2];lv=3.5;}
          else if(N===2&&(hit=PET.exec(m.text))){form=hit[1];lv=5;}
          if(!form)continue;if(!by.has(m.a))by.set(m.a,[]);by.get(m.a).push({lv,form,t:m.t});}
        for(const [speaker,uses] of by){
          if(uses.length<(strict?6:1))continue;
          const k=Math.max(1,Math.min(3,Math.floor(uses.length/2))),head=uses.slice(0,k),tail=uses.slice(-k);
          const mode=list=>{const c=new Map();for(const u of list)c.set(u.form,(c.get(u.form)||0)+1);const f=[...c].sort((a,b)=>b[1]-a[1])[0][0];return list.find(u=>u.form===f);};
          const a=mode(head),b=mode(tail),top=mode(uses);
          changes.push({speaker:P[speaker],target:name,from:a.form,to:b.form,top:top.form,fromMonth:month(a.t),toMonth:month(b.t),closer:b.lv-a.lv,uses:uses.length});
        }
      });
      changes.sort((p,q)=>(q.closer>0)-(p.closer>0)||q.closer-p.closer||q.uses-p.uses);
      out.push(['callNames','people',64,changes.length>=1&&changes[0].closer>0,{changes},changes.length>=1]);
    }
    /* 6. 기분과 스트레스: 주마다 웃음 · 좋은 말 − ㅠㅠ · 불평 (z점수), 3주 평균. 달마다 보여 줌 */
    {
      const weeks=new Map();
      for(const m of msgs){if(!isText(m))continue;const w=Math.floor(day(m.t)/7);let r=weeks.get(w);if(!r){r={n:0,laugh:0,sad:0,complain:0,deadline:0,happy:0,mo:month(m.t)};weeks.set(w,r);}
        r.n++;for(const k in MOOD)if(MOOD[k].test(m.text))r[k]++;}
      const rows=[...weeks].filter(x=>x[1].n>=(strict?20:3)).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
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
        out.push(['mood','language',63,rows.length>=8&&present.length>=3,{line,best:best+1,worst:worst+1,why},present.length>=2]);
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
      out.push(['meetups','time',61,list.length>=3,{count:list.length,byMonth,longestGap:longest,typical,cut,cutWords,estimated:true},list.length>=1]);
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
    const msgs=chat.msgs,P=chat.people,N=P.length, n=msgs.length;
    const names=P.map((name,i)=>({name,i}));
    const chars=Array(N).fill(0),links=Array(N).fill(0),eng=Array(N).fill(0),tags=Array(N).fill(0);
    const months=new Map(),days=new Map(),photoDays=new Map(),domains=new Map(),words=new Map(),hour=Array(24).fill(0),lengths=[];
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
    let kk=0,photos=0,short=0,long=0,longest=null,peak={count:0},left=0,echo=null,echoStart=0,drip=null,anchor=null,reactors=new Set(),gap=null,sessionStart=0,continuous=null,sessionMaxGap=0,sessionMembers=new Set();
    const tagNames=new Map();
    for(let i=0;i<N;i++){const k=P[i].normalize('NFC').toLowerCase();if(tagNames.has(k))tagNames.set(k,null);else tagNames.set(k,i);}
    let echoMembers=new Set();
    const replyBy=names.map(()=>[]),wordsBy=names.map(()=>new Map()),week=Array.from({length:7},()=>Array(24).fill(0)),perMsgs=Array(N).fill(0);
    const first=chat.room.firstObserved||msgs[0];
    const validOpening=m=>m&&m.type!=='system'&&(m.type!=='text'||(!isInvitation(m.text)&&String(m.text??'').trim()));
    const firstMessage=[chat.room.firstMessage,first].find(validOpening)||msgs.find(validOpening)||null;
    const today=options.now instanceof Date?options.now:new Date();
    const todayDay=Math.floor((Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())-BASE_DAY)/86400000);
    const firstDay=Math.floor(first.t/1440);
    const stop=new Set(['그냥','근데','그리고','그래서','진짜','아니','나는','내가','너가','제가','이거','저거','그거','하는','있어','없어','것도','같아','오늘','내일','어제','ㅋㅋ','ㅎㅎ','the','and','you','for','that','this','with','are','was','have']);
    /* 단골 단어는 '우리 방다운' 말만: 누구나 매일 쓰는 말은 뺌 */
    for(const w of EVERYDAY)stop.add(w);
    for(const name of P)for(const w of String(name).normalize('NFC').toLowerCase().match(/[\p{L}]{2,}/gu)||[])stop.add(w);
    function closeDrip(){
      if(anchor&&reactors.size>=2&&(!drip||reactors.size>drip.count))drip={...anchor,count:reactors.size};
      anchor=null;reactors=new Set();
    }
    function closeContinuous(endIndex){
      if(endIndex<sessionStart)return;
      const start=msgs[sessionStart].t,end=msgs[endIndex].t,minutes=end-start,count=endIndex-sessionStart+1;
      if(minutes<60||count<20)return;
      if(!continuous||minutes>continuous.minutes||(minutes===continuous.minutes&&count>continuous.count)){
        continuous={minutes,start,end,count,startLabel:when(start),endLabel:when(end),maxGap:sessionMaxGap,memberCount:sessionMembers.size};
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
        if(delta>10){closeContinuous(i-1);sessionStart=i;sessionMaxGap=0;sessionMembers=new Set();}
        else sessionMaxGap=Math.max(sessionMaxGap,delta);
      }
      sessionMembers.add(m.a);
      // Distinguish actual photos from generic media placeholders.
      const pc=m.type==='photo'?(Number.isInteger(m.photoCount)?m.photoCount:1):0;
      if(pc>0){photos+=pc;add(photoDays,d,pc);}
      if(m.type!=='text'){closeDrip();echoStart=i+1;echoMembers=new Set();continue;}
      const s=m.text,L=len(s);
      chars[m.a]+=L;lengths.push(L);add(months,di.mo,L);add(days,d,L);
      kk+=(s.match(/ㅋ/g)||[]).length;
      /* 정산: 정산 단어와 금액이 함께 있는 메시지. 인당 금액은 방 인원수로 환산, 같은 사람·같은 날·같은 금액은 한 번 */
      if(/정산|[nN엔]빵|인당|1인|각자|원씩|총액|송금/u.test(s)){
        let best=0;
        for(const a of s.matchAll(/(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(만\s*(\d)\s*천|만|천)?\s*원/gu)){
          let v=parseFloat(a[1].replace(/,/g,''));if(a[2]){if(a[3])v=v*10000+(+a[3])*1000;else if(a[2]==='만')v*=10000;else v*=1000;}
          if(v>best)best=v;
        }
        if(!best&&/만원씩/u.test(s))best=10000;
        if(best>=1000&&best<=3000000){
          if(/인당|1인|각자|원씩/u.test(s)&&!/총/u.test(s))best*=N;
          const key=m.a+'|'+d+'|'+best;
          if(!settleSeen.has(key)){settleSeen.add(key);settleSum+=best;settleCount++;}
        }
      }
      if(L<=5)short++;else if(L>=60)long++;
      if(!longest||L>longest.v)longest={v:L,name:P[m.a],t:m.t};
      const found=s.match(/https?:\/\/[^\s<>"']+|www\.[^\s<>"']+/giu)||[];
      for(let u of found){try{u=u.replace(/[.,!?;:)\]}]+$/,'');const parsed=new URL(/^www\./i.test(u)?'https://'+u:u);const host=parsed.hostname.toLowerCase().replace(/^www\./,'');if(host){add(domains,host);links[m.a]++;}}catch(_){}}
      const plain=s.replace(/https?:\/\/[^\s]+|www\.[^\s]+/giu,'');
      eng[m.a]+=(plain.match(/[A-Za-z]/g)||[]).length;
      const lower=plain.normalize('NFC').toLowerCase();
      for(const match of lower.matchAll(/@([\p{L}\p{N}_][\p{L}\p{N}_.-]*)/gu)){
        const target=tagNames.get(match[1]);if(target!==undefined&&target!==null&&target!==m.a)tags[target]++;
      }
      /* 이모티콘은 단골 단어에서 뺌: 카톡 글자 이모티콘 '(하트)' · '(굿)', 스티커 · 이모티콘 표시 */
      for(const token of lower.replace(/\([^()\s]{1,8}\)/gu,' ').match(/[\p{L}]{2,}/gu)||[]){
        if(token.length<=24&&!stop.has(token)&&!EMOTE_WORDS.has(token)&&!/^([ㅋㅎㅠㅜ])\1*$/.test(token)){add(words,token);add(wordsBy[m.a],token);}
      }
      if(isEmoticonText(s)||isInvitation(s)||!s.trim()){echoStart=i+1;echoMembers=new Set();}
      else{
        if(i===0||msgs[i-1].type!=='text'||msgs[i-1].text!==s||echoStart>i){echoStart=i;echoMembers=new Set();}
        echoMembers.add(m.a);
        if(echoMembers.size>=2&&(!echo||i-echoStart+1>echo.count))echo={count:i-echoStart+1,t:msgs[echoStart].t,members:echoMembers.size};
      }
      // Consecutive laughter replies within 2 min / 10 messages; no reply metadata => heuristic.
      if(anchor&&(m.t-anchor.t>2||i-anchor.i>10))closeDrip();
      if(/ㅋ{2,}/u.test(s)&&anchor&&m.a!==anchor.a){reactors.add(m.a);}
      else if(!/^\s*[ㅋㅎ!?.,~\s]+\s*$/u.test(s)){closeDrip();anchor={i,a:m.a,name:P[m.a],t:m.t};}
    }
    closeDrip();closeContinuous(n-1);
    /* 최다 활동일은 늘 '날', 달은 곁들임 (Hans 결정) */
    const totalChars=sum(chars),textCount=lengths.length,period='day',periodRows=sorted(days),monthTop=sorted(months)[0];
    const winner=periodRows[0],periodLabel=winner?dateFull(winner[0]*1440):'기록 없음';
    const fixed=[
      {kind:'opening',room:chat.room.name,people:N,day:dateFull(first.t),dplus:Math.max(0,todayDay-firstDay),asOf:dateFull(todayDay*1440),firstType:firstMessage?.type||'text',firstName:firstMessage?(firstMessage.name||P[firstMessage.a]):null,estimated:true,messages:openingMessages(chat,firstMessage,validOpening)},
      {kind:'peakPeriod',period,label:periodLabel,chars:winner?.[1]||0,share:pct(winner?.[1]||0,totalChars),totalChars,monthLabel:monthTop?monthTop[0]+'월':'',monthChars:monthTop?.[1]||0,weekday:winner?'일월화수목금토'[dayInfo(winner[0]).wd]:'',monthlyChars:Array.from({length:12},(_,i)=>months.get(i+1)||0),around:period==='day'&&winner?aroundDays(days,winner[0],dayInfo):null},
      {kind:'total',total:n,people:N}
    ];
    const pool=[];
    // Score in [0, 100], thresholds reject thin samples. Category diversity penalty is applied by selector.
    /* has = 그릴 숫자가 있는지. 기준(ok)은 STATS.thresholds가 켜졌을 때만 봄 (Hans: 기준은 당분간 무시) */
    const strict=options.thresholds??STATS.thresholds;
    function candidate(kind,category,score,ok,data,has=true){if(strict?ok:has)pool.push({kind,category,score:Math.min(100,Math.round(score)),...data});}
    const charRank=ranked(chars),linkRank=ranked(links),engRank=ranked(eng),tagRank=ranked(tags);
    const domain=sorted(domains)[0],word=sorted(words)[0],photoDay=sorted(photoDays)[0];
    const topHour=Math.max(...hour),topHourIndex=hour.indexOf(topHour);
    const med=median(lengths), shortPct=pct(short,textCount),longPct=pct(long,textCount);
    candidate('chars','volume',Math.min(72,35+8*Math.log10(Math.max(1,totalChars))),totalChars>=1000,{total:totalChars,pages:Math.ceil(totalChars/200),meters:totalChars*0.0053},totalChars>0);
    candidate('laugh','language',Math.min(85,40+11*Math.log10(Math.max(1,kk))),kk>=100,{total:kk,meters:kk*0.0045},kk>0);
    candidate('photos','media',Math.min(78,40+12*Math.log10(Math.max(1,photos))),photos>=20,{total:photos},photos>0);
    candidate('talker','people',45+Math.min(35,(pct(charRank[0].v,totalChars)-100/N)*1.4),totalChars>=500&&n>=30,{top:charRank.map(x=>({name:x.name,chars:x.v,share:pct(x.v,totalChars),messages:c.M[x.i].msgs})),total:totalChars},totalChars>0);
    let wk=[0,0,0];week.forEach((row,w)=>row.forEach((v,h)=>{if(v>wk[0])wk=[v,w,h];}));
    candidate('hours','time',40+Math.min(45,pct(topHour,n)),n>=100&&topHour>=10,{hours:hour,peakHour:topHourIndex,week,peak:{count:wk[0],weekday:wk[1],hour:wk[2]}},n>0);
    /* 사람마다 답장 속도(중앙값, 분): 빠른 순 */
    const speed=names.map(({name,i})=>({name,n:replyBy[i].length,median:replyBy[i].length?median(replyBy[i]):null})).filter(x=>x.n>=(strict?10:1)).sort((a,b)=>a.median-b.median||b.n-a.n);
    candidate('replySpeed','people',55,speed.length>=2,{people:speed},speed.length>=1);
    /* 사람마다 대화량 순위: 하루 평균 메시지를 보통 단톡방 이용자 분포(추정: 로그정규, 중앙값 하루 8개)와 비교 */
    const spanDays=Math.max(1,Math.floor(msgs[n-1].t/1440)-Math.floor(msgs[0].t/1440)+1);
    const rank=names.map(({name,i})=>{const perDay=perMsgs[i]/spanDays;return {name,perDay,topPercent:perDay>0?topPercentOf(perDay):100};}).filter(x=>x.perDay>0).sort((a,b)=>a.topPercent-b.topPercent);
    candidate('personRank','people',58,rank.length>=2&&n>=100,{people:rank,days:spanDays,assumedMedian:RANK_MEDIAN,estimated:true},rank.length>=1);
    candidate('burst','time',55+18*Math.log10(Math.max(1,peak.count)),peak.count>=20,{...peak,label:when(peak.start)},peak.count>1);
    /* 올해 드립: 드립 한 줄 + 2분 안의 반응을 상자에 (사진 · 링크 저장 때는 빠짐) */
    const dripMsgs=drip?openingMessages(chat,msgs[drip.i],m=>m.t>=msgs[drip.i].t&&m.t-msgs[drip.i].t<=2).map(x=>({...x,text:x.text&&maskLine(x.text)})):[];
    candidate('drip','language',74+Math.min(25,drip?drip.count*6:0),!!drip&&N>=3,{...(drip||{}),label:drip?when(drip.t):'',messages:dripMsgs},!!drip);
    candidate('photoDay','media',50+14*Math.log10(Math.max(1,photoDay?.[1]||0)),photos>=10&&photoDay?.[1]>=10,{total:photoDay?.[1]||0,label:photoDay?dateFull(photoDay[0]*1440):'',share:pct(photoDay?.[1]||0,photos)},!!photoDay);
    // Global percentile requires a real population baseline; never fabricate.
    const reference=options.reference;
    if(reference?.length>=100){const valid=reference.filter(v=>Number.isFinite(v)&&v>=0);if(valid.length>=100)candidate('percentile','volume',85,true,{topPercent:100*valid.filter(v=>v>=n).length/valid.length,sampleSize:valid.length,metric:'messageCount'});}
    /* 최장 대화 타임라인: 구간을 24칸으로 나눠 칸마다 메시지 수 */
    if(continuous){const B=24,w=Math.max(1,continuous.minutes/B),h=new Array(B).fill(0);for(const m of msgs){if(m.t<continuous.start)continue;if(m.t>continuous.end)break;h[Math.min(B-1,Math.floor((m.t-continuous.start)/w))]++;}continuous.hist=h;}
    candidate('continuous','time',40+15*Math.log10(Math.max(1,continuous?.minutes||0)),!!continuous,{...continuous,label:continuous?.startLabel||''},!!continuous);
    /* 단골 단어: 방 전체 + 사람마다 (공유는 본인 선택, Hans 결정 — 스냅숏에서는 빠짐) */
    const personWords=names.map(({name,i})=>{const top=sorted(wordsBy[i])[0];return top&&top[1]>=(strict?3:1)?{name,word:top[0],count:top[1]}:null;}).filter(Boolean);
    candidate('word','language',Math.min(74,42+10*Math.log10(Math.max(1,word?.[1]||0))),word?.[1]>=10&&textCount>=50,{word:word?.[0],count:word?.[1],days:Math.max(1,Math.floor(msgs[n-1].t/1440)-Math.floor(msgs[0].t/1440)+1),words:personWords},!!word);
    candidate('shortLong','language',42+Math.abs(shortPct-longPct)*.5,textCount>=50&&(short>=10||long>=10),{short:shortPct,long:longPct,middle:Math.max(0,100-shortPct-longPct),shortMax:5,longMin:60},textCount>0);
    candidate('longest','language',40+15*Math.log10(Math.max(1,longest?.v||0)),longest?.v>=150,{...longest,label:longest?when(longest.t):''},!!longest);
    candidate('median','language',42+Math.min(20,Math.abs((med||0)-15)),textCount>=100,{median:med,longest:longest?.v||0},textCount>0);
    candidate('echo','language',65+Math.min(35,(echo?.count||0)*5),echo?.count>=4&&echo.members>=2,{...echo,label:echo?when(echo.t):''},!!echo);
    candidate('domain','links',45+15*Math.log10(Math.max(1,domain?.[1]||0)),domain?.[1]>=5,{count:domain?.[1]},!!domain);
    candidate('linker','links',45+15*Math.log10(Math.max(1,linkRank[0].v)),sum(links)>=8&&linkRank[0].v>=5,{name:linkRank[0].name,count:linkRank[0].v},linkRank[0].v>0);
    candidate('silence','time',40+10*Math.log10(Math.max(1,(gap?.minutes||0)/60)),gap?.minutes>=1440,{...gap,label:gap?when(gap.t):'',startLabel:gap?when(gap.t-gap.minutes):'',endLabel:gap?when(gap.t):''},!!gap);
    candidate('english','people',40+15*Math.log10(Math.max(1,engRank[0].v)),engRank[0].v>=100&&sum(eng)>=150,{name:engRank[0].name,letters:engRank[0].v,share:pct(engRank[0].v,sum(eng))},engRank[0].v>0);
    /* 정산은 카카오톡만 (다른 앱은 송금 문화가 달라 금액이 엉뚱해짐) */
    if(!chat.room.app||chat.room.app==='kakao')candidate('settlement','money',50+10*Math.log10(Math.max(1,settleSum/10000)),settleSum>=50000&&settleCount>=2,{amount:settleSum,count:settleCount,unitPrice:26000,units:Math.floor(settleSum/26000)},settleSum>0);
    candidate('tagged','people',45+15*Math.log10(Math.max(1,tagRank[0].v)),tagRank[0].v>=5,{name:tagRank[0].name,count:tagRank[0].v},tagRank[0].v>0);
    for(const [kind,category,score,ok,data,has] of complexStats(chat,strict,stop))candidate(kind,category,score,ok,data,has);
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
  function openingMessages(chat,firstMessage,valid){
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
      if(out.length>=5)break;
      if(!valid(m)||seen.has(key(m)))continue;seen.add(key(m));
      const text=m.type==='text'?Array.from(String(m.text).trim().replace(/\s+/g,' ')):null;
      out.push({who:m.name||P[m.a]||'',a:m.a,at:clock(m.t),text:text?(text.length>60?text.slice(0,60).join('')+'…':text.join('')):null,media:text?null:(label[m.type]||'미디어')});
    }
    return out;
  }

  /* ---------- 방 이름: '수식어 + 무리' (예: 새벽감성 애주가들) ----------
     통계적으로 고름: 각 특징(새벽 비율, ㅋ 밀도, 주제 빈도 …)을 방 158개 분포의 상위 20% 선(p80, ROOM_CAL)과 비교해
     그 방이 가장 튀는 특징을 씀. 20대 단톡은 술 · 초성 · 칼답이 흔해서 고정 기준으로는 거의 모든 방이 '애주가들' · '칼답하는'이 됐음.
     같은 특징도 이름 후보가 여럿이고 방마다 다르게(방 사람 + 메시지 수 해시) 고름. ROOM_CAL은 tools/room-cal.js로 다시 잴 수 있음(숫자 분포만 저장) */
  const ROOM_CAL={dawn:0.27,early:0.0044,eve:0.48,kk:0.56,ex:0.03,q:0.11,cho:0.13,tilde:0.012,emoticon:0.1,long:0.00041,photo:0.05,reply:4,slow:0.017,ell:0.0074,oneSyl:0.053,alcohol:8.3,animal:1.8,music:2.5,settle:3.5,battery:0.33,cheer:2.1,hello:0.52,thanks:3,game:2.2,food:1.4,gym:3.8,study:6.1,love:3.5,travel:4.7,stock:0.96,sports:1.9,work:2.4,idol:0.87,coffee:2.5,movie:1.9,shop:0.26,army:0.82}; /* 방 158개 p80 (2026-12-21). photo · emoticon은 표본 파일에 미디어 줄이 없어 예전 기준 유지 */
  const ROOM_ADJ={dawn:['새벽감성','새벽 세 시에도 깨어있는','불 꺼지면 시작하는','야행성'],early:['해 뜨면 깨는','아침형','알람보다 먼저 일어나는'],
    eve:['퇴근 후 출근하는','저녁마다 모이는','해 지면 시끄러운'],kk:['빵빵 터지는','ㅋ로 숨 쉬는','웃음 헤픈','ㅋㅋ 공장 돌리는'],ex:['목청 큰','느낌표 많은','텐션 높은'],
    q:['궁금한 게 많은','물음표 달고 사는','질문 많은'],cho:['초성으로 말하는','ㅇㅇ으로 대답하는','자음만 남은'],tilde:['말끝마다 물결치는','물결 타는','말끝이 늘어지는'],
    emoticon:['이모티콘으로 대답하는','이모티콘 부자인','말 대신 이모티콘 쓰는'],long:['장문 쓰는','논문 분량으로 쓰는','스크롤 길게 만드는'],
    photo:['일단 찍고 보는','갤러리 통째로 올리는','사진으로 말하는'],reply:['칼답하는','0.3초 만에 답하는','답장 빠른'],slow:['다음 날 답하는','느긋한','답장 숙성시키는'],
    ell:['말줄임표 많은','여운 남기는','말끝 흐리는'],oneSyl:['세 글자로 끝내는','단답형','짧고 굵은']};
  const ROOM_NOUN={alcohol:['애주가들','건배 동호회','해장 연구회','안주 평론가들','소맥 제조단'],animal:['동물 애호가들','집사 협회','댕냥이 팬클럽'],
    music:['음악 동호회','플리 공유단','노래방 원정대'],settle:['정산 요정들','N빵 위원회','총무 협회'],battery:['배터리 빈곤층','충전기 난민들'],cheer:['응원단','화이팅 공장'],
    hello:['안부 담당들','밥은 먹었냐 협회'],thanks:['고마움 품앗이단','감사 인사 공장'],game:['게임 길드','랭겜 원정대','PC방 동창회','듀오 결성단'],
    food:['야식 원정대','배달 VIP들','치킨 연구회','맛집 탐사대'],gym:['헬스 동호회','오운완 인증단','하체 미루는 모임'],study:['벼락치기 연합','시험 기간 생존자들','도서관 출석부'],
    love:['연애 상담소','소개팅 심사위원단','썸 분석반'],travel:['여행 계획단','항공권 검색 동호회','짐 싸는 모임'],stock:['개미 투자 클럽','떡상 기원단','존버 동호회'],
    sports:['직관 원정대','해설위원회','중계석 사람들'],work:['알바 노조','출근 거부단','월급날 기다리는 모임'],idol:['덕질 연합','포카 거래소','최애 수호단'],
    coffee:['카페인 중독자들','아아 동호회','카페 순례단'],movie:['넷플 시청단','정주행 클럽','영화 평론가들'],shop:['택배 기다리는 모임','장바구니 동호회'],
    army:['전역 카운트다운 클럽','휴가 기다리는 모임']};
  const ROOM_LABEL={alcohol:'술 이야기',animal:'동물 이야기',music:'음악 이야기',settle:'정산 이야기',battery:'배터리 이야기',cheer:'응원',hello:'안부',thanks:'고맙다는 말',
    game:'게임 이야기',food:'야식 · 배달 이야기',gym:'운동 이야기',study:'시험 · 과제 이야기',love:'연애 이야기',travel:'여행 이야기',stock:'주식 · 코인 이야기',sports:'스포츠 이야기',
    work:'알바 · 출근 이야기',idol:'덕질 이야기',coffee:'카페 이야기',movie:'영화 · 드라마 이야기',shop:'택배 · 쇼핑 이야기',army:'군대 이야기'};
  function roomTraits(chat,c){
    const M=c.M,T=Math.max(1,M.reduce((a,p)=>a+p.msgs,0)),TX=Math.max(1,M.reduce((a,p)=>a+p.text,0)),S=k=>M.reduce((a,p)=>a+(p[k]||0),0);
    const kw=k=>M.reduce((a,p)=>a+(p.kw[k]||0),0)+(k==='settle'?M.reduce((a,p)=>a+(p.kw.account||0)+(p.kw.amount||0),0):0),kwd=k=>{const d=new Set();M.forEach(p=>{if(p.kwDays[k])p.kwDays[k].forEach(x=>d.add(x));});return d.size;};
    const pc=v=>Math.round(v*100)+'%',replies=[].concat(...M.map(p=>p.replies)),rm=replies.length>=30?median(replies):null;
    const adj={dawn:[S('dawn')/T,'새벽 메시지',pc(S('dawn')/T)],early:[S('early')/T,'새벽 5~6시 메시지',pc(S('early')/T)],eve:[S('eve')/T,'저녁 메시지',pc(S('eve')/T)],
      kk:[S('kk')/TX,'말풍선당 ㅋ',(S('kk')/TX).toFixed(1)+'개'],ex:[S('ex')/TX,'느낌표 말풍선',pc(S('ex')/TX)],q:[S('q')/TX,'물음표 말풍선',pc(S('q')/TX)],
      cho:[S('cho')/TX,'초성만 쓴 말풍선',pc(S('cho')/TX)],tilde:[S('tilde')/TX,'물결(~) 말풍선',pc(S('tilde')/TX)],emoticon:[S('emoticon')/T,'이모티콘',pc(S('emoticon')/T)],
      long:[S('long200')/TX,'200자 넘는 말풍선',fmt(S('long200'))+'개'],photo:[S('photos')/T,'사진',fmt(S('photos'))+'장'],
      reply:[rm==null?0:1/Math.max(.25,rm),'답장 중앙값',rm==null?'':rm+'분'],slow:[rm==null?0:rm/60,'답장 중앙값',rm==null?'':rm+'분'],
      ell:[S('ell')/TX,'말줄임표 말풍선',pc(S('ell')/TX)],oneSyl:[S('oneSylR')/Math.max(1,replies.length),'한두 글자 답장',pc(S('oneSylR')/Math.max(1,replies.length))]};
    const noun={};for(const k in ROOM_NOUN){const v=kw(k),d=kwd(k);noun[k]=[v>=8&&d>=4?v/T*1000:0,ROOM_LABEL[k],fmt(v)+'회 · '+d+'일'];}
    return {adj,noun};
  }
  /* ---------- 개인 칭호: 형용사(그 사람이 방 중앙값에서 가장 멀리 떨어진 습관, 위 · 아래 둘 다) + 명사(방에서 가장 앞서는 역할) ----------
     방 안에서 겹치지 않게: 역할은 앞선 정도가 큰 사람부터 하나씩 가져가고, 이미 나간 역할이면 다음으로 앞선 역할. 이름 후보는 여럿이고 사람마다 해시로 고름 */
  const TITLE_ADJ={dawn:[['새벽 3시에도 깨어있는','새벽을 지키는','불 꺼진 뒤 활동하는'],['밤 11시면 소등하는','일찍 자는','자정 전에 퇴근하는']],
    early:[['해 뜨기 전에 일어나는','아침형','알람보다 빠른'],null],reply:[['0.3초 만에 답하는','칼같이 답하는','알림 오자마자 답하는'],['다음 날 답장하는','답장 숙성시키는','느긋하게 답하는']],
    kk:[['ㅋ로 숨 쉬는','웃음 헤픈','ㅋㅋ 장전된'],['웃음 아끼는','진지한','표정 관리하는']],long:[['논문 분량으로 쓰는','장문 쓰는','스크롤 길게 만드는'],null],
    short:[['세 글자로 끝내는','단답형','짧고 굵은'],null],photo:[['갤러리를 통째로 올리는','일단 찍고 보는','사진으로 말하는'],null],
    burst:[['혼자 10연타 치는','몰아서 보내는','연속 발사하는'],null],gap:[['한 달씩 잠수 타는','잊을 만하면 나타나는','가끔 출몰하는'],null],
    weekend:[['주말에만 출몰하는','주말에 살아나는'],['평일에만 일하는','주말엔 쉬는']],q:[['물음표 달고 사는','궁금한 게 많은','질문 많은'],null],
    ex:[['느낌표 남발하는','텐션 높은','목청 큰'],null],cho:[['초성으로 대화하는','자음만 쓰는'],null],tilde:[['말끝마다 물결치는','물결 타는'],null],
    emoticon:[['이모티콘으로 대답하는','이모티콘 부자인'],null],vol:[['쉬지 않고 떠드는','말 많은','멈추지 않는'],['눈으로만 읽는','조용히 지켜보는','말 아끼는']]};
  const TITLE_NOUN={top:['대주주','최대 주주','지분 1위'],lurk:['눈팅 전문가','조용한 관찰자','잠복 요원'],start:['화제 공급처','대화 시동꾼','이야기 보따리'],
    revive:['부활 담당','정적 파괴자','심폐소생 담당'],close:['마무리 투수','막차 담당','불 끄는 사람'],morning:['아침 알람','모닝콜 담당'],long:['해설위원','논설위원','장문 작가'],
    react:['리액션 부장','웃음 담당','방청객 대표'],photo:['기록 담당','전속 사진사','찍사'],settle:['총무','정산 장관','N빵 위원장'],ask:['질문 담당','궁금증 공급처']};
  function personTitles(chat,c){
    const M=c.M,N=chat.people.length,msgs=chat.msgs,seed=fnv(chat.people.join('|')+'|'+msgs.length),act=M.map(p=>p.msgs>=30);
    if(N<2||act.filter(Boolean).length<2)return [];
    const runs=Array(N).fill(0),ends=Array(N).fill(0),revive=Array(N).fill(0),wk=Array(N).fill(0);
    for(let i=0,run=1;i<msgs.length;i++){const m=msgs[i],nx=msgs[i+1];
      if(nx&&nx.a===m.a&&nx.t-m.t<=2)run++;else{if(run>=5)runs[m.a]++;run=1;}
      if(!nx||nx.t-m.t>=SESSION_GAP)ends[m.a]++;if(i&&m.t-msgs[i-1].t>=1440)revive[m.a]++;
      const wd=dayInfo(Math.floor(m.t/1440)).wd;if(wd===0||wd===6)wk[m.a]++;}
    const T=M.reduce((a,p)=>a+p.msgs,0)||1,per=(p,k,d)=>(p[k]||0)/Math.max(1,d);
    const val=(p,i)=>({dawn:per(p,'dawn',p.msgs),early:per(p,'early',p.msgs),reply:p.replies.length>=10?1/Math.max(.25,median(p.replies)):null,kk:per(p,'kk',p.text),
      long:per(p,'long200',p.text),short:p.replies.length>=10?p.oneSylR/p.replies.length:null,photo:per(p,'photos',p.msgs),burst:runs[i]/Math.max(1,p.msgs)*100,
      gap:p.maxGap||0,weekend:wk[i]/Math.max(1,p.msgs),q:per(p,'q',p.text),ex:per(p,'ex',p.text),cho:per(p,'cho',p.text),tilde:per(p,'tilde',p.text),emoticon:per(p,'emoticon',p.msgs),vol:p.msgs/T*N});
    const V=M.map(val),med=k=>median(V.filter((v,i)=>act[i]&&v[k]!=null).map(v=>v[k]))||0;
    const MED={};for(const k in TITLE_ADJ)MED[k]=med(k);
    const share=(arr,i)=>{const t=arr.reduce((a,b,j)=>a+(act[j]?b:0),0);return t?arr[i]/t-1/N:0;};
    const roles={top:M.map(p=>p.msgs),start:M.map(p=>p.sess),revive,close:ends,morning:M.map(p=>p.amFirst),long:M.map(p=>p.long200),react:M.map(p=>p.kk),photo:M.map(p=>p.photos),
      settle:M.map(p=>(p.kw.settle||0)+(p.kw.account||0)),ask:M.map(p=>p.q)};
    const out=[],taken=new Set(),cand=[];
    M.forEach((p,i)=>{if(!p.msgs)return;
      for(const k in roles){const sc=share(roles[k],i);if(sc>0)cand.push({i,k,sc});}
      if(act[i])cand.push({i,k:'lurk',sc:Math.max(0,1/N-p.msgs/T)*.9});});
    cand.sort((a,b)=>b.sc-a.sc);const role=M.map((p,i)=>p.msgs&&!act[i]?'lurk':null);
    for(const x of cand){if(role[x.i]||taken.has(x.k))continue;role[x.i]=x.k;taken.add(x.k);}
    /* 역할이 모자라면(사람이 많은 방) 그 사람이 가장 앞선 역할을 겹쳐 쓰고, 이름 후보를 바꿔 칭호가 겹치지 않게 함 */
    M.forEach((p,i)=>{if(p.msgs&&!role[i]){const x=cand.find(y=>y.i===i);role[i]=x?x.k:'top';}});
    const usedT=new Set();
    M.forEach((p,i)=>{if(!p.msgs)return;const k=role[i]||'top',h=(salt)=>fnv(seed+'|'+chat.people[i]+'|'+salt),pick=(l,salt)=>l[h(salt)%l.length];
      let best=null;if(act[i])for(const a in TITLE_ADJ){const v=V[i][a],m=MED[a];if(v==null||(!m&&!v))continue;const z=Math.log((v+m*.1+1e-6)/(m*1.1+1e-6)),dir=z>0?0:1;
        if(!TITLE_ADJ[a][dir]||Math.abs(z)<Math.log(1.5))continue;if(!best||Math.abs(z)>best.z)best={a,dir,z:Math.abs(z)};}
      const AL=best?TITLE_ADJ[best.a][best.dir]:(act[i]?['꾸준한','성실한','자리를 지키는','늘 그 자리에 있는']:['조용히 지켜보는','눈으로만 읽는','가끔 들르는','읽고 지나가는','숨어 있는']);
      const NL=k==='lurk'?TITLE_NOUN.lurk.concat(['유령 회원','방청객']):TITLE_NOUN[k];let title='';
      for(let t=0;t<AL.length*NL.length;t++){const a0=AL[(h('a')+t)%AL.length],n0=NL[(h('n')+Math.floor(t/AL.length))%NL.length];title=a0+' '+n0;const tok=w=>new Set(w.match(/[가-힣]{2}/gu)||[]),ta=tok(a0);if(!usedT.has(title)&&![...tok(n0)].some(x=>ta.has(x)))break;}
      usedT.add(title);out.push({i,name:chat.people[i],title,habit:best?best.a:null,above:best?best.dir===0:null,role:k});});
    return out;
  }
  function roomName(chat,c){
    const N=chat.people.length,{adj,noun}=roomTraits(chat,c),seed=fnv(chat.people.join('|')+'|'+chat.msgs.length);
    const rank=o=>Object.entries(o).filter(([,v])=>v[2]!=='').map(([k,[v,label,value]])=>({k,score:v/ROOM_CAL[k],label,value})).sort((a,b)=>b.score-a.score||(a.k<b.k?-1:1));
    const A=rank(adj),Nn=rank(noun),pick=(list,salt)=>list[fnv(seed+'|'+salt)%list.length];
    const a=A[0]&&A[0].score>=1?A[0]:null,n=Nn[0]&&Nn[0].score>=1?Nn[0]:null;
    const adjName=a?pick(ROOM_ADJ[a.k],a.k):pick(['수다스러운','오늘도 떠드는','꾸준히 모이는'],'a0');
    const nounName=n?pick(ROOM_NOUN[n.k],n.k):pick(N===2?['단짝','콤비','짝꿍','듀오']:(a&&a.k==='photo'?['사진 동호회','찍사 모임']:['수다 동호회','단톡 공동체','수다 연합','이야기 클럽']),'n0');
    const used=[a,n].filter(Boolean),nm=x=>(ROOM_ADJ[x.k]||ROOM_NOUN[x.k])[0];
    return {kind:'roomName',name:adjName+' '+nounName,titles:personTitles(chat,c),tags:used.map(x=>({label:x.label,value:x.value})),
      traits:A.slice(0,6).concat(Nn.filter(x=>x.score>0).slice(0,4)).map(x=>({name:nm(x),label:x.label,value:x.value,times:Math.round(x.score*10)/10})),people:N,members:chat.people.slice()};
  }
  function statsCards(chat,c=compute(chat),options={}){
    const {fixed,pool}=statCandidates(chat,c,options),chosen=[],ORDER=STATS.order,on=k=>STATS.on[k]!==false;
    chosen.push(...pool.filter(x=>on(x.kind)).sort((a,b)=>ORDER.indexOf(a.kind)-ORDER.indexOf(b.kind)));
    const cards=fixed.filter(x=>on(x.kind)).concat(chat.msgs.length>=100?[roomName(chat,c)]:[],chosen),spec=options.spec||root.SPEC;
    /* 기록실: 예전 인증서 기준으로 본 방 안의 최고 기록 (한 사람 최대 2줄, 같은 문서는 한 번) */
    const all=spec?records(chat,c,spec):[];
    if(all.length&&on('records')){
      const top=[],perWho={},seen=new Set();
      for(const r of all){if(top.length>=6)break;if(seen.has(r.id)||(perWho[r.who]||0)>=2)continue;seen.add(r.id);perWho[r.who]=(perWho[r.who]||0)+1;top.push(r);}
      cards.push({kind:'records',top,all:all.slice(0,40),total:all.length});
    }
    return cards;
  }

  // ---------- 발급 ----------
  const ratio = (a, b) => (b ? a / b : 0);
  const r1 = (x) => Math.round(x * 10) / 10;
  function issuersOf(s) { return s.issuers.split(',').map(x=>x.trim()); }
  function makeLook(fp,TD,db) {
    const award = ['골드 포일', '샴페인 골드', '앤티크 골드', '화이트 골드', '골드 기요셰', '실버 크롬', '플래티넘', '브러시드 실버', '실버 기요셰', '실버 펄'];
    const fins = TD.finishes; const main = fins.slice(0, 50).map((f) => f[0]); const paper = fins.slice(57).map((f) => f[0]);
    function look(who, e, issuer) {
      const h = fnv(fp + '|' + who + '|' + e.s.id); const pool = e.s.type === '표창장' ? award : e.s.type === '질병' ? paper : main;
      const fname = pool[h % pool.length]; const f = fins.find((x) => x[0] === fname);
      const key = fp + '|' + who + '|' + e.s.id + (issuer && issuer !== issuersOf(e.s)[0] ? '|' + issuer : ''); let fresh = false;
      if (!(key in db.serials)) { db.serials[key] = ++db.counter; fresh = true; }
      const art = 1 + (fnv(key + 'n') % 99), par = 1 + (fnv(key + 'm') % 20);
      return { finish: fname, bg: f[1], holo: f[2], ink: f[3], paper: e.s.type === '질병', noise: 1 + ((h >>> 7) % 100), edge: 1 + ((h >>> 14) % 10), serial: db.serials[key], fresh: fresh, article: '제' + art + '조 제' + par + '항' };
    }
    return look;
  }
  function issuePerson(result,TD,db,recipient,min=FUN_MIN){
    const p=result.people[recipient];
    if(!result.recap||!Number.isInteger(recipient)||!p)throw Error('발급받을 사람을 선택해 주세요.');
    const look=makeLook(result.fp,TD,db);
    /* 한 사람 최대 3장, 가장 웃긴(점수 높은) 것만: 첫 장 뒤로는 0.85 미만이면 뺌 */
    const top=p.evals.slice().sort((a,b)=>b.score-a.score||a.sequence-b.sequence).filter((e,k)=>k<PER_PERSON&&(k===0||e.score>=min));
    const automatic=top.map(main=>({main,issuer:issuersOf(main.s)[0],versions:[],look:look(p.name,main)}));
    const fallback=p.msgs>0&&!automatic.length?{kind:'observer',rid:'C00',title:'대화 참여 인증서',
      issuer:'단톡방 인사처',type:'인증서',copy:'이 방의 대화에 참여한 기록을 인증합니다.',
      stats:[['메시지',p.msgs],['활동일',p.days+'일']],reason:'기록된 메시지 1개 이상',
      look:look(p.name,{s:{id:'C00',type:'인증서'}})}:null;
    return {...p,automatic,rep:automatic[0]||null,list:automatic.slice(1),fallback};
  }
  const PER_PERSON=3,FUN_MIN=.85;
  /* 통계적으로 뽑은 2026 최고의 순간: 방 전체에서 3–5장. 첫 장 뒤로는 0.9 이상, 한 사람 최대 2장, 같은 장면 모양 + 주제는 한 장.
     개인 인증서: 최고의 순간에 안 들어간 그 사람의 가장 좋은 카드 → 없으면 가장 좋은 카드 → 없으면 참여 인증서 */
  const MOMENT_MAX=5,MOMENT_MIN=3,MOMENT_FLOOR=.72,MOMENT_PER_PERSON=2;
  /* 최고의 순간은 '이런 일이 있었다' 장면만 (횟수 · 습관 카드는 통계 화면과 겹쳐서 뺌, Hans 12-21) */
  const EVENT_BANK=new Set(['joke','joke_more','plan_again','plan_cancel','plan_retract','typo','same_question','said_before','resolution','on_my_way','plea','complaint','debt','last_time','menu','qmark','echo']),NOT_SCENE=new Set(['quiet_window','shared_catchphrase']);
  const isEvent=e=>{const s=e&&e.s||{};const st=s.sceneType||'';return s.ev===true||(st.startsWith('bank:')?EVENT_BANK.has(s.family):!!st&&!st.startsWith('moment:')&&!NOT_SCENE.has(st));};
  function issueMoments(result,TD,db){
    const evOnly={...result,people:result.people.map(p=>({...p,evals:(p.evals||[]).filter(isEvent)}))};
    const people=evOnly.people.map((p,i)=>p.msgs>0?issuePerson(evOnly,TD,db,i,MOMENT_FLOOR):null);
    const all=[];
    people.forEach((p,i)=>{if(p)p.automatic.forEach(x=>all.push({x,i,name:p.name}));});
    all.sort((a,b)=>b.x.main.score-a.x.main.score||a.x.main.sequence-b.x.main.sequence);
    const moments=[],per={},groups={};
    for(const it of all){
      if(moments.length>=MOMENT_MAX||(moments.length&&it.x.main.score<MOMENT_FLOOR))break;
      const s=it.x.main.s,g=s.family||s.sceneType||s.id;
      if((groups[g]||0)>=2||(per[it.i]||0)>=MOMENT_PER_PERSON)continue;
      groups[g]=(groups[g]||0)+1;per[it.i]=(per[it.i]||0)+1;moments.push(it);
    }
    const inMoments=new Set(moments.map(m=>m.x));
    const personal=people.map((p,i)=>p?{i,name:p.name,card:p.automatic.find(x=>!inMoments.has(x))||p.automatic[0]||p.fallback,person:p}:null).filter(Boolean);
    return {moments,personal,people:people.filter(Boolean),few:moments.length<MOMENT_MIN};
  }
  /* 시상식 + 칭호 티켓 (awards.js). text는 기기 안 인용(quotes._awards) */
  function issueAwards(result,TD,db,text){
    const AW=typeof module!=='undefined'&&module.exports?require('./awards.js'):root.Awards;
    if(!AW||!result)return {awards:[],titles:{}};
    const look=makeLook(result.fp,TD,db);
    return AW.issue(result,text||{},(who,e)=>look(who,e));
  }
  /* 톡방 이름 인증서: 팩 첫 장. 제목 = 방 이름(예: 새벽감성 애주가들), 부제 = 방 사람들 */
  function issueRoom(result,TD,db,card){
    if(!card||card.kind!=='roomName')return null;
    const people=result.people.map(p=>p.name),who=people.join(' · '),main={s:{id:'RN',type:'인증서'}};
    return {kind:'room',rid:'RN',title:card.name,type:'인증서',issuer:'단톡방 작명소',name:who,people,
      copy:'위 대화방은 '+(card.tags.map(t=>t.label+' '+String(t.value).split(' · ')[0]).join(', ')||'한 해의 대화')+'의 기록으로 보아 이 이름으로 부르기로 합니다.',
      stats:card.tags.map(t=>[t.label,t.value]),reason:'말투 하나 + 주제 하나 (예전 인증서 기준 대비 배수)',look:makeLook(result.fp,TD,db)(who,main)};
  }
  /* 올해 가장 웃긴 대화: 점수가 가장 높은 장면의 인용(기기 안 인용에서). 전화번호 · 링크 · 이메일 · 긴 숫자는 가림 */
  const maskLine=t=>String(t||'').replace(/https?:\/\/\S+|www\.\S+/gi,'(링크)').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'(이메일)').replace(/01[016789][- ]?\d{3,4}[- ]?\d{4}/g,'(전화번호)').replace(/\d[\d -]{8,}\d/g,'(번호)').replace(/([ㅋㅎㅠㅜ])\1{3,}/g,'$1$1$1');
  function funnyQuote(result,quotes){
    if(!quotes||!result?.people)return null;
    let best=null;
    result.people.forEach((p,i)=>(p.evals||[]).forEach(e=>{const q=quotes[e.s.id+'/'+(e.target??i)];if(q&&q.length&&(!best||e.score>best.e.score))best={e,p,q};}));
    if(!best)return null;
    return {kind:'quote',name:best.p.name,title:best.e.s.name,score:best.e.score,lines:best.q.slice(0,3).map(x=>({who:x.who||'',text:maskLine(x.text).slice(0,80)}))};
  }
  /* 통계 카드 순서(STATS.order)에 맞춰 끼워 넣음 (기록실 앞) */
  function insertStat(cards,card){
    if(!card||STATS.on[card.kind]===false)return cards;
    const at=STATS.order.indexOf(card.kind),out=cards.slice();
    let k=out.findIndex(c=>c.kind==='records'||STATS.order.indexOf(c.kind)>at);
    if(k<0)k=out.length;out.splice(k,0,card);return out;
  }
  function snapshot(result,cards){
    const {chat,c,fp,people,battle,evals,isDuo,deferred,recap}=result;/* awards는 아래에서 result.awards로 */
    const cleanBattle=battle?{...battle,rounds:battle.rounds.map(({show,...r})=>({...r,showA:r.a==null?'':show(r.a),showB:r.b==null?'':show(r.b)}))}:null;
    return JSON.parse(JSON.stringify({
      version:SNAPSHOT_VERSION,cards:cards.filter(c=>c.kind!=='memes'&&c.kind!=='callNames'&&c.kind!=='quote').map(({excerpt,word,words,lines,domain,messages,...card})=>card),result:{chat:{room:{name:chat.room.name},people:chat.people,msgs:[{t:chat.msgs[0].t},{t:chat.msgs[chat.msgs.length-1].t}]},
      c:{room:{total:c.room.total}},fp,people,battle:cleanBattle,evals,isDuo,deferred,recap,awards:result.awards||{}}
    }));
  }

  const ELIGIBILITY=Object.freeze({messages:100,days:3});
  const SNAPSHOT_VERSION=58;
  function runRecap(chat,TD,db,{computed,deadline=Infinity,stage=()=>{},withQuotes=false}={}){
    const recap=typeof module!=='undefined'&&module.exports?require('./recap.js'):root.Recap;
    const c=computed||compute(chat),M=c.M,isDuo=chat.people.length===2;
    const fp=fnv('ibang-salt|'+chat.msgs.slice(0,50).map(m=>m.a+'@'+m.t).join(',')).toString(16);
    const {evals,quoteFor,citationFor,windowFor}=recap.analyze(chat,{deadline,withQuotes,fp,book:db?(db.issued=db.issued||{}):null});
    stage(3);
    const {assigned,rows:claimed}=recap.assignRoom(evals,chat.people.length,windowFor);
    /* 최고의 순간은 장면만 쓰므로, 나눔에서 빠진 장면 후보도 겹치지 않으면 더 넣음 (사람마다 장면 3장, 같은 종류 방에 3장까지) */
    {const taken=new Set(),owned=new Set(assigned.flat().map(e=>e.s.id)),fam={},key=e=>e.s.family||e.s.sceneType||e.s.id;
      for(const l of assigned)for(const e of l){for(const id of windowFor(e))taken.add(id);if(isEvent(e))fam[key(e)]=(fam[key(e)]||0)+1;}
      for(const e of evals.filter(x=>isEvent(x)&&!assigned[x.target]?.includes(x)).sort((a,b)=>b.score-a.score)){
        const mine=assigned[e.target],w=windowFor(e);if(!mine||mine.length>=5||owned.has(e.s.id)||mine.filter(isEvent).length>=3||(fam[key(e)]||0)>=3||w.some(id=>taken.has(id)))continue;
        mine.push(e);owned.add(e.s.id);fam[key(e)]=(fam[key(e)]||0)+1;for(const id of w)taken.add(id);}}
    const people=chat.people.map((name,i)=>({name,i,msgs:M[i].msgs,days:M[i].days.size,eligible:M[i].msgs>0,
      evals:assigned[i],rep:null,list:[],automatic:[],fallback:null}));
    stage(4);
    const battle=isDuo&&M.every(m=>m.msgs>=ELIGIBILITY.messages&&m.days.size>=ELIGIBILITY.days)?verdict(M,c,chat):null;
    stage(5);
    /* 시상식(듀오 · 방장 · 생사확인) + 칭호: 숫자는 결과에, 인용 · 칭호 글자는 기기 안 인용(quotes._awards)에 */
    const AW=typeof module!=='undefined'&&module.exports?require('./awards.js'):root.Awards;
    const aw=AW?AW.compute(chat):null;
    const result={chat,c,fp,people,battle,evals,isDuo,deferred:true,recap:true,awards:aw?aw.awards:{}};
    if(!quoteFor)return result;
    const fallbackRows=new Map(people.filter(p=>p.msgs&&!p.evals.length).map(p=>[p.i,[]]));
    for(let id=0;id<chat.msgs.length;id++){
      const row=chat.msgs[id],source=fallbackRows.get(row.a);
      if(source&&!source.length&&row.type==='text'&&row.text.trim()&&!claimed.has(id))source.push(id);
    }
    const quotes={},citations={};
    const scenePlan=people.flatMap(p=>p.evals.length?p.evals.map(e=>{
      const key=e.s.id+'/'+p.i;
      quotes[key]=quoteFor(e);
      const copy=citationFor(e);
      if(copy)citations[key]=copy;
      return {key,category:e.s.name,stats:e.stats,rows:windowFor(e)};
    }):p.msgs?[{key:'C00/'+p.i,category:'대화 참여 인증서',stats:[['메시지',p.msgs],['활동일',p.days+'일']],rows:[]}]:[]);
    for(const [person,rows] of fallbackRows)quotes['C00/'+person]=quoteFor(null,rows);
    if(aw)quotes._awards=aw.text;
    return {...result,quotes,citations,scenePlan};
  }
  // ---------- 기록실: 예전 인증서 기준을 통계로 (발급하지 않음) ----------
  // 이전 120종 중 대화 기록만으로 판정되는 항목을 방 안 최고 기록 · 기준 통과 기록으로 보여 줌.
  const RECORD_FUN={"R007":3,"R008":3,"R069":3,"R039":1,"R040":1,"R072":3,"R071":2,"R009":2,"R070":2,"R073":3,"R100":3,"R120":3,"R004":2,"R116":3,"R005":2,"R099":3,"R117":3,"R006":2,"R119":3,"R003":2,"R118":3,"R068":2,"R115":3,"R002":3,"R067":3,"R113":3,"R001":2,"R066":1,"R098":3,"R038":1,"R074":3,"R114":3,"R012":3,"R010":2,"R011":2,"R075":2,"R042":2,"R095":1,"R096":1,"R101":3,"R091":1,"R062":1,"R102":2,"R052":1,"R064":1,"R093":1,"R041":1,"R013":2,"R121":3,"R014":2,"R015":2,"R016":3,"R020":2,"R021":3,"R022":2,"R078":3,"R106":3,"R024":2,"R025":2,"R023":2,"R063":2,"R061":2,"R026":2,"R079":1,"R080":2,"R049":1,"R050":1,"R081":2,"R107":3,"R043":1,"R044":1,"R045":1,"R051":1,"R103":3,"R017":3,"R018":3,"R019":3,"R046":1,"R047":2,"R048":2,"R058":1,"R077":2,"R104":3,"R105":3,"R027":3,"R082":3,"R083":3,"R084":3,"R108":3,"R028":3,"R029":2,"R030":2,"R053":2,"R054":2,"R055":2,"R056":2,"R057":2,"R085":2,"R086":2,"R109":3,"R031":3,"R032":3,"R033":3,"R034":2,"R035":3,"R088":3,"R089":3,"R059":2,"R060":2,"R087":2,"R110":3,"R036":2,"R037":2,"R090":3,"R092":2,"R111":3,"R065":1,"R097":1,"R112":3,"R094":1};
  const RULES = (() => {
  const I = [];
  const add = (o) => I.push(Object.assign({ scope: 'person', mode: 'all' }, o));
  // 웃음
  add({ id: 'R007', key: 'kk', kind: 'max', val: (p) => p.kk, ok: (p) => p.kk >= 50, thr: 50, unit: '개', stats: (p, c) => [['ㅋ 총개수', p.kk], ['방 전체 ㅋ 지분', Math.round(ratio(p.kk, c.kkTotal) * 100) + '%']] });
  add({ id: 'R008', key: 'kk', kind: 'max', val: (p) => p.kk, ok: (p) => p.kk >= 50, thr: 50, unit: '개', stats: (p, c) => [['ㅋ 총개수', p.kk], ['방 전체 ㅋ 지분', Math.round(ratio(p.kk, c.kkTotal) * 100) + '%']] });
  add({ id: 'R069', key: 'kkRun', kind: 'max', val: (p) => p.kkRun, ok: (p) => p.kkRun >= 10, thr: 10, unit: '연속', stats: (p) => [['최장 ㅋ', p.kkRun + '연속']] });
  add({ id: 'R039', key: 'kkDays', kind: 'max', val: (p) => p.kkDays.size, ok: (p) => p.kkDays.size >= 10, thr: 10, unit: '일', stats: (p) => [['웃음 활동일', p.kkDays.size + '일']] });
  add({ id: 'R040', key: 'kkMonth', kind: 'max', val: (p) => Math.max(0, ...Object.values(p.kkMonth)), ok: (p) => Math.max(0, ...Object.values(p.kkMonth)) >= 30, thr: 30, unit: '개', stats: (p) => { const e = Object.entries(p.kkMonth).sort((a, b) => b[1] - a[1])[0] || ['-', 0]; return [['최고의 달', e[0].split('-')[1] + '월'], ['그 달 웃음 메시지', e[1]]]; } });
  add({ id: 'R072', key: 'kkMulti', kind: 'thr', val: (p) => p.kkMulti, ok: () => true, thr: 5, unit: '건', stats: (p) => [['ㅋ 덩어리 2개 이상', p.kkMulti + '건']] });
  add({ id: 'R071', scope: 'pair', key: 'relay', kind: 'thr', val: (q) => q.relay, ok: () => true, thr: 6, unit: '회', stats: (q) => [['웃음 릴레이 최장', q.relay + '회']] });
  // 문장부호
  add({ id: 'R004', key: 'q', kind: 'max', val: (p) => p.q, ok: (p) => p.q >= 20, thr: 20, unit: '개', stats: (p) => [['물음표', p.q]] });
  add({ id: 'R116', key: 'q', kind: 'max', val: (p) => p.q, ok: (p) => p.q >= 20, thr: 20, unit: '개', stats: (p) => [['물음표', p.q]] });
  add({ id: 'R005', key: 'ex', kind: 'max', val: (p) => p.ex, ok: (p) => p.ex >= 20, thr: 20, unit: '개', stats: (p) => [['느낌표', p.ex]] });
  add({ id: 'R099', key: 'ex', kind: 'max', val: (p) => p.ex, ok: (p) => p.ex >= 20, thr: 20, unit: '개', stats: (p) => [['느낌표', p.ex]] });
  add({ id: 'R117', key: 'ex', kind: 'max', val: (p) => p.ex, ok: (p) => p.ex >= 20, thr: 20, unit: '개', stats: (p) => [['느낌표', p.ex]] });
  add({ id: 'R006', key: 'mix', kind: 'thr', val: (p) => ratio(p.mix, p.text) * 100, ok: (p) => p.mix >= 5, thr: 2, unit: '%', stats: (p) => [['?! 메시지', p.mix], ['비율', r1(ratio(p.mix, p.text) * 100) + '%']] });
  add({ id: 'R119', key: 'mix', kind: 'thr', val: (p) => ratio(p.mix, p.text) * 100, ok: (p) => p.mix >= 5, thr: 2, unit: '%', stats: (p) => [['?! 메시지', p.mix], ['비율', r1(ratio(p.mix, p.text) * 100) + '%']] });
  add({ id: 'R003', key: 'tilde', kind: 'thr', val: (p) => ratio(p.tilde, p.text) * 100, ok: (p) => p.tilde >= 10, thr: 10, unit: '%', stats: (p) => [['물결 끝맺음', p.tilde], ['비율', r1(ratio(p.tilde, p.text) * 100) + '%']] });
  add({ id: 'R118', key: 'ell', kind: 'thr', val: (p) => ratio(p.ell, p.text) * 100, ok: (p) => p.ell >= 10, thr: 15, unit: '%', stats: (p) => [['말줄임 끝맺음', p.ell], ['비율', r1(ratio(p.ell, p.text) * 100) + '%']] });
  add({ id: 'R068', key: 'punct', kind: 'thr', val: (p) => ratio(p.punct, p.text) * 100, ok: (p) => p.punct >= 20, thr: 40, unit: '%', stats: (p) => [['문장부호 메시지', p.punct], ['비율', r1(ratio(p.punct, p.text) * 100) + '%']] });
  add({ id: 'R115', key: 'punct', kind: 'thr', val: (p) => ratio(p.punct, p.text) * 100, ok: (p) => p.punct >= 20, thr: 40, unit: '%', stats: (p) => [['문장부호 메시지', p.punct], ['비율', r1(ratio(p.punct, p.text) * 100) + '%']] });
  // 언어
  add({ id: 'R002', key: 'gg', kind: 'thr', val: (p) => ratio(p.gg, p.text) * 100, ok: (p) => p.gg >= 10, thr: 2, unit: '%', stats: (p) => [['ㄱㄱ 단독', p.gg]] });
  add({ id: 'R067', key: 'cho', kind: 'thr', val: (p) => ratio(p.cho, p.text) * 100, ok: (p) => p.cho >= 10, thr: 10, unit: '%', stats: (p) => [['초성 메시지', p.cho], ['비율', r1(ratio(p.cho, p.text) * 100) + '%']] });
  add({ id: 'R113', key: 'cho', kind: 'thr', val: (p) => ratio(p.cho, p.text) * 100, ok: (p) => p.cho >= 10, thr: 10, unit: '%', stats: (p) => [['초성 메시지', p.cho], ['비율', r1(ratio(p.cho, p.text) * 100) + '%']] });
  add({ id: 'R001', key: 'spellGood', kind: 'thr', val: (p) => ratio(p.checked - p.typo, p.checked) * 100, ok: (p) => p.checked >= 50, thr: 98, unit: '%', stats: (p) => [['검사 메시지', p.checked], ['정확도', r1(ratio(p.checked - p.typo, p.checked) * 100) + '%']] });
  add({ id: 'R066', key: 'spellGood', kind: 'thr', val: (p) => ratio(p.checked - p.typo, p.checked) * 100, ok: (p) => p.checked >= 50, thr: 98, unit: '%', stats: (p) => [['검사 메시지', p.checked], ['정확도', r1(ratio(p.checked - p.typo, p.checked) * 100) + '%']] });
  add({ id: 'R098', key: 'spellBad', kind: 'thr', val: (p) => ratio(p.typo, p.checked) * 100, ok: (p) => p.checked >= 50 && p.typo >= 10, thr: 20, unit: '%', stats: (p) => [['틀린 메시지', p.typo], ['오류율', r1(ratio(p.typo, p.checked) * 100) + '%']] });
  add({id:'R038',key:'spacing',kind:'thr',val:p=>ratio(p.spacingCorrect,p.spacingChecked)*100,ok:p=>p.spacingChecked>=20,thr:95,unit:'%',stats:p=>[['검사 표현',p.spacingChecked],['올바른 표현',p.spacingCorrect],['정확도',r1(ratio(p.spacingCorrect,p.spacingChecked)*100)+'%']]});
  // 분량
  add({ id: 'R010', key: 'msgs', kind: 'max', val: (p) => p.msgs, ok: (p) => p.msgs >= 100, thr: 100, unit: '개', stats: (p, c) => [['메시지', p.msgs], ['방 지분', Math.round(ratio(p.msgs, c.total) * 100) + '%']] });
  add({ id: 'R011', key: 'long200', kind: 'thr', val: (p) => ratio(p.long200, p.text) * 100, ok: (p) => p.long200 >= 5, thr: 5, unit: '%', stats: (p) => [['200자 이상', p.long200 + '개']] });
  add({ id: 'R075', key: 'maxLen', kind: 'max', val: (p) => p.maxLen, ok: (p) => p.maxLen >= 300, thr: 300, unit: '자', stats: (p) => [['가장 긴 말풍선', p.maxLen + '자']] });
  add({ id: 'R042', key: 'dayMax', kind: 'max', val: (p) => Math.max(0, ...Object.values(p.perDay)), ok: (p) => Math.max(0, ...Object.values(p.perDay)) >= 100, thr: 100, unit: '개', stats: (p) => { const e = Object.entries(p.perDay).sort((a, b) => b[1] - a[1])[0]; return [['폭주한 날', dateLabel(+e[0])], ['그날 메시지', e[1]]]; } });
  add({ id: 'R091', key: 'days', kind: 'max', val: (p) => p.days.size, ok: (p) => p.days.size >= 10, thr: 10, unit: '일', stats: (p, c) => [['활동일', p.days.size + '일'], ['참여율', Math.round(ratio(p.days.size, c.roomDays) * 100) + '%']] });
  add({ id: 'R062', key: 'weeks', kind: 'thr', mode: 'group', val: (p) => p.weekStreak, ok: () => true, thr: 8, unit: '주', stats: (p) => [['연속 참여', p.weekStreak + '주']] });
  // 이모지 · 사진
  add({ id: 'R041', key: 'emoTypes', kind: 'thr', val: (p) => p.emoSet.size, ok: () => true, thr: 20, unit: '종', stats: (p) => [['고유 이모지', p.emoSet.size + '종']] });
  add({ id: 'R013', key: 'emoticon', kind: 'thr', val: (p) => ratio(p.emoticon, p.msgs) * 100, ok: (p) => p.emoticon >= 10, thr: 15, unit: '%', stats: (p) => [['이모티콘', p.emoticon], ['비율', r1(ratio(p.emoticon, p.msgs) * 100) + '%']] });
  add({ id: 'R121', key: 'emoticon', kind: 'thr', val: (p) => ratio(p.emoticon, p.msgs) * 100, ok: (p) => p.emoticon >= 10, thr: 15, unit: '%', stats: (p) => [['이모티콘', p.emoticon], ['비율', r1(ratio(p.emoticon, p.msgs) * 100) + '%']] });
  add({ id: 'R014', key: 'photos', kind: 'max', val: (p) => p.photos, ok: (p) => p.photos >= 10, thr: 10, unit: '장', stats: (p) => [['사진', p.photos + '장']] });
  add({ id: 'R015', key: 'photos', kind: 'max', val: (p) => p.photos, ok: (p) => p.photos >= 10, thr: 10, unit: '장', stats: (p) => [['사진', p.photos + '장']] });
  add({ id: 'R016', key: 'photoMB', kind: 'thr', val: (p) => p.photos * 2, ok: (p) => p.photos >= 20, thr: 50, unit: 'MB', stats: (p) => [['사진', p.photos + '장'], ['추정 용량', p.photos * 2 + 'MB (1장 2MB 가정)']] });
  // 세션 · 시간
  add({ id: 'R020', key: 'sess', kind: 'max', val: (p) => p.sess, ok: (p) => p.sess >= 10, thr: 10, unit: '회', stats: (p, c) => [['선톡', p.sess + '회'], ['지분', Math.round(ratio(p.sess, c.sessions) * 100) + '%']] });
  add({ id: 'R021', key: 'sess', kind: 'max', val: (p) => p.sess, ok: (p) => p.sess >= 10, thr: 10, unit: '회', stats: (p, c) => [['선톡', p.sess + '회'], ['지분', Math.round(ratio(p.sess, c.sessions) * 100) + '%']] });
  add({ id: 'R022', key: 'sess', kind: 'max', val: (p) => p.sess, ok: (p) => p.sess >= 10, thr: 10, unit: '회', stats: (p, c) => [['선톡', p.sess + '회'], ['새벽 메시지', p.dawn]] });
  add({ id: 'R078', key: 'sessShare', kind: 'thr', val: (p, c) => ratio(p.sess, c.sessions) * 100, ok: (p) => p.sess >= 10, thr: 50, unit: '%', stats: (p, c) => [['선톡', p.sess + '회'], ['점유율', Math.round(ratio(p.sess, c.sessions) * 100) + '%']] });
  add({ id: 'R106', key: 'sessLow', kind: 'thr', mode: 'group', dir: 'low', val: (p, c) => ratio(p.sess, c.sessions) * 100, ok: (p) => p.joined >= 20, thr: 5, unit: '%', stats: (p, c) => [['참여 세션', p.joined], ['선톡 지분', r1(ratio(p.sess, c.sessions) * 100) + '%']] });
  add({ id: 'R024', key: 'amFirst', kind: 'thr', val: (p) => ratio(p.amFirst, p.days.size) * 100, ok: (p) => p.amFirst >= 7, thr: 20, unit: '%', stats: (p) => [['오전 첫 메시지', p.amFirst + '일']] });
  add({ id: 'R025', key: 'wkFirst', kind: 'thr', val: (p, c) => ratio(p.wkFirst, c.wkDays) * 100, ok: (p) => p.wkFirst >= 4, thr: 30, unit: '%', stats: (p, c) => [['주말 첫 메시지', p.wkFirst + '일'], ['비율', Math.round(ratio(p.wkFirst, c.wkDays) * 100) + '%']] });
  add({ id: 'R026', key: 'dawnDays', kind: 'max', val:p=>ratio(p.dawnDays.size,p.days.size)*100, ok:p=>p.dawnDays.size>=10, thr:null, unit:'%', stats:p=>[['새벽 활동일',p.dawnDays.size+'일'],['활동일 대비',r1(ratio(p.dawnDays.size,p.days.size)*100)+'%']] });
  add({ id: 'R079', key: 'dawnShare', kind: 'thr', val:p=>ratio(p.dawn,p.msgs)*100, ok:p=>p.dawn>=20, thr:40, unit:'%', stats:p=>[['새벽 메시지',p.dawn],['비율',r1(ratio(p.dawn,p.msgs)*100)+'%']] });
  add({ id: 'R080', key: 'h2', kind: 'thr', val:p=>ratio(p.h2Days.size,p.days.size)*100, ok:p=>p.h2Days.size>=5, thr:20, unit:'%', stats:p=>[['02시 활동일',p.h2Days.size+'일'],['활동일 대비',r1(ratio(p.h2Days.size,p.days.size)*100)+'%']] });
  add({ id: 'R049', key: 'early', kind: 'thr', val: (p) => p.early, ok: (p) => p.earlyDays.size >= 5, thr: 10, unit: '개', stats: (p) => [['05~06시 메시지', p.early], ['일수', p.earlyDays.size + '일']] });
  add({ id: 'R050', key: 'dawnLong', kind: 'max', val:p=>p.dawnLongSess, ok:p=>p.dawnLongSess>=3, thr:3, unit:'회', stats:p=>[['새벽까지 이어진 긴 대화',p.dawnLongSess+'회']] });
  add({ id: 'R081', key: 'eve', kind: 'thr', val: (p) => ratio(p.eve, p.msgs) * 100, ok: (p) => p.eve >= 20, thr: 50, unit: '%', stats: (p) => [['저녁 메시지', p.eve], ['비율', Math.round(ratio(p.eve, p.msgs) * 100) + '%']] });
  add({ id: 'R102', key: 'absent', kind: 'thr', mode: 'group', val: (p) => p.maxGap, ok: (p, c) => c.roomDays >= 10, thr: 30, unit: '일', stats: (p) => [['최장 비활동', p.maxGap + '일']] });
  add({id:'R052',key:'weekdayPattern',kind:'thr',val:p=>ratio(p.weekdayPattern.wins,p.weekdayPattern.weeks)*100,ok:p=>p.weekdayPattern.weeks>=8,thr:60,unit:'%',est:'관측 범위 내 완전한 월~일 주 기준, 기록 연속성 가정',stats:p=>[['최다 요일',p.weekdayPattern.weekday?p.weekdayPattern.weekday+'요일':'없음'],['해당 요일 단독 최다 주',p.weekdayPattern.wins+'주'],['관측 주',p.weekdayPattern.weeks+'주'],['비율',r1(ratio(p.weekdayPattern.wins,p.weekdayPattern.weeks)*100)+'%']]});
  // 답장 (1:1 전용)
  add({ id: 'R043', key: 'replyMed', kind: 'min', mode: 'duo', val: (p) => median(p.replies), ok: (p) => p.replies.length >= 30, thr: null, unit: '분', stats: (p) => [['답장 중앙값', median(p.replies) + '분'], ['답장 수', p.replies.length]] });
  add({ id: 'R044', key: 'reply1', kind: 'thr', mode: 'duo', val: (p) => ratio(p.replies.filter((x) => x <= 1).length, p.replies.length) * 100, ok: (p) => p.replies.length >= 30, thr: 70, unit: '%', est: '분 단위 기록이라 1분 이내로 추정', stats: (p) => [['1분 이내 답장', Math.round(ratio(p.replies.filter((x) => x <= 1).length, p.replies.length) * 100) + '%']] });
  add({ id: 'R045', key: 'replySteady', kind: 'thr', mode: 'duo', val: (p) => (median(p.replies) <= 1 && pct(p.replies, 0.9) <= 5 ? 100 : 0), ok: (p) => p.replies.length >= 30, thr: 100, unit: '', stats: (p) => [['중앙값', median(p.replies) + '분'], ['90% 구간', pct(p.replies, 0.9) + '분 이내']] });
  add({ id: 'R051', key: 'wkReply', kind: 'thr', mode: 'duo', val: (p) => ratio(p.wkReplies, p.replies.length) * 100, ok: (p) => p.replies.length >= 30, thr: 50, unit: '%', stats: (p) => [['주말 답장 비율', Math.round(ratio(p.wkReplies, p.replies.length) * 100) + '%']] });
  add({ id: 'R114', key: 'oneSyl', kind: 'thr', mode: 'duo', val: (p) => ratio(p.oneSylR, p.replies.length) * 100, ok: (p) => p.replies.length >= 30, thr: 30, unit: '%', stats: (p) => [['한 음절 답장', p.oneSylR], ['비율', r1(ratio(p.oneSylR, p.replies.length) * 100) + '%']] });
  add({ id: 'R120', key: 'kSingle', kind: 'thr', mode: 'duo', val: (p) => ratio(p.kSingleR, p.replies.length) * 100, ok: (p) => p.replies.length >= 30 && p.kSingleR >= 10, thr: 20, unit: '%', stats: (p) => [['ㅋ 한 글자 답장', p.kSingleR]] });
  add({ id:'R103', key:'longReply', kind:'thr', mode:'duo', val:p=>ratio(p.longReply,p.replyTurns)*100, ok:p=>p.replies.length>=20&&p.replyTurns>=20&&p.longReply>=5, thr:25, unit:'%', est:'읽음 여부를 알 수 없는 답장 공백 추정', stats:p=>[['긴 답장 공백',p.longReply],['비율',r1(ratio(p.longReply,p.replyTurns)*100)+'%']] });
  // 키워드 (A+)
  const kwItem = (id, k, thr, label, minDays) => add({ id: id, key: 'kw_' + k, kind: 'thr', val: (p) => p.kw[k] || 0, ok: (p) => (p.kwDays[k] ? p.kwDays[k].size : 0) >= (minDays || 0), thr: thr, unit: '개', stats: (p) => [[label, (p.kw[k] || 0) + '개'], ['언급일', (p.kwDays[k] ? p.kwDays[k].size : 0) + '일']] });
  kwItem('R027', 'animal', 10, '동물 이야기', 5); kwItem('R082', 'alcohol', 10, '술 이야기', 5); kwItem('R083', 'music', 10, '음악 이야기', 5);
  kwItem('R056', 'thanks', 10, '감사 표현', 5); kwItem('R057', 'cheer', 10, '응원 표현', 5); kwItem('R085', 'hello', 10, '안부 질문', 5); kwItem('R108', 'battery', 5, '배터리 언급', 3);
  add({ id: 'R084', key: 'kw_dogDays', kind: 'thr', val: (p) => (p.kwDays.dog ? p.kwDays.dog.size : 0), ok: () => true, thr: 5, unit: '일', stats: (p) => [['강아지 언급일', (p.kwDays.dog ? p.kwDays.dog.size : 0) + '일'], ['언급 수', p.kw.dog || 0]] });
  add({ id: 'R034', key: 'kw_settle', kind: 'thr', val: (p) => p.kw.settle || 0, ok: (p) => (p.kwSess.settle ? p.kwSess.settle.size : 0) >= 3, thr: 10, unit: '개', stats: (p) => [['정산 메시지', p.kw.settle || 0]] });
  add({ id: 'R035', key: 'kw_account', kind: 'thr', val: (p) => p.kw.account || 0, ok: (p) => (p.kwSess.account ? p.kwSess.account.size : 0) >= 3, thr: 5, unit: '개', stats: (p) => [['계좌 · 송금 안내', p.kw.account || 0]] });
  add({ id: 'R088', key: 'kw_amountSettle', kind: 'thr', val: (p) => p.kw.amountSettle || 0, ok: (p) => (p.kwSess.amountSettle ? p.kwSess.amountSettle.size : 0) >= 3, thr: 5, unit: '개', stats: (p) => [['금액 + 정산', p.kw.amountSettle || 0]] });
  add({ id: 'R089', key: 'settleStart', kind: 'max', val: (p) => p.settleStart, ok: (p) => p.settleStart >= 3, thr: 3, unit: '회', stats: (p) => [['정산 시작', p.settleStart + '회']] });
  // 쌍 (1:1)
  add({ id: 'R092', scope: 'pair', key: 'balance', kind: 'thr', val: (q) => (q.share0 >= 0.4 && q.share0 <= 0.6 ? 100 - Math.abs(q.share0 - 0.5) * 200 : 0), ok: (q) => q.messages >= 100, thr: 80, unit: '', stats: (q) => [['지분', Math.round(q.share0 * 100) + ' : ' + (100 - Math.round(q.share0 * 100))], ['메시지', q.messages]] });
  add({ id: 'R093', scope: 'pair', key: 'overlap', kind: 'thr', val: (q) => q.overlap * 100, ok: (q) => q.both >= 20, thr: 70, unit: '%', stats: (q) => [['공동 활동일', q.both + '일'], ['중첩률', Math.round(q.overlap * 100) + '%']] });
  add({ id: 'R037', scope: 'pair', key: 'longterm', kind: 'thr', val: (q) => q.span, ok: (q) => q.months >= 6 && q.maxGap <= 60, thr: 180, unit: '일', stats: (q) => [['관측 기간', q.span + '일'], ['공동 활동 월', q.months + '개월']] });
  add({ id: 'R063', scope: 'pair', key: 'restart', kind: 'thr', val: (q) => q.restarts, ok: () => true, thr: 2, unit: '회', stats: (q) => [['30일 공백 후 재개', q.restarts + '회']] });
  // 방
  add({ id: 'R094', scope: 'room', key: 'first', kind: 'thr', val: (r) => 1, ok: () => true, thr: 1, unit: '', fixed: 0.35, stats: (r) => [['첫 말풍선', dateLabel(Math.floor(r.first.t / 1440))]] });
  add({ id: 'R095', scope: 'room', key: 'total', kind: 'thr', val: (r) => r.total, ok: () => true, thr: 10000, unit: '개', stats: (r) => [['누적 메시지', r.total]] });
  add({ id: 'R064', scope: 'room', key: 'streak', kind: 'thr', val: (r) => r.streak, ok: () => true, thr: 7, unit: '일', stats: (r) => [['최장 연속 대화일', r.streak + '일']] });
  // Final formerly DATA-dependent rules.
  const comparisonStats=x=>x?[['비교 기간',x.from.join('·')+'월 → '+x.to.join('·')+'월'],['초기 월평균',r1(x.before)],['후기 월평균',r1(x.after)],['증감률',x.growth==null?'비교 불가':r1(x.growth)+'%']]:[['비교 기간','관측 월 부족']];
  add({id:'R065',scope:'room',key:'growth',kind:'thr',val:r=>r.comparisons.growth?.growth??null,ok:r=>r.comparisons.growth?.growth!=null,thr:20,unit:'%',est:'관측 범위에 포함된 연속 6개월 중 최대 성장',stats:r=>comparisonStats(r.comparisons.growth)});
  add({id:'R096',scope:'room',key:'total40k',kind:'thr',val:r=>r.total,ok:()=>true,thr:40001,unit:'개',stats:r=>[['관측 메시지',r.total]]});
  add({id:'R097',scope:'room',key:'yearGrowth',kind:'thr',val:r=>r.comparisons.year?.growth??null,ok:r=>r.comparisons.year?.growth!=null,thr:20,unit:'%',est:'최초 및 최종 완전 관측 3개월 비교',stats:r=>comparisonStats(r.comparisons.year)});
  add({id:'R101',key:'spam',kind:'thr',val:p=>p.spamGroups,ok:()=>true,thr:5,unit:'회',est:'분 단위·정규화 동일 본문 기준',stats:p=>[['반복 전송 묶음',p.spamGroups+'회']]});
  add({id:'R112',scope:'room',key:'decline',kind:'thr',val:r=>r.comparisons.drop?.growth==null?null:-r.comparisons.drop.growth,ok:r=>r.comparisons.drop?.growth!=null&&r.comparisons.drop.before>=100,thr:50,unit:'%',est:'최종 완전 관측 6개월 비교',stats:r=>comparisonStats(r.comparisons.drop)});
  add({id:'R023',key:'silenceBreak',kind:'thr',val:p=>p.silenceBreak,ok:()=>true,thr:7,unit:'일',stats:p=>[['종료한 최장 공백',r1(p.silenceBreak)+'일']]});
  return I;
  })();
  const RECORD_ELIGIBLE = { messages: 100, days: 3 };
  function records(chat, c = compute(chat), SPEC) {
    if (!SPEC) return [];
    const M = c.M, N = chat.people.length, isDuo = N === 2, out = [];
    M.forEach(p => { p.joined = 0; });
    for (const s of c.sessions) for (const m of s.members) M[m].joined++;
    const ctx = { total: c.room.total, kkTotal: M.reduce((a, p) => a + p.kk, 0), sessions: c.sessions.length, roomDays: c.room.days, wkDays: c.room.wkDays };
    const eligible = M.map(p => p.msgs >= RECORD_ELIGIBLE.messages && p.days.size >= RECORD_ELIGIBLE.days);
    const show = (v, unit) => (typeof v === 'number' ? fmt(r1(v)) : v) + (unit || '');
    const push = (it, who, v, stats, margin) => {
      const s = SPEC[it.id]; if (!s) return;
      out.push({ id: it.id, key: it.key, name: s.name, type: s.type, who, value: show(v, it.unit), stats: stats.map(([k, x]) => [k, String(typeof x === 'number' ? fmt(x) : x)]), fun: RECORD_FUN[it.id] ?? 2, margin });
    };
    for (const it of RULES) {
      try {
        if (it.mode === 'duo' && !isDuo) continue;
        if (it.mode === 'group' && isDuo) continue;
        if (it.scope === 'pair') { if (!isDuo || !c.pair) continue; const v = it.val(c.pair, ctx); if (it.ok(c.pair, ctx) && v >= it.thr) push(it, chat.people.join(' · '), v, it.stats(c.pair, ctx), Math.min(1, Math.log(Math.max(v, 1e-9) / it.thr) / Math.log(10))); continue; }
        if (it.scope === 'room') { const v = it.val(c.room, ctx); if (v != null && it.ok(c.room, ctx) && v >= it.thr) push(it, chat.room.name || '이 방', v, it.stats(c.room, ctx), it.fixed ?? Math.min(1, Math.log(Math.max(v, 1e-9) / it.thr) / Math.log(10))); continue; }
        const vals = M.map((p, i) => eligible[i] ? it.val(p, ctx) : null), oks = M.map((p, i) => eligible[i] && vals[i] != null && it.ok(p, ctx));
        if (it.kind === 'thr') {
          M.forEach((p, i) => { if (!oks[i]) return; const v = vals[i], pass = it.dir === 'low' ? v <= it.thr : v >= it.thr;
            if (pass) push(it, chat.people[i], v, it.stats(p, ctx), it.dir === 'low' ? Math.max(0, (it.thr - v) / it.thr) : Math.min(1, Math.log(Math.max(v, 1e-9) / it.thr) / Math.log(10))); });
        } else {
          const cand = M.map((p, i) => i).filter(i => oks[i]); if (!cand.length || eligible.filter(Boolean).length < 2) continue;
          const better = (a, b) => it.kind === 'max' ? a > b : a < b;
          let best = null; cand.forEach(i => { if (best == null || better(vals[i], best)) best = vals[i]; });
          const winners = cand.filter(i => vals[i] === best); if (winners.length !== 1) continue;
          const others = cand.filter(i => i !== winners[0]).map(i => vals[i]), second = others.length ? others.reduce((a, b) => better(a, b) ? a : b) : null;
          const margin = second == null ? .5 : it.kind === 'max' ? Math.max(0, (best - second) / best) : Math.max(0, (second - best) / second);
          push(it, chat.people[winners[0]], best, it.stats(M[winners[0]], ctx), margin);
        }
      } catch (e) { /* 표본이 부족한 항목은 건너뜀 */ }
    }
    // 같은 기록(key)은 하나만: 재미 점수가 높은 이름으로
    const byKey = new Map();
    for (const r of out) { const k = r.key + '|' + r.who, prev = byKey.get(k); if (!prev || r.fun > prev.fun) byKey.set(k, r); }
    return [...byKey.values()].sort((a, b) => b.fun - a.fun || b.margin - a.margin || a.id.localeCompare(b.id))
      .map(({ key, fun, margin, ...r }) => r);
  }
  // ---------- 1:1 대결 ----------
  const ROLES = { chars: ['수다 담당', '경청 담당'], start: ['먼저 연락 담당', '기다려 주는 담당'], reply: ['칼답 담당', '숙성 답장 담당'], kk: ['웃음 담당', '웃기는 담당'], dawn: ['새벽 담당', '아침 담당'], long: ['장문 담당', '요약 담당'], maxLen: ['편지 담당', '짧고 굵게 담당'], silence: ['침묵 깨기 담당', '돌아올 자리 담당'] };
  const COMBOS = { '먼저 연락 담당|칼답 담당': '핑퐁 콤비', '수다 담당|경청 담당': '라디오와 청취자', '새벽 담당|아침 담당': '시차 있는 사이', '장문 담당|요약 담당': '편지와 답장', '침묵 깨기 담당|돌아올 자리 담당': '언제 와도 그 자리', '웃음 담당|웃기는 담당': '개그맨과 관객', '편지 담당|짧고 굵게 담당': '소설가와 편집자', '칼답 담당|수다 담당': '쉴 틈 없는 수다방', '먼저 연락 담당|웃음 담당': '부르면 웃는 사이', '새벽 담당|칼답 담당': '야간 당직 콤비', '웃음 담당|장문 담당': '웃음과 진지함', '웃음 담당|먼저 연락 담당': '부르면 웃는 사이', '칼답 담당|새벽 담당': '야간 당직 콤비', '웃음 담당|침묵 깨기 담당': '다시 불러 주는 사이', '수다 담당|먼저 연락 담당': '말 많은 쪽, 먼저 거는 쪽' };
  function verdict(M, c, chat) {
    const chars = M.map((p) => 0); chat.msgs.forEach((m) => { if (m.type === 'text') chars[m.a] += m.text.replace(/\s/g, '').length; });
    const longR = M.map((p) => 0), shortR = M.map((p) => 0); chat.msgs.forEach((m) => { if (m.type !== 'text') return; const l = m.text.replace(/\s/g, '').length; if (l >= 60) longR[m.a]++; if (l <= 5) shortR[m.a]++; });
    const breaks = [0, 0]; for (let i = 1; i < chat.msgs.length; i++) if (chat.msgs[i].t - chat.msgs[i - 1].t >= 3 * 1440) breaks[chat.msgs[i].a]++;
    const avg = M.map(p => p.replies.length ? p.replies.reduce((sum,v)=>sum+v,0)/p.replies.length : null);
    const R = [
      { k: 'chars', name: '글자 수', a: chars[0], b: chars[1], hi: true, show: (v) => Math.round(v / 200) + '장', anim: '숫자 경쟁 · 원고지' },
      { k: 'start', name: '선톡', a: M[0].sess, b: M[1].sess, hi: true, show: (v) => v + '회', anim: '숫자 경쟁' },
      { k: 'reply', name: '답장 속도', a: avg[0], b: avg[1], hi: false, show: (v) => r1(v) + '분', anim: '스톱워치', skip: M[0].replies.length < 20 || M[1].replies.length < 20 },
      { k: 'kk', name: 'ㅋ 개수', a: M[0].kk, b: M[1].kk, hi: true, show: (v) => r1(v * 0.0045) + 'm', anim: '숫자 경쟁 · 이어 붙인 길이' },
      { k: 'dawn', name: '새벽', a: M[0].dawn, b: M[1].dawn, hi: true, show: (v) => v + '개', anim: '숫자 경쟁 · 밤 배경' },
      { k: 'long', name: '단답 vs 장문', a: ratio(longR[0], M[0].text) * 100, b: ratio(longR[1], M[1].text) * 100, shortA: M[0].text ? ratio(shortR[0], M[0].text) * 100 : null, shortB: M[1].text ? ratio(shortR[1], M[1].text) * 100 : null, hi: true, show: (v) => r1(v) + '%', anim: '줄다리기' },
      { k: 'maxLen', name: '가장 긴 말풍선', a: M[0].maxLen, b: M[1].maxLen, hi: true, show: (v) => v + '자', anim: '말풍선 늘어나기' },
      { k: 'silence', name: '침묵 깬 사람', a: breaks[0], b: breaks[1], hi: true, show: (v) => v + '회', anim: '타임라인', skip: breaks[0] + breaks[1] === 0 }
    ];
    let sa = 0, sb = 0; const best = [{ gap: -1 }, { gap: -1 }], worst = [{ gap: -1 }, { gap: -1 }];
    R.forEach((r) => {
      if (r.skip || r.a == null || r.b == null) { r.res = 'skip'; return; }
      const big = Math.max(r.a, r.b), small = Math.min(r.a, r.b); const rel = big ? (big - small) / big : 0;
      if (rel <= 0.02) { r.res = 'tie'; return; }
      const aWins = r.hi ? r.a > r.b : r.a < r.b; r.res = aWins ? 'A' : 'B'; r.rel = rel; if (aWins) sa++; else sb++;
      const w = aWins ? 0 : 1, l = 1 - w; if (rel > best[w].gap) best[w] = { gap: rel, k: r.k }; if (rel > worst[l].gap) worst[l] = { gap: rel, k: r.k };
    });
    const role = (who) => (best[who].k ? ROLES[best[who].k][0] : worst[who].k ? ROLES[worst[who].k][1] : '균형 담당');
    const ra = role(0), rb = role(1);
    const combo = COMBOS[ra + '|' + rb] || COMBOS[rb + '|' + ra] || ra + ' × ' + rb;
    return { rounds: R, sa, sb, ra, rb, combo, winner: sa === sb ? null : sa > sb ? 0 : 1 };
  }

  const api = { ROOMS, gen, compute, roomTraits, ROOM_CAL, personTitles, statsCards, statCandidates, records, spacingCounts, weekdayPattern, monthComparisons, spamCounts, runRecap, snapshot, issuePerson, issueRoom, issueMoments, issueAwards, isEvent, STATS, funnyQuote, insertStat, maskLine, fmt, dateLabel, ELIGIBILITY, SNAPSHOT_VERSION };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);

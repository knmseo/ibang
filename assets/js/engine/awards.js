/* 이방뭐야 시상식 + 칭호 (기기 안에서 원본 대화로 계산).
   compute(chat) → { awards, text }
     awards: 숫자와 사람 번호만 (스냅숏에 저장됨)
     text:   인용 · 칭호 글자 (quotes['_awards']로 이 기기 세션에만)
   issue(result, text, look) → { awards:[티켓], titles:{사람번호:티켓} }
   시상: 올해의 듀오(3명 이상) · 이방의 방장 · 생사확인필요(3명 이상, 지금 방에 있는 사람만) */
(function (root) {
  'use strict';
  const { fnv, median } = (typeof module !== 'undefined' && module.exports ? require('../core/util.js') : root.IBUtil);
  const DAY = 1440;
  const Ph = typeof module !== 'undefined' && module.exports ? require('./phrases.js') : root.Phrases; /* 일본어 방 (Hans 12-24) */
  const QP = typeof module !== 'undefined' && module.exports ? require('./quote-pick.js') : root.QuotePick; /* 인용 고르기 모델, 없으면 규칙대로 */
  const mask = t => String(t || '').replace(/https?:\/\/\S+|www\.\S+/gi, '(링크)').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(이메일)').replace(/01[016789][- ]?\d{3,4}[- ]?\d{4}|0[789]0[- ]?\d{4}[- ]?\d{4}/g, '(전화번호)').replace(/\d[\d -]{8,}\d/g, '(번호)').replace(/([ㅋㅎㅠㅜ])\1{3,}/g, '$1$1$1').replace(/\s+/g, ' ').trim();
  const cut = (t, n = 22) => { const a = Array.from(mask(t)); return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join(''); };
  const isText = m => m.type === 'text' && typeof m.text === 'string' && m.text.trim() && !/^(?:사진|이모티콘|동영상|파일|삭제된 메시지입니다\.?|메시지가 삭제되었습니다\.?)$/.test(m.text.trim());
  const pick = (list, h) => list[h % list.length];
  const pct = (a, b) => Math.round(100 * a / Math.max(1, b));
  const clock = tod => { const m = Math.round(((tod % DAY) + DAY) % DAY), h = Math.floor(m / 60), mi = m % 60; return (h < 6 ? '새벽 ' : h < 12 ? '오전 ' : h < 18 ? '오후 ' : '밤 ') + (h % 12 || 12) + ':' + String(mi).padStart(2, '0'); };
  const hourWord = tod => { const h = Math.floor((((tod % DAY) + DAY) % DAY) / 60); return (h < 6 ? '새벽 ' : h < 12 ? '아침 ' : '밤 ') + (h % 12 || 12) + '시'; };

  /* 이름 부르기: 세 글자 한국 이름은 성을 뺀 두 글자도 (민준아 · 민준이) */
  function nicks(name) {
    const n = String(name || '').trim(), out = new Set();
    if (Array.from(n).length >= 2) out.add(n);
    if (/^[가-힣]{3}$/.test(n)) out.add(n.slice(1));
    return [...out];
  }
  /* 받침에 따라 '로/으로' (자음 이름도 받침으로 끝남, ㄹ만 '로') */
  const ro = w => { const ch = Array.from(w).pop() || '', c = ch.charCodeAt(0);
    if (c >= 0xAC00 && c <= 0xD7A3) { const j = (c - 0xAC00) % 28; return w + '’' + (j === 0 || j === 8 ? '로' : '으로'); }
    if (/[ㄱ-ㅎ]/.test(ch)) return w + '’' + (ch === 'ㄹ' ? '로' : '으로');
    return w + '’로'; };
  const calls = (text, ns) => ns.some(k => text.includes(k));

  /* 말버릇 후보: 강조어는 따로 (ㅈㄴ 늦게 자는) */
  const INTENS = ['ㅈㄴ', '존나', '졸라', '존니', '겁나', '진짜', 'ㄹㅇ', '레알', '완전', '너무', '오지게', '개같이', '극도로'];
  const BORING = new Set(['나', '너', '난', '넌', '내가', '니가', '네가', '나는', '너는', '그', '이', '저', '그거', '이거', '저거', '그냥', '좀', '더', '다', '안', '못', '또', '왜', '뭐', '어', '아', '오', '음', '그래서', '그리고', '그럼', '이제', '지금', '오늘', '내일', '나도', '너도', '우리', '저도', '제가', '근데', '아니', '있어', '없어', '해', '하고', '거', '게', '것', '수', '때', '할', '한', '는', '도', '그래', '하는', '같은', '같아', '이런', '그런', '진짜로', '맞아', '사진', '이모티콘', '동영상']);
  const tokens = t => Ph.lang() === 'ja' ? Ph.words(mask(t).toLowerCase()) : (mask(t).match(/[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z?!]+/g) || []).map(w => w.replace(/[?!]+$/, '')).filter(w => w && !/^[ㅋㅎㅠㅜ]+$/.test(w) && !/^\(.*\)$/.test(w));

  const TOPIC = {
    food: { w: ['배고', '야식', '치킨', '배달', '떡볶이', '마라', '라면', '피자', '맛집', '먹을래', '먹자', 'お腹すいた', '夜食', '唐揚げ', '出前', 'ラーメン', 'ピザ', 'ご飯行こ'], n: ['야식', '먹방', '배달'] },
    game: { w: ['게임', '롤', '랭겜', '피시방', 'PC방', '배그', '발로', '듀오', '옵치', 'ゲーム', 'スプラ', 'ランクマ', 'ガチャ', 'ポケモン'], n: ['게임', '랭겜'] },
    alcohol: { w: ['소주', '맥주', '한잔', '술', '해장', '취했', '飲み会', 'ビール', '酒', '乾杯', '二日酔い'], n: ['술', '해장'] },
    gym: { w: ['헬스', '운동', '하체', '러닝', '오운완', '단백질', '筋トレ', 'ジム', 'ランニング', 'プロテイン'], n: ['헬스', '오운완'] },
    study: { w: ['시험', '과제', '공부', '도서관', '레포트', '중간고사', '기말', 'テスト', '試験', '課題', '勉強', '図書館', 'レポート'], n: ['벼락치기', '과제'] },
    love: { w: ['연애', '소개팅', '썸', '남친', '여친', '애인', '恋愛', '彼氏', '彼女', '合コン', '好きな人'], n: ['연애', '썸'] },
    travel: { w: ['여행', '비행기', '숙소', '항공권', '공항', '旅行', '飛行機', 'ホテル', '空港', '新幹線'], n: ['여행', '항공권'] },
    stock: { w: ['주식', '코인', '매수', '떡상', '떡락', '존버', '株', '仮想通貨', '投資', '爆上げ'], n: ['코인', '존버'] },
    sports: { w: ['축구', '야구', '직관', '농구', '경기', 'サッカー', '野球', '観戦', 'バスケ', '試合'], n: ['직관', '스포츠'] },
    work: { w: ['알바', '출근', '퇴근', '회사', '월급', '야근', 'バイト', '出勤', '退勤', '会社', '給料', '残業'], n: ['출근', '알바'] },
    idol: { w: ['덕질', '포카', '앨범', '팬싸', '최애', '콘서트', '推し', 'オタ活', 'ライブ', 'グッズ'], n: ['덕질', '최애'] },
    coffee: { w: ['커피', '카페', '아아', '스벅', '라떼', 'コーヒー', 'カフェ', 'スタバ', 'ラテ'], n: ['카페인', '아아'] },
    movie: { w: ['영화', '드라마', '넷플', '정주행', '映画', 'ドラマ', 'ネトフリ', 'アニメ'], n: ['정주행', '넷플'] },
    sleep: { w: ['졸려', '자야', '잘게', '잠와', '피곤', 'ねむい', '眠い', '寝る', 'ねる', '疲れた'], n: ['졸음', '수면 부족'] }
  };

  /* 습관: v=동사꼴(늦게 자는), iv=강조어가 붙는 꼴, n=명사꼴(올빼미) */
  const HABIT = {
    late: { c: '늦게 자고', v: x => x.bed >= DAY + 300 ? ['해 뜰 때 자는', '아침에 자는'] : [hourWord(x.bed) + '에 자는', '늦게 자는', '새벽까지 안 자는'], iv: '늦게 자는', n: ['올빼미', '새벽형', '야행성'], stat: x => ['평균 마지막 메시지', clock(x.bed)] },
    early: { c: '일찍 일어나고', v: x => [hourWord(x.wake) + '에 깨는', '일찍 일어나는'], iv: '일찍 일어나는', n: ['아침형', '얼리버드'], stat: x => ['평균 첫 메시지', clock(x.wake)] },
    fast: { c: '칼답하고', v: x => x.reply < 1 ? ['1분 안에 답하는', '칼답하는'] : ['칼답하는', '답장 빠른'], iv: '빨리 답하는', n: ['칼답', 'LTE급'], stat: x => ['답장 평균', x.reply < 1 ? '1분 이내' : Math.round(x.reply) + '분'] },
    slow: { c: '답장 숙성시키고', v: () => ['답장 숙성시키는', '느긋하게 답하는'], iv: '늦게 답하는', n: ['슬로우', '느긋한'], stat: x => ['답장 평균', Math.round(x.reply) + '분'] },
    kk: { c: 'ㅋ로 숨 쉬고', v: () => ['ㅋ로 숨 쉬는', '웃음 헤픈'], iv: '잘 웃는', n: ['리액션', '웃음'], stat: x => ['ㅋ 들어간 메시지', x.kk + '%'] },
    long: { c: '장문 쓰고', v: () => ['장문 쓰는', '논문 분량으로 쓰는'], iv: '길게 쓰는', n: ['장문', '서술형'], stat: x => ['긴 메시지 비율', x.long + '%'] },
    short: { c: '단답하고', v: () => ['단답하는', '두 글자로 끝내는'], iv: '짧게 말하는', n: ['단답', '요약형'], stat: x => ['두 글자 이하 메시지', x.short + '%'] },
    photo: { c: '사진 투척하고', v: () => ['사진 투척하는', '갤러리 털어 올리는'], iv: '사진 많이 올리는', n: ['찍사', '사진'], stat: x => ['사진 비율', x.photo + '%'] },
    ask: { c: '물음표 달고', v: () => ['질문 많은', '물음표 달고 사는'], iv: '자주 묻는', n: ['호기심', '질문'], stat: x => ['물음표 메시지', x.ask + '%'] },
    burst: { c: '말풍선 몰아 쏘고', v: () => ['혼자 연속으로 보내는', '말풍선 몰아 쏘는'], iv: '몰아서 보내는', n: ['도배', '연사'], stat: x => ['5개 이상 연속', x.burstN + '번'] },
    emo: { c: '이모티콘 쓰고', v: () => ['이모티콘으로 말하는', '말 대신 이모티콘 쓰는'], iv: '이모티콘 많이 쓰는', n: ['이모티콘'], stat: x => ['이모티콘 비율', x.emo + '%'] }
  };
  const ROLE = {
    top: { n: ['대주주', '지분왕', '확성기', '상주 인원', '지박령'], stat: x => ['메시지', x.msgs.toLocaleString('ko-KR') + '개' + (x.isTop ? ' (방 1위)' : '')] },
    start: { n: ['시동꾼', '선톡 담당', '화제 제조기', '대화 점화범'], stat: x => ['대화 시동', x.starts + '번'] },
    revive: { n: ['심폐소생 전문의', '부활 담당', '방 살리는 사람'], stat: x => ['조용한 방 깨운 날', x.revive + '일'] },
    close: { n: ['막차 담당', '마무리 투수', '퇴근 도장', '마지막 인사 담당'], stat: x => ['대화 마지막 말', x.close + '번'] },
    long: { n: ['작가', '연재 담당', '칼럼니스트'], stat: x => ['긴 메시지', x.longN + '개'] },
    react: { n: ['리액션 담당', '웃음 버튼', '방청객 1열'], stat: x => ['ㅋ 메시지', x.kkN + '개'] },
    photo: { n: ['전속 사진사', '갤러리 관리자'], stat: x => ['사진', x.photoN + '장'] },
    ask: { n: ['질문 요정', '기자', '궁금증 담당'], stat: x => ['질문', x.askN + '개'] },
    settle: { n: ['총무', 'N빵 계산기', '회계 담당'], stat: x => ['정산 얘기', x.settle + '번'] },
    lurk: { n: ['눈팅족', '유령 회원', '방청객', '잠복 요원'], stat: x => ['메시지', x.msgs + '개'] }
  };

  function compute(chat) {
    Ph.setLang(Ph.chatLang(chat));
    const N = chat.people.length, msgs = chat.msgs || [], seed = fnv(chat.people.join('|') + '|' + msgs.length);
    const P = chat.people.map((name, i) => ({ i, name, ns: nicks(name), msgs: 0, text: 0, kkN: 0, longN: 0, shortN: 0, photoN: 0, askN: 0, emoN: 0, settle: 0, starts: 0, startsOk: 0, revive: 0, close: 0, burstN: 0, turns: 0, fed: 0, called: 0, last: -Infinity, lastText: '', days: new Set(), dayLast: {}, dayFirst: {}, dayCount: {}, int: {}, words: new Map(), opener: new Map(), replyLat: [], topic: {} }));
    if (!msgs.length) return null;
    const gone = new Set(chat.gone || []);
    const endT = msgs[msgs.length - 1].t;
    /* 1. 메시지 하나씩 */
    const roomWords = new Map();
    for (let k = 0; k < msgs.length; k++) {
      const m = msgs[k], p = P[m.a]; if (!p) continue;
      const d = Math.floor(m.t / DAY), tod = m.t - d * DAY, prev = msgs[k - 1], next = msgs[k + 1];
      p.msgs++; p.days.add(d); p.last = m.t;
      /* 새벽 6시 전 메시지는 전날 밤으로 셈 */
      const nd = tod < 360 ? d - 1 : d, late = tod < 360 ? tod + DAY : tod;
      p.dayCount[nd] = (p.dayCount[nd] || 0) + 1;
      if (!(nd in p.dayLast) || late > p.dayLast[nd]) p.dayLast[nd] = late;
      if (tod >= 300 && (!(d in p.dayFirst) || tod < p.dayFirst[d])) p.dayFirst[d] = tod;
      if (m.type === 'photo') p.photoN += m.photoCount || 1;
      if (m.type === 'emoticon' || /\p{Extended_Pictographic}/u.test(m.text || '')) p.emoN++;
      const gapBefore = prev ? m.t - prev.t : Infinity, gapAfter = next ? next.t - m.t : Infinity;
      if (gapBefore >= 180) {
        p.starts++;
        for (let j = k + 1; j < msgs.length && msgs[j].t - m.t <= 30; j++) if (msgs[j].a !== m.a) { p.startsOk++; break; }
        if (isText(m)) { const o = cut(m.text, 14).replace(/[.!~]+$/, ''); if (o && Array.from(o).length <= 12) p.opener.set(o, (p.opener.get(o) || 0) + 1); }
      }
      if (gapBefore >= DAY) p.revive++;
      if (gapAfter >= 360) p.close++;
      if (!isText(m)) continue;
      const t = m.text; p.text++; p.lastText = t;
      if (Ph.hasLaugh(t)) p.kkN++;
      if (Array.from(t).length >= 80) p.longN++;
      if (Array.from(t.trim()).length <= 2) p.shortN++;
      if (/\?/.test(t)) p.askN++;
      if (/정산|n빵|N빵|인당|계좌|송금|입금/.test(t)) p.settle++;
      for (const [k2, v] of Object.entries(TOPIC)) if (v.w.some(w => t.includes(w))) p.topic[k2] = (p.topic[k2] || 0) + 1;
      for (const q of P) if (q !== p && calls(t, q.ns)) q.called++;
      for (const w of INTENS) if (t.includes(w)) p.int[w] = (p.int[w] || 0) + 1;
      const seen = new Set();
      for (const w of tokens(t)) { if (seen.has(w)) continue; seen.add(w); p.words.set(w, (p.words.get(w) || 0) + 1); roomWords.set(w, (roomWords.get(w) || 0) + 1); }
    }
    /* 2. 차례(같은 사람이 10분 안에 이어 보낸 메시지 묶음)와 답장 */
    const turns = [];
    for (let k = 0; k < msgs.length; k++) {
      const m = msgs[k], cur = turns[turns.length - 1];
      if (cur && cur.a === m.a && m.t - cur.end <= 10) { cur.end = m.t; cur.n++; if (!cur.text && isText(m)) cur.text = m.text; }
      else turns.push({ a: m.a, start: m.t, end: m.t, n: 1, text: isText(m) ? m.text : '' });
    }
    const R = Array.from({ length: N }, () => Array(N).fill(0));
    for (let k = 0; k < turns.length; k++) {
      const u = turns[k], p = P[u.a]; if (!p) continue; p.turns++; if (u.n >= 5) p.burstN++;
      const v = turns[k + 1];
      if (v && v.a !== u.a && v.start - u.end <= 5) { R[u.a][v.a]++; p.fed++; }
      if (v && v.a !== u.a && v.start - u.end <= 60) P[v.a].replyLat.push(v.start - u.end);
    }
    const active = P.filter(p => p.msgs >= 20), T = P.reduce((a, p) => a + p.turns, 0) || 1;
    const awards = {}, text = { titles: {} };

    /* 3-1. 올해의 듀오: 서로 주고받은 답장이 예상보다 많은 두 사람 */
    if (N >= 3) {
      let best = null;
      for (let x = 0; x < N; x++) for (let y = x + 1; y < N; y++) {
        const a = R[x][y], b = R[y][x]; if (a < 8 || b < 8) continue;
        const ex = P[x].fed * P[y].turns / Math.max(1, T - P[x].turns) + P[y].fed * P[x].turns / Math.max(1, T - P[y].turns), lift = (a + b) / Math.max(1, ex), score = lift * Math.log(1 + a + b);
        if (!best || score > best.score) best = { a: x, b: y, n: a + b, lift: Math.round(lift * 10) / 10, score };
      }
      if (best) {
        /* 둘만 떠든 날: 그날 말한 사람이 딱 두 사람(메시지 10개 이상) */
        const byDay = new Map();
        for (const m of msgs) { const d = Math.floor(m.t / DAY); let o = byDay.get(d); if (!o) byDay.set(d, o = { who: new Set(), n: 0 }); o.who.add(m.a); o.n++; }
        best.days = [...byDay.values()].filter(o => o.n >= 10 && o.who.size === 2 && o.who.has(best.a) && o.who.has(best.b)).length;
        /* 가장 긴 핑퐁(3분 안에 번갈아) */
        let run = [], top = [];
        for (let k = 0; k < turns.length; k++) {
          const u = turns[k], prev = run[run.length - 1];
          const ok = (u.a === best.a || u.a === best.b) && u.text && (!prev || (u.a !== prev.a && u.start - prev.end <= 3));
          if (ok) run.push(u); else { if (run.length > top.length) top = run; run = (u.a === best.a || u.a === best.b) && u.text ? [u] : []; }
        }
        if (run.length > top.length) top = run;
        /* 숨은 1:1 지도: 말 많은 사람 최대 12명. nodes = [사람 번호, 메시지 수], edges = [x, y, x→y 답장, y→x 답장, 예상 대비 배수] (숫자만) */
        const top12 = P.map((p, i) => [i, p.msgs]).filter(x => x[1] >= 20).sort((u, v) => v[1] - u[1]).slice(0, 12);
        for (const i of [best.a, best.b]) if (!top12.some(x => x[0] === i)) top12.push([i, P[i].msgs]);
        const edges = [];
        for (let u = 0; u < top12.length; u++) for (let v = u + 1; v < top12.length; v++) {
          const x = top12[u][0], y = top12[v][0], n = R[x][y] + R[y][x]; if (n < 3) continue;
          const ex = P[x].fed * P[y].turns / Math.max(1, T - P[x].turns) + P[y].fed * P[x].turns / Math.max(1, T - P[y].turns);
          edges.push([x, y, R[x][y], R[y][x], Math.round(n / Math.max(1, ex) * 10) / 10]);
        }
        best.net = { nodes: top12, edges };
        delete best.score; awards.duo = best;
        if (top.length >= 3) text.duo = { lines: top.slice(0, 4).map(u => ({ who: u.a, text: cut(u.text, 20) })), rally: top.length };
      }
    }
    /* 3-2. 이방의 방장: 대화를 먼저 걸고 답을 받아 내는 사람 + 이름이 불리는 사람 */
    if (N >= 2) {
      const sc = P.map(p => p.startsOk + .5 * p.called + .3 * p.revive);
      const i = sc.indexOf(Math.max(...sc)), p = P[i];
      if (p && p.startsOk >= 5) {
        awards.host = { i, starts: p.starts, ok: p.startsOk, called: p.called, revive: p.revive };
        /* 대화 여는 말: 3번 이상 쓴 말 중 인용 모델(quote-pick.js)이 고름. 자주 쓴 말일수록 가중치 큼 */
        const ops = [...p.opener.entries()].filter(([w, c]) => c >= 3 && !BORING.has(w)).sort((a, b) => b[1] - a[1]).slice(0, 8);
        const op = QP && ops.length ? QP.pick(ops.filter(([, c]) => c >= ops[0][1] * .3), { text: x => x[0], weight: x => Math.log(1 + x[1]), names: chat.people }) || ops[0] : ops[0];
        if (op) text.host = { q: op[0], k: op[1] };
      }
    }
    /* 3-3. 생사확인필요: 지금 방에 있는 사람 중 가장 오래 소식 없는 사람 */
    if (N >= 3) {
      const cand = P.filter(p => p.msgs > 0 && !gone.has(p.i)).map(p => {
        const after = msgs.filter(m => m.t > p.last && m.a !== p.i);
        const called = after.filter(m => isText(m) && calls(m.text, p.ns)).length;
        return { p, silence: endT - p.last, after: after.length, called };
      });
      /* 더 많은 방에서 나오게 (Hans 12-23): 7일 넘게 · 그사이 메시지 20개 이상이면 '소식 없음', 아니면 나온 날이 방 사람 보통의 40% 이하인 '희귀' */
      const quiet = cand.filter(x => x.silence >= 7 * DAY && x.after >= 20).sort((a, b) => b.silence - a.silence)[0];
      const roomDays = new Set(msgs.map(m => Math.floor(m.t / DAY))).size, md = median(cand.map(x => x.p.days.size)) || 0;
      const rare = !quiet && cand.filter(x => x.p.days.size <= Math.max(5, md * .4)).sort((a, b) => a.p.days.size - b.p.days.size || a.p.msgs - b.p.msgs)[0];
      const g = quiet || rare;
      if (g) {
        awards.ghost = { i: g.p.i, mode: quiet ? 'quiet' : 'rare', days: Math.round(g.silence / DAY), after: g.after, called: g.called, present: g.p.days.size, roomDays, msgs: g.p.msgs };
        if (g.p.lastText) text.ghost = { q: cut(g.p.lastText, 20) };
      }
    }

    /* 4. 칭호: 말버릇(인용) · 습관 · 주제 · 역할 중 3개 이상을 엮음 */
    const val = p => {
      const days = Object.keys(p.dayLast).filter(d => p.dayCount[d] >= 3), firsts = Object.values(p.dayFirst);
      return { bed: days.length >= 5 ? median(days.map(d => p.dayLast[d])) : null, wake: firsts.length >= 5 ? median(firsts) : null, reply: p.replyLat.length >= 10 ? p.replyLat.reduce((a, b) => a + Math.min(b, 30), 0) / p.replyLat.length : null,
        kk: p.text >= 20 ? pct(p.kkN, p.text) : null, long: p.text >= 20 ? pct(p.longN, p.text) : null, short: p.text >= 20 ? pct(p.shortN, p.text) : null, photo: p.msgs >= 20 ? pct(p.photoN, p.msgs) : null,
        ask: p.text >= 20 ? pct(p.askN, p.text) : null, burst: p.turns >= 20 ? p.burstN / p.turns * 100 : null, emo: p.msgs >= 20 ? pct(p.emoN, p.msgs) : null };
    };
    const V = P.map(val), med = k => median(active.map(p => V[p.i][k]).filter(v => v != null));
    const MED = {}; for (const k of ['bed', 'wake', 'reply', 'kk', 'long', 'short', 'photo', 'ask', 'burst', 'emo']) MED[k] = med(k);
    function habits(p) {
      const v = V[p.i], out = [], add = (k, z, ok) => { if (ok) out.push({ k, z }); };
      if (v.bed != null && MED.bed != null) add('late', (v.bed - MED.bed) / 45, v.bed >= DAY + 30 && v.bed - MED.bed >= 30);
      if (v.wake != null && MED.wake != null) add('early', (MED.wake - v.wake) / 45, v.wake <= 480 && MED.wake - v.wake >= 30);
      if (v.reply != null && MED.reply != null) { add('fast', Math.log((MED.reply + .5) / (v.reply + .5)) * 2, v.reply <= 1.5 && v.reply * 1.6 <= MED.reply); add('slow', Math.log((v.reply + .5) / (MED.reply + .5)) * 2, v.reply >= 6 && v.reply >= MED.reply * 1.6); }
      for (const k of ['kk', 'long', 'short', 'photo', 'ask', 'emo']) if (v[k] != null && MED[k] != null) add(k, Math.log((v[k] + 1) / (MED[k] + 1)) * 2, v[k] >= 3 && v[k] >= MED[k] * 1.5);
      if (v.burst != null && MED.burst != null) add('burst', Math.log((v.burst + 1) / (MED.burst + 1)) * 2, p.burstN >= 5 && v.burst >= MED.burst * 1.5);
      return out.sort((a, b) => b.z - a.z);
    }
    /* 낱말 꼴: 두 글자 이상 한글, 또는 자음만(ㅇㅇ · ㄹㅇ). 한 글자는 말버릇으로 흔한 것만 */
    const ONE = new Set(['걍', '헐', '엥', '헉', '흠', '넵', '넹', '웅', '응', '엌', '앜', '오키', '굿']);
    /* 사람 이름처럼 보이는 세 글자(성 + 두 글자)는 방 밖 사람일 수 있어 뺌 */
    const NAMEISH = /^[김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용][가-힣]{2}$/;
    const okWord = w => /^[ㄱ-ㅎ]{2,4}$/.test(w) || (/^[가-힣]+$/.test(w) && !NAMEISH.test(w) && (Array.from(w).length >= 2 || ONE.has(w)));
    /* 말버릇: 이 사람이 방 평균보다 훨씬 자주 쓰는 낱말 (이름 · 흔한 말 제외) */
    const allNames = new Set(P.flatMap(q => q.ns));
    function signature(p) {
      if (p.text < 30) return null;
      const others = P.reduce((a, q) => a + (q === p ? 0 : q.text), 0);
      let best = null, intens = null;
      for (const [w, c] of p.words) {
        if (!okWord(w) || /님$/.test(w)) continue;
        if (c < 5 || BORING.has(w) || allNames.has(w) || [...allNames].some(n => w.includes(n)) || Array.from(w).length > 8) continue;
        const rate = c / p.text, orate = ((roomWords.get(w) || 0) - c + .5) / Math.max(1, others), lift = rate / Math.max(orate, 1e-4);
        if (INTENS.includes(w)) continue;
        if (N >= 2 && lift < 2) continue;
        const sc = c * Math.log(lift + 1) * (/^[ㄱ-ㅎ]+$/.test(w) ? 1.2 : 1);
        if (!best || sc > best.sc) best = { w, c, lift, sc };
      }
      for (const [w, c] of Object.entries(p.int)) {
        const oc = P.reduce((a, q) => a + (q === p ? 0 : q.int[w] || 0), 0), lift = (c / p.text) / Math.max((oc + .5) / Math.max(1, others), 1e-4);
        if (c >= 8 && (N < 2 || lift >= 1.3) && (!intens || c * Math.log(lift + 1) > intens.sc)) intens = { w, c, lift, sc: c * Math.log(lift + 1) };
      }
      return { word: best, intens };
    }
    /* 역할: 그 사람이 방에서 가장 앞서는 일 (겹치지 않게) */
    const roleVal = { top: p => p.msgs, start: p => p.starts, revive: p => p.revive, close: p => p.close, long: p => p.longN, react: p => p.kkN, photo: p => p.photoN, ask: p => p.askN, settle: p => p.settle };
    const totalMsgs = P.reduce((a, p) => a + p.msgs, 0) || 1, role = P.map(p => p.msgs && p.msgs < 20 ? 'lurk' : null), cand = [];
    for (const p of P) { if (role[p.i] || !p.msgs) continue; for (const [k, f] of Object.entries(roleVal)) { const tot = P.reduce((a, q) => a + (q.msgs >= 20 ? f(q) : 0), 0); if (tot >= 5 && (k === 'top' || f(p) >= 3)) cand.push({ i: p.i, k, sc: f(p) / tot - 1 / Math.max(1, active.length) }); } if (p.msgs / totalMsgs < .4 / N) cand.push({ i: p.i, k: 'lurk', sc: .4 / N - p.msgs / totalMsgs }); }
    cand.sort((a, b) => b.sc - a.sc); const takenR = new Set();
    for (const x of cand) { if (role[x.i] || takenR.has(x.k) || x.sc <= 0) continue; role[x.i] = x.k; takenR.add(x.k); }
    for (const p of P) if (p.msgs && !role[p.i]) { const x = cand.find(y => y.i === p.i && y.k !== 'lurk'); role[p.i] = x ? x.k : 'top'; }
    /* 주제: 이 사람이 방보다 자주 꺼낸 얘기 */
    function topic(p) {
      let best = null;
      for (const [k, c] of Object.entries(p.topic)) {
        if (c < 6) continue; const room = P.reduce((a, q) => a + (q.topic[k] || 0), 0), share = c / room, fair = p.text / Math.max(1, P.reduce((a, q) => a + q.text, 0));
        const lift = share / Math.max(fair, .01); if (N >= 2 && lift < 1.3) continue;
        if (!best || c * lift > best.sc) best = { k, c, sc: c * lift };
      }
      return best;
    }
    /* 일본어 칭호 (Hans 12-24): 한국어 칭호가 쓴 재료(입버릇 · 습관 · 주제 · 역할)로 일본어 이름을 따로 지음 */
    const HABIT_JA = { late: ['夜ふかしの', '朝方に寝る'], early: ['早起きの', '朝型の'], fast: ['即レスの', '返信の早い'], slow: ['返信を熟成させる', 'のんびり返す'], kk: ['笑いで息をする', '笑いのツボが浅い'],
      long: ['長文を書く', '論文級に書く'], short: ['ひとことで返す', '短文派の'], photo: ['写真を投下する', 'カメラロールを放出する'], ask: ['質問の多い', '？が手放せない'], burst: ['連投する', 'まとめて送る'], emo: ['スタンプで話す', 'スタンプの多い'] };
    const ROLE_JA = { top: ['筆頭株主', 'シェア王', '拡声器', '常駐メンバー', '地縛霊'], start: ['点火役', '先トーク担当', '話題メーカー', '会話の火付け役'], revive: ['心肺蘇生の専門医', '復活担当', 'トークを生き返らせる人'],
      close: ['終電担当', 'クローザー', '退勤ハンコ', '締めのあいさつ担当'], long: ['作家', '連載担当', 'コラムニスト'], react: ['リアクション担当', '笑いボタン', '観客席の最前列'], photo: ['専属カメラマン', 'アルバム管理人'],
      ask: ['質問の妖精', '記者', '疑問担当'], settle: ['会計係', '割り勘計算機', '経理担当'], lurk: ['ROM専', '幽霊部員', '観客', '潜伏工作員'] };
    const TOPIC_JA = { food: ['夜食', '飯テロ', '出前'], game: ['ゲーム', 'ランクマ'], alcohol: ['お酒', '二日酔い'], gym: ['筋トレ', 'トレ後報告'], study: ['一夜漬け', '課題'], love: ['恋愛', '脈あり'], travel: ['旅行', '航空券'],
      stock: ['仮想通貨', 'ガチホ'], sports: ['観戦', 'スポーツ'], work: ['出勤', 'バイト'], idol: ['推し活', '推し'], coffee: ['カフェイン', 'アイスコーヒー'], movie: ['一気見', 'ネトフリ'], sleep: ['眠気', '寝不足'] };
    const used = new Set(), ja = {};
    for (const p of P) {
      if (!p.msgs) continue;
      const h = salt => fnv(seed + '|' + p.name + '|' + salt), x = Object.assign({ msgs: p.msgs, starts: p.starts, revive: p.revive, close: p.close, longN: p.longN, kkN: p.kkN, photoN: p.photoN, askN: p.askN, settle: p.settle, burstN: p.burstN, isTop: p.msgs === Math.max(...P.map(q => q.msgs)) }, V[p.i]);
      const H = habits(p), sig = signature(p), tp = topic(p), rk = role[p.i] || 'top', RN = ROLE[rk].n;
      const W = sig && sig.word, I = sig && sig.intens, h1 = H[0], h2 = H[1];
      const hv = hb => pick(HABIT[hb.k].v(x), h('v' + hb.k)), hn = hb => pick(HABIT[hb.k].n, h('n' + hb.k)), tn = tp ? pick(TOPIC[tp.k].n, h('t')) : null;
      const opts = [];
      const q = w => '‘' + w + '’';
      for (let r = 0; r < RN.length; r++) {
        const R0 = RN[(h('r') + r) % RN.length];
        if (I && W && h1) opts.push({ t: q(W.w) + ' 달고 ' + I.w + ' ' + HABIT[h1.k].iv + ' ' + R0, use: ['W', 'I', 'H', 'R'], w: 4 });
        if (I && W && !h1 && tn) opts.push({ t: q(W.w) + ' 달고 ' + tn + '에 ' + I.w + ' 진심인 ' + R0, use: ['W', 'I', 'T', 'R'], w: 4 });
        if (W && h1 && tn) opts.push({ t: '‘' + ro(W.w) + ' 대화하는 ' + tn + ' ' + R0, use: ['W', 'T', 'R'], w: 2 });
        if (I && h1) { opts.push({ t: I.w + ' ' + HABIT[h1.k].iv + ' ' + (tn ? tn + ' ' : '') + R0, use: ['I', 'H', tn ? 'T' : null, 'R'], w: 3 }); }
        if (W && h1) {
          opts.push({ t: q(W.w) + ' 달고 ' + hv(h1) + ' ' + R0, use: ['W', 'H', 'R'], w: 2 });
          opts.push({ t: hv(h1) + ' ' + R0 + ', 입버릇은 ' + q(W.w), use: ['W', 'H', 'R'], w: 2 });
          if (tn) opts.push({ t: q(W.w) + ' 외치며 ' + hv(h1) + ' ' + tn + ' ' + R0, use: ['W', 'H', 'T', 'R'], w: 3 });
          if (h2) opts.push({ t: q(W.w) + ' 달고 ' + HABIT[h2.k].v(x)[0].replace(/는$/, '는') + ' ' + R0, use: ['W', 'H2', 'R'], w: 2 });
          opts.push({ t: q(W.w) + ' ' + W.c + '번 친 ' + hv(h1) + ' ' + R0, use: ['W', 'H', 'R'], w: 2 });
        }
        if (W && !h1) {
          if (tn) opts.push({ t: '‘' + ro(W.w) + ' 버티는 ' + tn + ' ' + R0, use: ['W', 'T', 'R'], w: 2 });
          opts.push({ t: q(W.w) + ' ' + W.c + '번 외친 ' + R0, use: ['W', 'R'], w: 1 });
        }
        if (I && !h1 && tn) opts.push({ t: tn + ' 얘기엔 ' + I.w + ' 진심인 ' + R0, use: ['I', 'T', 'R'], w: 2 });
        if (h1 && h2) opts.push({ t: HABIT[h1.k].c + ' ' + hv(h2) + ' ' + (tn ? tn + ' ' : '') + R0, use: ['H', 'H2', tn ? 'T' : null, 'R'], w: tn ? 3 : 2 });
        if (I && h1 && h2) opts.push({ t: I.w + ' ' + HABIT[h1.k].c + ' ' + hv(h2) + ' ' + R0, use: ['I', 'H', 'H2', 'R'], w: 3 });
        if (h1 && tn) { opts.push({ t: tn + ' 얘기엔 ' + hv(h1) + ' ' + R0, use: ['H', 'T', 'R'], w: 1 }); opts.push({ t: tn + '에 진심인 ' + hn(h1) + ' ' + R0, use: ['H', 'T', 'R'], w: 1 }); }
        if (h1) opts.push({ t: hv(h1) + ' ' + R0, use: ['H', 'R'], w: 0 });
        if (tn) opts.push({ t: tn + '에 진심인 ' + R0, use: ['T', 'R'], w: 0 });
        opts.push({ t: (rk === 'lurk' ? pick(['조용히 지켜보는', '눈으로만 읽는', '가끔 들르는'], h('l')) : pick(['꾸준한', '자리를 지키는', '늘 그 자리에 있는'], h('l'))) + ' ' + R0, use: ['R'], w: -1 });
      }
      /* 같은 낱말(두 글자)이 두 번 나오거나 너무 긴 이름은 뺌 */
      const twice = t => { const a = t.replace(/‘[^’]*’/g, ' ').match(/[가-힣]{2}/gu) || []; return new Set(a).size < a.length; };
      for (let k = opts.length - 1; k >= 0; k--) if (opts[k].w >= 0 && (twice(opts[k].t) || Array.from(opts[k].t).length > 18)) opts.splice(k, 1); /* 짧게 (Hans 12-24: 이름이 너무 김) */
      /* 변수를 가장 많이 엮은 꼴 중에서 고르고, 방 안에서 겹치지 않게 */
      const topW = Math.max(...opts.map(o => o.w).filter(w => w <= 2)), /* 변수는 많아야 셋(가중치 2)까지 (Hans 12-24) */ pool = opts.filter(o => o.w === topW && !used.has(o.t)), alt = opts.filter(o => !used.has(o.t)).sort((a, b) => b.w - a.w);
      const o = pool.length ? pool[h('o') % pool.length] : alt[0] || opts[0];
      used.add(o.t);
      const stats = [];
      for (const u of o.use) {
        if (u === 'W') stats.push([q(W.w), W.c + '번']);
        else if (u === 'I') stats.push([q(I.w), I.c + '번']);
        else if (u === 'H') stats.push(HABIT[h1.k].stat(x));
        else if (u === 'H2') stats.push(HABIT[h2.k].stat(x));
        else if (u === 'T') stats.push([tn + ' 얘기', tp.c + '번']);
        else if (u === 'R') stats.push(ROLE[rk].stat(x));
      }
      /* 칭호의 근거가 된 본인 말 (상세보기 인용, 기기 안에만): 변수마다 한 줄씩, 최대 4줄 */
      const mine = msgs.filter(m => m.a === p.i && isText(m)), ev = [], took = new Set(), tod = m => ((m.t % DAY) + DAY) % DAY;
      const add = (test, label, salt) => { const hit = mine.filter(m => !took.has(m) && test(m)); if (!hit.length) return; const m = hit[h('q' + salt) % hit.length]; took.add(m); ev.push({ who: p.name, h: label, text: cut(m.text, 40) }); };
      const HT = { kk: m => Ph.hasLaugh(m.text), long: m => Array.from(m.text).length >= 80, short: m => Array.from(m.text.trim()).length <= 2, ask: m => /\?/.test(m.text),
        emo: m => /\p{Extended_Pictographic}/u.test(m.text), late: m => tod(m) < 300, early: m => tod(m) >= 300 && tod(m) < 540 };
      for (const u of o.use) {
        if (u === 'W') add(m => m.text.includes(W.w), q(W.w) + ' ' + W.c + '번', 'w');
        else if (u === 'I') add(m => m.text.includes(I.w), q(I.w) + ' ' + I.c + '번', 'i');
        else if (u === 'T') add(m => TOPIC[tp.k].w.some(w => m.text.includes(w)), tn + ' 얘기 ' + tp.c + '번', 't');
        else if ((u === 'H' || u === 'H2') && HT[(u === 'H' ? h1 : h2).k]) { const hb = u === 'H' ? h1 : h2, st = HABIT[hb.k].stat(x); add(HT[hb.k], st[0] + ' ' + st[1], u); }
      }
      /* 근거 줄이 모자라면 이 사람이 자주 꺼낸 말 · 평소 말로 채움 */
      if (ev.length < 2) { const op = [...p.opener.entries()].sort((a2, b2) => b2[1] - a2[1])[0]; if (op) add(m => m.text.startsWith(op[0]), '대화 여는 말 ' + op[1] + '번', 'o'); }
      if (ev.length < 2) add(m => Array.from(m.text).length >= 6, '평소 말투', 'p');
      let rj = 0, rl = 0; RN.forEach((n, k) => { if (o.t.includes(n) && n.length > rl) { rl = n.length; rj = k; } });
      const RJ = ROLE_JA[rk] || ROLE_JA.top, roleJa = RJ[rj % RJ.length], mods = [];
      if (o.use.includes('W') && W) mods.push('「' + W.w + '」が口ぐせの');
      if (o.use.includes('H') && h1 && HABIT_JA[h1.k] && mods.length < 2) mods.push(pick(HABIT_JA[h1.k], h('v' + h1.k)));
      if (o.use.includes('T') && tp && TOPIC_JA[tp.k] && mods.length < 2) mods.push(pick(TOPIC_JA[tp.k], h('t')) + 'に本気の');
      if (!mods.length) mods.push(rk === 'lurk' ? pick(['静かに見守る', '読むだけの', 'たまに寄る'], h('l')) : pick(['安定の', 'いつもいる', 'いつもその場にいる'], h('l')));
      const titleJa = mods.join('') + roleJa;
      if (tn && TOPIC_JA[tp.k]) ja[tn + ' 얘기'] = pick(TOPIC_JA[tp.k], h('t')) + 'の話';
      ja[o.t] = titleJa; ja[p.name + '의 ' + o.t] = p.name + 'の' + titleJa;
      text.titles[p.i] = { title: o.t, title_ja: titleJa, stats: stats.slice(0, 4), parts: o.use.filter(Boolean).length, quotes: ev.slice(0, 4) };
    }
    text.ja = ja;
    return { awards, text };
  }

  /* ---------- 티켓으로 만들기 ---------- */
  const DUO_COPY = [
    d => '서로에게 보낸 답장 ' + d.n + '번. 다른 사람과 이어질 때보다 ' + d.lift + '배 잘 이어졌습니다.',
    d => '한 명이 말하면 다른 한 명이 받는다. 올해 ' + d.n + '번 그랬습니다.',
    d => '이 방에서 가장 빨리 이어지는 두 사람. 서로 받은 답장 ' + d.n + '번.'
  ];
  /* 일본어 화면용 문장 (Hans 12-24): 화면에서 한국어 문장을 이 문장으로 바꿈(IB.learn) */
  const DUO_JA = [
    d => 'お互いに送った返信' + d.n + '回。ほかの人とのやりとりより' + d.lift + '倍よくつながりました。',
    d => 'ひとりが話せば、もうひとりが拾う。今年' + d.n + '回そうでした。',
    d => 'このトークでいちばん早くつながるふたり。お互いの返信' + d.n + '回。'
  ];
  function issue(result, text, look) {
    const A = result.awards || {}, T = text || {}, people = result.chat.people, out = [], titles = {}, ja = {};
    const fp = result.fp || '', h = s => fnv(fp + '|' + s);
    const mk = (rid, type, title, issuer, name, copy, stats, sub) => ({ kind: 'award', rid, type, title, issuer, name, copy, stats, sub: sub || '', reason: issuer, look: look(name, { s: { id: rid, type } }) });
    if (A.duo) {
      const d = A.duo, a = people[d.a], b = people[d.b], name = a + ' × ' + b, L = T.duo && T.duo.lines;
      const di = (d.lift >= 1.5 ? 0 : 1) + h('duo') % (d.lift >= 1.5 ? 3 : 2);
      let copy = pick(d.lift >= 1.5 ? DUO_COPY : DUO_COPY.slice(1), h('duo'))(d), copyJa = DUO_JA[Math.min(2, di)](d);
      if (d.days >= 3) { copy = '둘만 떠든 날 ' + d.days + '일. 나머지 사람들은 읽기만 했습니다. ' + copy; copyJa = 'ふたりだけで話した日' + d.days + '日。ほかのみんなは読むだけでした。' + copyJa; }
      if (L) { const rl = L.slice(0, 3).map(l => people[l.who] + ' ‘' + l.text + '’').join(' → '); copy += ' 최장 핑퐁 ' + T.duo.rally + '번: ' + rl; copyJa += ' 最長ラリー' + T.duo.rally + '回: ' + rl; }
      ja[copy] = copyJa;
      out.push(mk('AW1', '표창장', '올해의 듀오', '단톡 커플매니저 협회', name, copy, [['주고받은 답장', d.n.toLocaleString('ko-KR') + '번'], ...(d.lift >= 1.5 ? [['예상보다', d.lift + '배']] : []), ...(d.days ? [['둘만 떠든 날', d.days + '일']] : [])], L ? '‘' + L[0].text + '’ → ‘' + L[1].text + '’' : '서로 받은 답장 ' + d.n.toLocaleString('ko-KR') + '번'));
    }
    if (A.host) {
      const x = A.host, name = people[x.i], q = T.host;
      const copy = (q ? '‘' + q.q + '’ 한마디로 연 대화만 ' + q.k + '번. ' : '') + '조용한 방에 먼저 말을 건 ' + x.starts + '번 중 ' + x.ok + '번은 30분 안에 답이 왔습니다.' + (x.called >= 10 ? ' 이름도 ' + x.called + '번 불렸습니다.' : '');
      ja[copy] = (q ? '「' + q.q + '」のひとことで始めた会話だけで' + q.k + '回。' : '') + '静かなトークに先に話しかけた' + x.starts + '回のうち、' + x.ok + '回は30分以内に返事が来ました。' + (x.called >= 10 ? '名前も' + x.called + '回呼ばれました。' : '');
      out.push(mk('AW2', '임명장', '이방의 방장', '단톡방 인사처', name, copy, [['대화 시동', x.starts + '번'], ['답 받은 시동', pct(x.ok, x.starts) + '%'], ['이름 불린 횟수', x.called + '번']], q ? '‘' + q.q + '’로 연 대화 ' + q.k + '번' : '먼저 말 건 대화 ' + x.starts + '번'));
    }
    if (A.ghost) {
      const g = A.ghost, name = people[g.i], q = T.ghost && T.ghost.q;
      const copy = g.mode === 'quiet'
        ? (g.called >= 2 ? g.days + '일째 소식 없음. 그사이 이름이 ' + g.called + '번 불렸지만 대답이 없었습니다.' : '마지막 생존 신고는 ' + g.days + '일 전. 그 뒤로 메시지 ' + g.after.toLocaleString('ko-KR') + '개가 쌓였습니다.') + (q ? ' 마지막 한마디: ‘' + q + '’' : '') + ' 생존 여부를 확인해 주세요.'
        : '올해 이 방에 나타난 날 ' + g.present + '일. 나머지 ' + (g.roomDays - g.present) + '일은 생사 불명입니다.' + (q ? ' 마지막 한마디: ‘' + q + '’' : '');
      ja[copy] = g.mode === 'quiet'
        ? (g.called >= 2 ? g.days + '日間音沙汰なし。そのあいだに名前が' + g.called + '回呼ばれましたが、返事はありませんでした。' : '最後の生存報告は' + g.days + '日前。そのあとメッセージが' + g.after.toLocaleString('ja-JP') + '件たまりました。') + (q ? '最後のひとこと:「' + q + '」' : '') + '生存確認をお願いします。'
        : '今年このトークに現れた日は' + g.present + '日。残りの' + (g.roomDays - g.present) + '日は生死不明です。' + (q ? '最後のひとこと:「' + q + '」' : '');
      out.push(mk('AW3', '통지서', '생사확인필요', '단톡 실종자 수색대', name, copy, g.mode === 'quiet' ? [['마지막 메시지', g.days + '일 전'], ['그사이 쌓인 메시지', g.after.toLocaleString('ko-KR') + '개'], ['올해 출석', g.present + '일']] : [['올해 출석', g.present + '일'], ['방 활동일', g.roomDays + '일'], ['메시지', g.msgs + '개']], g.mode === 'quiet' ? g.days + '일째 소식 없음' + (q ? ' · 마지막 말 ‘' + q + '’' : '') : '올해 출석 ' + g.present + '일'));
    }
    for (const [i, t] of Object.entries(T.titles || {})) {
      const name = people[i]; if (name == null) continue;
      titles[i] = mk('TT', '칭호', t.title, '단톡 칭호 심의위원회', name, name + ' 님은 위 기록에 따라 올해 이 방에서 이렇게 불립니다.', t.stats, t.stats.slice(0, 2).map(r => r[0] + ' ' + r[1]).join(' · '));
    }
    return { awards: out, titles, ja };
  }

  const api = { compute, issue};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Awards = api;
})(typeof self !== 'undefined' ? self : this);

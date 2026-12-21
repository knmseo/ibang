/* 엔진 일부 — 샘플 대화 만들기 (예시 방 두 개). engine.js가 필요한 것을 넘겨 불러 씀 (브라우저 · 워커에선 engine.js보다 먼저 실음) */
(function (root) {
  'use strict';
  function part({ ONE_SYL, TYPOS, pick, rng }) {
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

  return { ROOMS, gen };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = part; else (root.EngineParts = root.EngineParts || {}).sample = part;
})(typeof self !== 'undefined' ? self : this);

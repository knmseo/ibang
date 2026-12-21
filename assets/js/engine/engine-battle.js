/* 엔진 일부 — 1:1 대결. engine.js가 필요한 것을 넘겨 불러 씀 (브라우저 · 워커에선 engine.js보다 먼저 실음) */
(function (root) {
  'use strict';
  function part({ r1, ratio }) {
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

  return { verdict };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = part; else (root.EngineParts = root.EngineParts || {}).battle = part;
})(typeof self !== 'undefined' ? self : this);

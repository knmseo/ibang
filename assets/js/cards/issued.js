/* 발급된 인증서 한 장을 그림. 통계 페이지 끝의 '최고의 순간'과 인증서 페이지의 칭호가 같이 씀.
   x = 발급된 카드(main이 있으면 장면 카드), ctx = { R: 분석 결과, quotes · citations: 기기 안에만 있는 인용과 수여 사유, person: 이 카드의 사람 {i},
   plain: 카드 앞면엔 제목과 이름만(칭호, Hans 12-22 — 횟수 · 인용 줄 없음. 숫자는 크게 볼 때 정보판에) } */
(function () {
  'use strict';
  var IB = window.IB = window.IB || {};
  IB.issuedTicket = function (x, name, ctx) {
    var fmt = window.Engine.fmt, R = ctx.R, quotes = ctx.quotes, citations = ctx.citations;
    const m = x.main, rid = m ? m.s.id : x.rid || '';
    const doc = m ? { title: m.s.name, type: m.s.type, issuer: x.issuer, stats: m.stats, copy: m.s.copy } : { title: x.title, type: x.type, issuer: x.issuer, stats: x.stats, copy: x.copy };
    // 상세보기: 판단 기준 · 통계 · 기기 안에서만 보이는 인용과 수여 사유
    const criterion = m ? (m.s.crit || '발급 기준') : (x.reason || '기본 발급');
    const detail = { crit: m?.s.category ? m.s.category + ' · ' + criterion : criterion, score: m && Number.isFinite(m.score) ? m.score : null, stats: doc.stats.map(([k, v]) => [k, fmt(v)]), est: m?.it?.est || '' };
    const quoteKey = rid + '/' + (m?.target ?? ctx.person?.i);
    if (rid === 'C00') detail.privateTitle = name + '의 대화 참여 인증서';
    if (quotes?.[quoteKey]?.length) detail.quotes = quotes[quoteKey];
    const why = citations?.[quoteKey]; if (Array.isArray(why)) { detail.report = why.filter(r => r.h !== '이름'); const own = why.find(r => r.h === '이름'); if (own) detail.privateTitle = own.t; } else if (why) detail.privateCopy = why;
    if (m?.s.sceneType) { detail.sceneType = m.s.sceneType; detail.steps = m.s.steps; if (m.s.viz) detail.viz = m.s.viz; if (m.s.fact) detail.fact = m.s.fact; if (m.s.carry) detail.carry = m.s.carry; }
    const room = R.chat.room && R.chat.room.name !== name ? R.chat.room.name : '';
    return '<div class="it" data-ib-box>' + IB.ticket({ look: x.look, type: doc.type, issuer: doc.issuer, title: doc.title, name, room, rid, copy: doc.copy, sub: ctx.plain ? '' : m?.s.sub || x.sub || '', carry: m?.s.carry || '', detail, shareCopy: m?.s.shareCopy, ...(ctx.plain ? { line: '' } : {}),
      titleFirst: true, stats: (doc.stats || []).map(s => [s[0], fmt(s[1])]) }) +
      '<div class="r"><button type="button" data-ib-photo>사진 저장</button><button type="button" data-ib-link>링크 공유</button></div></div>';
  };
})();

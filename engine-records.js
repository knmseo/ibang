/* 엔진 일부 — 기록실: 예전 인증서 기준으로 본 방 안의 최고 기록. engine.js가 필요한 것을 넘겨 불러 씀 (브라우저 · 워커에선 engine.js보다 먼저 실음) */
(function (root) {
  'use strict';
  function part({ compute, dateLabel, fmt, median, pct, r1, ratio }) {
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

  return { records };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = part; else (root.EngineParts = root.EngineParts || {}).records = part;
})(typeof self !== 'undefined' ? self : this);

/* 방 이름 · 개인 칭호: 기준(ROOM_CAL)이 모든 특징에 있고, 이름이 후보 목록에서 나오고, 한 방 안 칭호가 겹치지 않음 */
'use strict';
const assert = require('node:assert/strict'), E = require('../assets/js/engine/engine.js');
for (const name of Object.keys(E.ROOMS)) {
  const chat = E.gen(E.ROOMS[name]), c = E.compute(chat), t = E.roomTraits(chat, c);
  for (const g of ['adj', 'noun']) for (const k in t[g]) assert.ok(E.ROOM_CAL[k] > 0, 'ROOM_CAL에 기준 없음: ' + k);
  const rn = E.statsCards(chat, c).find(x => x.kind === 'roomName'); if (!rn) continue;
  assert.match(rn.name, /^\S.* \S/, rn.name); assert.equal(E.statsCards(chat, c).find(x => x.kind === 'roomName').name, rn.name, '같은 방은 같은 이름');
  const titles = rn.titles || []; assert.equal(new Set(titles.map(x => x.title)).size, titles.length, name + ': 한 방 안 칭호가 겹침');
  for (const x of titles) { assert.ok(x.title.split(' ').length >= 2, x.title); assert.ok(chat.people[x.i] === x.name); }
}
console.log('Room names and personal titles: calibrated traits, stable names, unique titles per room');

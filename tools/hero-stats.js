/* 메인 첫 화면의 통계 카드 예시: 샘플 단톡방(야식 원정대)으로 엔진이 낸 통계 카드 몇 장을 고정 데이터로 씀.
   엔진 · 통계 카드가 바뀌면: node tools/hero-stats.js && python3 tools/stamp.py */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
global.self = global; require(path.join(ROOT, 'assets/js/core/util.js'));
const E = require(path.join(ROOT, 'assets/js/engine/engine.js'));
const chat = E.gen(E.ROOMS.group), cards = E.statsCards(chat);
const PICK = (process.argv[2] || 'talker,mood,total,hours,laugh').split(',');
const pick = PICK.map(k => cards.find(c => c.kind === k)).filter(Boolean);
const out = '/* 자동 생성: node tools/hero-stats.js — 손으로 고치지 않음 */\nwindow.HOME_STATS = ' + JSON.stringify({ people: chat.people.length, cards: pick }) + ';\n';
fs.writeFileSync(path.join(ROOT, 'assets/js/pages/home-stats.js'), out);
console.log('hero stats', pick.map(c => c.kind).join(' '), out.length, 'bytes');

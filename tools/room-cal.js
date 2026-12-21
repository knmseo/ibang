/* 방 이름 기준(ROOM_CAL) 다시 재기: node tools/room-cal.js 방들.json
   각 특징의 방별 값 분포에서 상위 20% 선(p80)을 출력. 대화 글은 저장하지 않고 숫자만 봄. 결과를 engine.js ROOM_CAL에 붙여 넣음 */
const E = require('../assets/js/engine/engine.js'), fs = require('fs');
const rooms = Object.values(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))).filter(r => r.msgs && r.msgs.length >= 100);
const vals = {};
for (const r of rooms) { const t = E.roomTraits(r, E.compute(r)); for (const g of ['adj', 'noun']) for (const k in t[g]) (vals[k] = vals[k] || []).push(t[g][k][0]); }
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const out = {}; for (const k in vals) { const nz = vals[k].filter(v => v > 0); out[k] = +(q(vals[k], .8) || q(nz, .5) || 1).toPrecision(2); }
console.log('rooms', rooms.length); console.log(JSON.stringify(out));

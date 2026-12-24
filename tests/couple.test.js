/* 커플 모드 계산: 둘만의 대화에서만, 원문 없이 숫자만 */
'use strict';
const assert=require('node:assert/strict'),C=require('../assets/js/couple/couple-stats.js');
const r=C.compute(C.sample(),{since:'2026-01-05',now:Date.UTC(2026,11,24,3)});
assert.equal(r.names.length,2);assert.equal(r.per[0]+r.per[1],r.total);assert.equal(r.dday,354);
assert.equal(r.titles.length,2);assert.notEqual(r.titles[0].title,r.titles[1].title);
assert.ok(r.love[0]+r.love[1]>0&&r.starts[0]+r.starts[1]>0&&r.streak>=1&&r.hours.length===24);
assert.ok(!/뭐해|보고싶어서/.test(JSON.stringify(r)),'결과에 대화 원문이 들어가면 안 됨');
assert.equal(C.compute({people:['a','b','c'],msgs:[{a:0,t:1,type:'text',text:'x'},{a:1,t:2,type:'text',text:'x'},{a:2,t:3,type:'text',text:'x'}]}).error,'many');
assert.equal(C.compute({people:['a','b'],msgs:[{a:0,t:1,type:'text',text:'x'},{a:1,t:2,type:'text',text:'x'}]}).error,'short');
/* '자기 전에'는 애칭이 아님 */
const m=[];for(let i=0;i<40;i++)m.push({a:i%2,t:i*5,type:'text',text:i%2?'자기 전에 연락해':'자기야 뭐해'});
const p=C.compute({people:['가','나'],msgs:m}).pet;assert.deepEqual(p[0],['자기',20]);assert.equal(p[1],null);
console.log('couple stats: two-person only, no raw text in result, pet-name and D-day rules passed');

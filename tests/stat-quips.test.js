/* 통계 카드 한 줄(stat-quips.js): 만든 방으로만 검사. 실제 대화 금지 */
'use strict';
const assert=require('node:assert');
const Q=require('../assets/js/stats/stat-quips.js');
const people=['지우','서연','민준','하린'];
const msgs=[];let t=60;
const say=(a,text,gap=1)=>{t+=gap;msgs.push({a,t,type:'text',text});};
say(0,'새해 복 많이 받아라');
for(let d=0;d<120;d++){
  t=d*1440+(d%3?720:60);
  say(d%2?1:0,d%5?'뭐함':'점심 뭐먹지');
  for(let k=0;k<12;k++)say((k*7+d)%4,k%3?'ㅇㅇ':'ㅋㅋㅋ 개웃기네 진짜',1+(k%2));
  if(d%10===0)say(2,'다음주에 보자',2);
}
const chat={room:{name:'테스트 방'},people,msgs};
const cards=['opening','peakPeriod','total','laugh','talker','replySpeed','initiative','hours','silence','meetups'].map(kind=>({kind}));
const out=Q.attach(chat,cards,{awards:{}});
const lines=Object.values(out.all);
assert.ok(lines.length>=2,'한 줄이 2개 이상 붙어야 함');
for(const q of lines){
  assert.ok(q.line&&q.ev,'주장 줄과 근거 줄');
  assert.ok(!/\d/.test(q.line.replace(/'[^']*'/g,'').replace(/\d+(등|시|월|년)/g,'')),'주장 줄에는 숫자 없음: '+q.line);
}
/* 인용 줄은 카드(스냅숏)에 붙지 않고 local로만 */
for(const [i,q] of Object.entries(out.all)){if(q.local)assert.ok(!cards[i].quip&&out.local[cards[i].kind],'인용 줄은 local에만');else assert.strictEqual(cards[i].quip,q);}
/* 한 방에서 같은 패턴 한 번, 이름이 든 줄 2줄까지 */
const ids=lines.map(q=>q.id);assert.strictEqual(new Set(ids).size,ids.length);
assert.ok(lines.filter(q=>people.some(p=>q.line.includes(p))).length<=2);
/* 받침 조사 */
assert.strictEqual(Q.J('민준','이','가'),'이');assert.strictEqual(Q.J('지우','이','가'),'가');
/* 메시지가 적은 방은 아무것도 붙이지 않음 */
assert.deepStrictEqual(Q.attach({room:{name:'x'},people,msgs:msgs.slice(0,50)},[{kind:'total'}]).all,{});
console.log('stat-quips ok ·',lines.length,'lines');
/* 말투: 같은 방을 다시 올리면 같은 말투, 다른 방은 덜 쓴 말투부터. 원장에는 패턴 번호만 */
{
  const db={},c1=cards.map(c=>({kind:c.kind})),c2=cards.map(c=>({kind:c.kind})),c3=cards.map(c=>({kind:c.kind}));
  const a=Q.attach(chat,c1,{db,fp:'A'}),b=Q.attach(chat,c2,{db,fp:'A'});
  assert.deepStrictEqual(a.all,b.all,'같은 방은 같은 말투');
  const other={...chat,room:{name:'다른 방'}},c=Q.attach(other,c3,{db,fp:'B'});
  const multi=Object.values(a.all).filter(q=>Q.P.find(p=>p.id===q.id).lines.length>1);
  assert.ok(multi.some(q=>Object.values(c.all).find(x=>x.id===q.id&&x.v!==q.v)),'다른 방은 다른 말투');
  assert.ok(!JSON.stringify(db.quips).match(/[가-힣]/),'원장에 문장 · 이름 없음');
  assert.strictEqual(Q.J('김서진(111)','이','가'),'이');
}
console.log('stat-quips variants ok');

/* 나간 사람 기록: 카카오톡 안내 줄로 지금 방에 없는 사람을 알아냄 (made-up room) */
const assert=require('assert'),P=require('../assets/js/parse/parse.js');
const pc=['테스트방 님과 카카오톡 대화','저장한 날짜 : 2026-12-20 10:00:00','','--------------- 2026년 3월 1일 일요일 ---------------',
'[가나] [오후 3:00] 안녕','[다라] [오후 3:01] 하이','[마바] [오후 3:02] 반가워','마바님이 나갔습니다.','[가나] [오후 3:05] 갔네',
'다라님이 나갔습니다.','가나님이 다라님을 초대했습니다.','[다라] [오후 3:10] 다시 옴','[가나] [오후 3:11] ㅋㅋ'].join('\n');
const a=P.parse([{name:'KakaoTalk_테스트방.txt',text:pc}],'auto');
assert.deepStrictEqual(a.gone.map(i=>a.people[i]),['마바']);
assert.strictEqual(a.msgs.length,6,'안내 줄은 메시지로 세지 않음');
const mob=['테스트방 2 카카오톡 대화','저장한 날짜 : 2026. 12. 20. 오전 10:00','','2026년 3월 1일 오후 3:00','2026. 3. 1. 오후 3:00, 가나 : 안녕','2026. 3. 1. 오후 3:01, 다라 : 응',
'2026. 3. 1. 오후 3:02, 마바 : 나 간다','2026. 3. 1. 오후 3:03, 마바님이 나갔습니다.','2026. 3. 1. 오후 3:04, 가나 : 잘가'].join('\n');
const b=P.parse([{name:'KakaoTalk_테스트방2.txt',text:mob}],'auto');
assert.deepStrictEqual((b.gone||[]).map(i=>b.people[i]),['마바']);
/* 시상: 나간 사람은 생사확인필요 후보가 아님 */
const A=require('../assets/js/engine/awards.js'),day=1440,msgs=[];
for(let d=0;d<200;d++){msgs.push({a:0,t:d*day+600,type:'text',text:'오늘 뭐함 ㅋㅋ'},{a:1,t:d*day+601,type:'text',text:'ㄹㅇ 나도 몰라'});if(d<20)msgs.push({a:2,t:d*day+602,type:'text',text:'ㅇㅋ'},{a:3,t:d*day+603,type:'text',text:'굿'});}
msgs.sort((x,y)=>x.t-y.t);
const chat={room:{name:'r'},people:['가나','다라','마바','사아'],msgs};
assert.strictEqual(A.compute(chat).awards.ghost.i===2||A.compute(chat).awards.ghost.i===3,true);
assert.strictEqual(A.compute({...chat,gone:[2]}).awards.ghost.i,3);
assert.strictEqual(A.compute({...chat,gone:[2,3]}).awards.ghost,undefined);
const o=A.compute(chat);
for(const t of Object.values(o.text.titles)){assert.ok(t.title&&t.stats.length,'칭호와 근거가 있음');}
assert.ok(new Set(Object.values(o.text.titles).map(t=>t.title)).size===4,'칭호는 방 안에서 겹치지 않음');
console.log('members.test ok');

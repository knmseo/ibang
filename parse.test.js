const assert=require('node:assert/strict'),P=require('./parse.js'),E=require('./engine.js');
const mk=(text,name='chat.txt')=>[{text,name}];
const examples=[
 ['kakao',mk('2026년 1월 2일 금요일\n[가] [오전 9:00] 안녕\n두번째 줄\n[나] [오전 9:01] 사진')],
 ['kakao',mk('2026년 1월 2일 오전 9:00, 가 : 안녕\n2026년 1월 2일 오전 9:01, 나 : 사진')],
 ['kakao',mk('Date,User,Message\n2026-01-02 09:00:00,가,"안녕, 친구"\n2026-01-02 09:01:00,나,사진','chat.csv')],
 ['line',mk('2026/01/02(금)\n09:00\t가\t안녕\n09:01\t나\t사진')],
 ['whatsapp',mk('02/01/2026, 09:00 - 가: 안녕\n02/01/2026, 09:01 - 나: <Media omitted>')],
 ['whatsapp',mk('[02/01/2026, 9:00:00 AM] 가: 안녕\n[02/01/2026, 9:01:00 AM] 나: 사진')],
 ['instagram',mk(JSON.stringify({title:'우리 방',participants:[{name:'가'},{name:'나'}],messages:[{sender_name:'나',timestamp_ms:new Date(2026,0,2,9,1).getTime(),photos:[{}]},{sender_name:'가',timestamp_ms:new Date(2026,0,2,9,0).getTime(),content:'안녕'}]}),'message_1.json')]
];
for(const [format,files] of examples){
 const chat=P.parse(files,format,'dmy');assert.equal(chat.people.length,2);assert.equal(chat.msgs.length,2);
 assert.equal(chat.msgs[1].type,'photo');assert.equal(chat.msgs[1].t-chat.msgs[0].t,1);
 assert.equal(E.statsCards(chat).length,3);
}
for(const k of ['group','duo']){const c=E.gen(E.ROOMS[k]);const cards=E.statsCards(c);assert.equal(cards.length,8);assert.equal(cards[2].total,c.msgs.length);}
assert.throws(()=>P.parse(mk('garbage'),'kakao'));
console.log('parser/statistics fixtures passed');

const empty=P.parse(mk('2026년 1월 2일 금요일\n[가] [오전 9:00] 안녕\n[나] [오전 9:00] 안녕'),'auto');
const emptyCards=E.statsCards(empty);assert.equal(emptyCards.length,3);assert.equal(emptyCards[0].kind,'opening');assert.equal(emptyCards[2].total,2);
const m=[];for(let i=0;i<24;i++){const t=i*1440+480;m.push({a:0,t,type:'text',text:'안녕'},{a:1,t:t+1,type:'text',text:'안녕'},{a:0,t:t+20,type:'text',text:'안녕'},{a:1,t:t+380,type:'text',text:'안녕'});}
const metrics=E.compute({room:{name:'test'},people:['A','B'],msgs:m}).M;
assert.equal(metrics[1].longReply,24);
assert.equal(metrics[0].longReply,0);
console.log('empty-card and R103 fixtures passed');

const ctx= {window:{}};require('vm').runInNewContext(require('fs').readFileSync(__dirname+'/data.js','utf8'),ctx);
const ledger={serials:{},counter:0},original=E.gen(E.ROOMS.duo),result=E.run(original,ctx.window.SPEC,ctx.window.TD,ledger),snap=E.snapshot(result,E.statsCards(original));
assert.equal(snap.result.chat.msgs.length,2);assert.equal(Object.hasOwn(snap.result.chat.msgs[0],'text'),false);assert.equal(Object.hasOwn(snap.result.c,'M'),false);assert.equal(typeof snap.result.battle.rounds[0].showA,'string');
const person=snap.result.people.find(p=>p.list.length),card=person.list[0];
const issued=E.issue(snap.result,ctx.window.TD,ledger,person.i,card.main.s.id,card.issuer),again=E.issue(snap.result,ctx.window.TD,ledger,person.i,card.main.s.id,card.issuer);
assert.equal(issued.look.serial,again.look.serial);
console.log('raw-free snapshot and issuance fixtures passed');

const adaptiveMsgs=[];
for(let i=0;i<120;i++)adaptiveMsgs.push({a:i%3,t:600+i,type:'text',text:i<6?'축하해':'ㅋㅋㅋㅋ 테스트 https://example.org @나 hello'});
const adaptive={room:{name:'테스트'},people:['가','나','다'],msgs:adaptiveMsgs};
const candidates=E.statCandidates(adaptive),kinds=candidates.pool.map(c=>c.kind);
assert.equal(candidates.fixed.map(c=>c.kind).join(','),'opening,peakPeriod,total');
assert.equal(kinds.includes('photos'),false);assert.equal(kinds.includes('percentile'),false);
assert.equal(kinds.includes('echo'),true);assert.equal(kinds.includes('domain'),true);assert.equal(kinds.includes('tagged'),true);
assert.equal(E.statsCards(adaptive).length,8);
const old=P.parse(mk('2025년 12월 1일 월요일\n[가] [오전 9:00] 최초\n2026년 1월 2일 금요일\n[가] [오전 9:00] 안녕\n[나] [오전 9:01] 사진 5장'),'kakao');
assert.equal(old.room.firstObserved.text,'최초');assert.equal(old.msgs[1].photoCount,5);assert.equal(old.msgs.length,2);
console.log('adaptive statistics fixtures passed');

const inviteChat=P.parse(mk('2025년 12월 1일 월요일\n[가] [오전 9:00] 초대\n[나] [오전 9:01] 첫 인사\n2026년 1월 2일 금요일\n[가] [오전 9:00] 안녕\n[나] [오전 9:01] 반가워'),'kakao');
const opening=E.statsCards(inviteChat)[0];assert.equal(opening.excerpt,'첫 인사');assert.equal(opening.firstName,'나');assert.equal(opening.day,'2025. 12. 1.');
const echoes={room:{name:'echo'},people:['가','나'],msgs:[]};
for(let i=0;i<10;i++)echoes.msgs.push({a:i%2,t:i,type:'text',text:'😀'});
for(let i=0;i<8;i++)echoes.msgs.push({a:i%2,t:10+i,type:'text',text:'이모티콘'});
for(let i=0;i<6;i++)echoes.msgs.push({a:i%2,t:20+i,type:'emoticon'});
for(let i=0;i<4;i++)echoes.msgs.push({a:i%2,t:30+i,type:'text',text:'축하해'});
const echo=E.statCandidates(echoes).pool.find(x=>x.kind==='echo');
assert.equal(echo.excerpt,'축하해');assert.equal(echo.count,4);
console.log('invitation and emoticon exclusion fixtures passed');

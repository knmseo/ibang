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
const option=E.issuerOptions(snap.result,ledger)[0];
const issued=E.applyIssuer(snap.result,ctx.window.TD,ledger,option.issuer),again=E.applyIssuer(snap.result,ctx.window.TD,ledger,option.issuer);
assert.equal(issued.map(x=>x.look.serial).join(','),again.map(x=>x.look.serial).join(','));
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

const spacing=E.spacingCounts('할 수 있다, 할수 있다. 몇 개 몇개 하는 중 하는중. https://example.com/할수있다');
assert.equal(spacing.checked,6);assert.equal(spacing.correct,3);
const weeklyMsgs=[];
for(let w=0;w<8;w++){
 const monday=4+w*7;
 for(let j=0;j<15;j++)weeklyMsgs.push({a:0,t:(monday+4)*1440+500+j,type:'text',text:'할 수 있다'});
 weeklyMsgs.push({a:1,t:monday*1440+480,type:'text',text:'안녕'},{a:1,t:(monday+6)*1440+480,type:'text',text:'안녕'});
}
weeklyMsgs.sort((a,b)=>a.t-b.t);
const weekly={room:{name:'요일'},people:['가','나'],msgs:weeklyMsgs},wm=E.compute(weekly).M[0];
assert.equal(wm.weekdayPattern.weeks,8);assert.equal(wm.weekdayPattern.wins,8);assert.equal(wm.weekdayPattern.weekday,'금');assert.equal(wm.spacingChecked,120);
const weeklyResult=E.run(weekly,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0});
assert.equal(weeklyResult.evals.find(x=>x.it.id==='R038'&&x.target===0).pass,true);
assert.equal(weeklyResult.evals.find(x=>x.it.id==='R052'&&x.target===0).pass,true);
const splitMsgs=[];
for(let day=0;day<8;day++)for(let j=0;j<15;j++)splitMsgs.push({a:0,t:day*1440+Math.floor(j/3)*3,type:'text',text:['오늘','학교에','갈게'][j%3]});
splitMsgs.push({a:1,t:8*1440,type:'text',text:'안녕'});
const splitChat={room:{name:'분할'},people:['가','나'],msgs:splitMsgs},groups=E.splitCandidates(splitChat);
assert.equal(groups.length,40);assert.equal(groups[0].messages.length,3);
const ids=groups.slice(0,5).map(x=>x.id);
const sr=E.run(splitChat,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0},{ai:{R012:[...ids,ids[0],'fake']}});
assert.equal(sr.evals.find(x=>x.it.id==='R012'&&x.target===0).v,5);assert.equal(sr.evals.find(x=>x.it.id==='R012'&&x.target===0).pass,true);assert.equal(sr.pending.AI.includes('R012'),false);
assert.equal(E.run(splitChat,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0}).pending.AI.includes('R012'),true);
console.log('spacing, weekday and AI split fixtures passed');

const complete=E.monthComparisons({1:100,2:100,3:100,4:150,5:150,6:150,7:50,8:50,9:50},0,272);
assert.equal(complete.full.length,9);assert.equal(complete.growth.growth,50);assert.equal(complete.year.growth,-50);assert.equal(Math.round(complete.drop.growth),-67);
assert.equal(E.monthComparisons({1:100},1,30).full.length,0);
assert.equal(E.monthComparisons({4:100,5:100,6:100},0,180).growth,null);
const annualMsgs=[];for(let m=0;m<9;m++){const days=[31,28,31,30,31,30,31,31,30];const start=days.slice(0,m).reduce((a,b)=>a+b,0);const count=m<3?100:m<6?150:50;for(let i=0;i<count;i++)annualMsgs.push({a:i%2,t:start*1440+Math.floor(i/count*(days[m]-1))*1440+i%60,type:'text',text:'안녕'});}
annualMsgs.push({a:1,t:272*1440+100,type:'text',text:'마지막'});annualMsgs.sort((a,b)=>a.t-b.t);
const annual={room:{name:'연간'},people:['가','나'],msgs:annualMsgs};
const ar=E.run(annual,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0}),find=id=>ar.evals.find(x=>x.it.id===id);
assert.equal(find('R065').pass,true);assert.equal(find('R097').pass,false);assert.equal(find('R112').pass,true);assert.equal(find('R096').pass,false);assert.equal(ar.pending.DATA.length,0);
assert.equal(ctx.window.SPEC.R076,undefined);assert.equal(Object.keys(ctx.window.SPEC).length,120);
const repeat=[];for(let d=0;d<8;d++){for(let j=0;j<15;j++)repeat.push({a:0,t:d*1440+Math.floor(j/3)*3,type:'text',text:j%3===0?'안녕!':'안녕'});repeat.push({a:1,t:d*1440+60,type:'text',text:'> 인용'});}
repeat.push({a:0,t:16*1440,type:'text',text:'돌아옴'});
const rc={room:{name:'반복'},people:['가','나'],msgs:repeat};const rr=E.run(rc,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0});
assert.equal(E.spamCounts(rc)[0],40);assert.equal(rr.evals.find(x=>x.it.id==='R101'&&x.target===0).pass,true);assert.equal(rr.evals.find(x=>x.it.id==='R023'&&x.target===0).pass,true);
const large={room:{name:'많음'},people:['가','나'],msgs:Array.from({length:40001},(_,i)=>({a:i%2,t:i,type:'text',text:'안녕'}))};
assert.equal(E.run(large,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0}).evals.find(x=>x.it.id==='R096').pass,true);
console.log('remaining DATA fixtures passed');

const cutoffPeople=['정확히 충족','이틀','메시지 부족','3일 초과'];
const cutoffMsgs=[];
for(const [a,count,days] of [[0,100,3],[1,100,2],[2,99,3],[3,100,4]]){
  for(let i=0;i<count;i++)cutoffMsgs.push({a,t:(i%days)*1440+480+Math.floor(i/days),type:i%3===0?'photo':i%3===1?'emoticon':'text',...(i%3===2?{text:'안녕'}:{})});
}
cutoffMsgs.sort((a,b)=>a.t-b.t);
const cutoffChat={room:{name:'자격'},people:cutoffPeople,msgs:cutoffMsgs};
const cutoffResult=E.run(cutoffChat,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0});
assert.equal(cutoffResult.people.map(p=>p.eligible).join(','),'true,false,false,true');
assert.equal(cutoffResult.people.map(p=>p.days).join(','),'3,2,3,4');
assert.equal(cutoffResult.people[1].fallback.kind,'observer');
assert.equal(cutoffResult.people[1].fallback.title,'대화 참여 인증서');
assert.deepEqual(cutoffResult.people[1].fallback.stats,[['메시지',100],['활동일','2일']]);
assert.deepEqual(cutoffResult.people[2].fallback.stats,[['메시지',99],['활동일','3일']]);
assert.equal(E.snapshot(cutoffResult,E.statsCards(cutoffChat)).version,E.SNAPSHOT_VERSION);
console.log('eligibility boundary fixtures passed');

const invited=P.parse(mk('2025년 12월 1일 오전 9:00, 가님이 나님을 초대했습니다.\n2025년 12월 1일 오전 9:01, 나 : 첫 인사\n2026년 1월 2일 오전 9:00, 가 : 안녕\n2026년 1월 2일 오전 9:01, 나 : 반가워'),'kakao');
assert.equal(invited.room.firstMessage.text,'첫 인사');assert.equal(Object.hasOwn(E.statsCards(invited)[0],'excerpt'),false);
assert.equal(E.statsCards(invited)[0].day,'2025. 12. 1.');
assert.equal(E.statsCards(invited)[0].firstName,'나');
const invitedCSV=P.parse(mk('Date,User,Message\n2026-01-02 09:00:00,가,가님이 나님을 초대했습니다.\n2026-01-02 09:01:00,나,안녕\n2026-01-02 09:02:00,가,반가워','chat.csv'),'kakao');
assert.equal(invitedCSV.room.firstMessage.text,'안녕');assert.equal(E.statsCards(invitedCSV)[0].firstName,'나');assert.equal(invitedCSV.msgs.length,2);
const invitedSimple=P.parse(mk('2026년 1월 2일 금요일\n[가] [오전 9:00] 초대\n[나] [오전 9:01] 첫 인사\n[가] [오전 9:02] 안녕'),'kakao');
assert.equal(invitedSimple.room.firstMessage.text,'첫 인사');assert.equal(E.statsCards(invitedSimple)[0].firstName,'나');
const echoes={room:{name:'echo'},people:['가','나'],msgs:[]};
for(const [text,count] of [['😀',10],['이모티콘',8],['[스티커]',7],['🇰🇷',6],['축하해',4]])for(let i=0;i<count;i++)echoes.msgs.push({a:i%2,t:echoes.msgs.length,type:'text',text});
const echo=E.statCandidates(echoes).pool.find(x=>x.kind==='echo');
assert.equal(echo.t,31);assert.equal(Object.hasOwn(echo,'excerpt'),false);assert.equal(echo.count,4);
const onlyEmoji={...echoes,msgs:echoes.msgs.slice(0,-4)};
assert.equal(E.statCandidates(onlyEmoji).pool.some(x=>x.kind==='echo'),false);
console.log('invitation and emoticon exclusion fixtures passed');

const issuanceDB={serials:{},counter:0};
const issuance=E.run(E.gen(E.ROOMS.group),ctx.window.SPEC,ctx.window.TD,issuanceDB);
assert.equal(issuance.people.flatMap(p=>p.automatic).concat(issuance.shared).filter(x=>x.main.s.type==='표창장').length<=2,true);
for(const p of issuance.people){assert.equal(p.automatic.filter(x=>x.main.s.type==='인증서').length<=3,true);assert.equal(p.automatic.filter(x=>x.main.s.type==='질병').length<=1,true);}
const issuer=E.issuerOptions(issuance,issuanceDB)[0];assert.equal(!!issuer,true);
const batch=E.applyIssuer(issuance,ctx.window.TD,issuanceDB,issuer.issuer);
assert.equal(batch.length<=2,true);assert.equal(new Set(batch.map(x=>x.person)).size,batch.length);
assert.equal(batch.every(x=>x.main.pass&&x.main.s.issuers.split(',').map(z=>z.trim()).includes(issuer.issuer)),true);
assert.equal(batch.every(x=>!issuance.people[x.person].automatic.some(y=>y.main.s.id===x.main.s.id)),true);
const beforeIssuer=issuanceDB.counter;
const reissued=E.applyIssuer(issuance,ctx.window.TD,issuanceDB,issuer.issuer);
assert.equal(reissued.map(x=>x.look.serial).join(','),batch.map(x=>x.look.serial).join(','));assert.equal(issuanceDB.counter,beforeIssuer);
const saved=E.snapshot(issuance,E.statsCards(issuance.chat));assert.equal(saved.version,E.SNAPSHOT_VERSION);
assert.equal(E.applyIssuer(saved.result,ctx.window.TD,JSON.parse(JSON.stringify(issuanceDB)),issuer.issuer).map(x=>x.look.serial).join(','),batch.map(x=>x.look.serial).join(','));
assert.throws(()=>E.issue(issuance,ctx.window.TD,issuanceDB,0,'R001',issuer.issuer));
console.log('issuer application and automatic quota fixtures passed');

assert.equal(E.issuedApplications(saved.result,ctx.window.TD,issuanceDB).map(x=>x.look.serial).join(','),batch.map(x=>x.look.serial).join(','));

// Sparse longer sessions must not suppress a qualifying shorter session.
// Cross midnight with 19 five-minute steps + duplicates at the last minute.
const midnightRows=['Date,User,Message'];
for(let i=0;i<13;i++)midnightRows.push('2026-01-01 '+String(Math.floor(i*10/60)).padStart(2,'0')+':'+String(i*10%60).padStart(2,'0')+':00,'+(i%2?'나':'가')+',긴 간격');
for(let i=0;i<19;i++){const mins=23*60+30+i*5,day=2+Math.floor(mins/1440),h=Math.floor(mins%1440/60),mi=mins%60;midnightRows.push('2026-01-0'+day+' '+String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')+':00,'+(i%2?'나':'가')+',대화');}
midnightRows.push('2026-01-03 01:00:00,나,마지막','2026-01-03 01:00:00,가,마지막');
const midnight=P.parse(mk(midnightRows.join('\n'),'chat.csv'),'kakao');
const continuousCard=E.statCandidates(midnight).pool.find(x=>x.kind==='continuous');
assert.equal(continuousCard.minutes,90);
assert.equal(continuousCard.count,21);
assert.equal(continuousCard.startLabel,'2026. 1. 2. 23:30');
assert.equal(continuousCard.endLabel,'2026. 1. 3. 01:00');
assert.equal(continuousCard.maxGap,5);
assert.equal(continuousCard.memberCount,2);
assert.equal(continuousCard.end-continuousCard.start,continuousCard.minutes);
const gapFixture={room:{name:'gap'},people:['가','나'],msgs:[]};
for(let i=0;i<20;i++)gapFixture.msgs.push({a:i%2,t:i*10,type:'text',text:'대화'});
gapFixture.msgs.push({a:0,t:201,type:'text',text:'다음 대화'});
const gapCard=E.statCandidates(gapFixture).pool.find(x=>x.kind==='continuous');
assert.equal(gapCard.minutes,190);assert.equal(gapCard.count,20);assert.equal(gapCard.maxGap,10);
console.log('longest conversation qualification, midnight and same-minute fixtures passed');

const averageChat={room:{name:'평균 비교'},people:['가','나'],msgs:[{a:0,t:0,type:'text',text:'시작'}]};
let averageTime=0;
for(let i=0;i<20;i++){
  averageTime+=5;averageChat.msgs.push({a:1,t:averageTime,type:'text',text:'답장'});
  averageTime+=i===19?200:1;averageChat.msgs.push({a:0,t:averageTime,type:'text',text:'답장'});
}
// Add same-sender messages on separate days to meet common eligibility without adding reply samples.
const replyPadding=[];
for(let d=1;d<=4;d++)for(let j=0;j<100;j++)replyPadding.push({a:d%2,t:d*1440+j,type:'text',text:'기록'});
const shortReplyChat={...averageChat,msgs:averageChat.msgs.slice(0,-2).concat(replyPadding)};
averageChat.msgs.push(...replyPadding);
const averageResult=E.run(averageChat,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0});
const averageRound=averageResult.battle.rounds.find(r=>r.k==='reply');
assert.equal(averageRound.a,219/20);assert.equal(averageRound.b,5);assert.equal(averageRound.res,'B');
assert.equal(averageRound.show(averageRound.a),'11분');
const averageSaved=E.snapshot(averageResult,E.statsCards(averageChat));
assert.equal(averageSaved.version,E.SNAPSHOT_VERSION);assert.equal(averageSaved.result.battle.rounds.find(r=>r.k==='reply').showA,'11분');
assert.equal(E.run(shortReplyChat,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0}).battle.rounds.find(r=>r.k==='reply').res,'skip');
console.log('1:1 arithmetic mean fixtures passed');

const shortFixture={room:{name:'단답 비율'},people:['가','나'],msgs:[]};
for(let d=0;d<3;d++)for(let a=0;a<2;a++)for(let j=0;j<50;j++){
 const text=j<(a?10:25)?'가 나 다 라 마':j<(a?30:35)?'가'.repeat(60):'가'.repeat(6);
 shortFixture.msgs.push({a,t:d*1440+a*60+j,type:'text',text});
}
shortFixture.msgs.push({a:0,t:3*1440,type:'photo',photoCount:1},{a:1,t:3*1440+1,type:'emoticon'});
const shortResult=E.run(shortFixture,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0});
const shortRound=shortResult.battle.rounds.find(r=>r.k==='long');
assert.equal(shortRound.shortA,50);assert.equal(shortRound.shortB,20);
assert.equal(shortRound.a,20);assert.equal(shortRound.b,40);assert.equal(shortRound.res,'B');
const shortSnap=E.snapshot(shortResult,E.statsCards(shortFixture));
assert.equal(shortSnap.result.battle.rounds.find(r=>r.k==='long').shortA,50);
assert.equal(shortSnap.result.battle.rounds.find(r=>r.k==='long').shortB,20);
const privacyCards=E.statCandidates(adaptive);
for(const c of privacyCards.fixed.concat(privacyCards.pool))for(const k of ['excerpt','word','domain'])assert.equal(Object.hasOwn(c,k),false);
for(const k of ['word','domain','echo','drip'])assert.equal(privacyCards.pool.some(c=>c.kind===k),true);
const privacySnap=E.snapshot(shortResult,[{kind:'opening',excerpt:'PRIVATE_EXCERPT'},{kind:'word',word:'PRIVATE_WORD',count:12},{kind:'domain',domain:'PRIVATE_DOMAIN',count:5}]);
assert.equal(JSON.stringify(privacySnap.cards).includes('PRIVATE_'),false);
assert.equal(privacySnap.cards[1].count,12);
console.log('Claude handoff: short ratios and aggregate-only statistics passed');

const diverseDB={serials:{},counter:0},diverse=E.run(E.gen(E.ROOMS.group),ctx.window.SPEC,ctx.window.TD,diverseDB);
const auto=diverse.people.flatMap(p=>p.automatic).concat(diverse.shared);
assert.equal(new Set(auto.map(x=>x.main.target+'|'+x.main.s.id)).size,auto.length);
for(const p of diverse.people)assert.equal(new Set(p.automatic.map(x=>E.trait(x.main))).size,p.automatic.length);
const equalNights={room:{name:'합성 방'},people:['가','나'],msgs:[]};
for(let day=0;day<20;day++)for(let i=0;i<12;i++)equalNights.msgs.push({a:i%2,t:day*1440+120+i,type:'text',text:'연습'});
const sameBest=E.run(equalNights,{R080:ctx.window.SPEC.R080},ctx.window.TD,{serials:{},counter:0});
assert.deepEqual(sameBest.people.map(p=>p.rep?.main.s.id),['R080','R080']);
assert.notEqual(sameBest.people[0].rep.look.serial,sameBest.people[1].rep.look.serial);
const styleFixture={room:{name:'합성 방'},people:['가','나'],msgs:[]};
for(let day=0;day<20;day++)for(const hour of [2,18])for(let i=0;i<6;i++){
  styleFixture.msgs.push({a:0,t:day*1440+hour*60+i,type:'text',text:'며칠 뒤에 확인할게'});
}
const styleRules=Object.fromEntries(['R066','R079','R080','R081'].map(id=>[id,{...ctx.window.SPEC[id],type:'인증서'}]));
const prioritised=E.run(styleFixture,styleRules,ctx.window.TD,{serials:{},counter:0});
assert.equal(prioritised.people[0].evals.find(e=>e.s.id==='R066').pass,true);
assert.deepEqual(prioritised.people[0].automatic.map(c=>c.main.s.id),['R080','R081','R079']);
assert.equal(E.W.margin,.3);assert.equal(E.W.rare,.4);assert.equal(E.W.fun,.3);
for(const e of diverse.evals.filter(e=>e.pass))assert.equal(Math.abs(e.score-(.3*e.parts.margin+.4*e.parts.rare+.3*e.parts.fun))<1e-9,true);
for(const opt of E.issuerOptions(diverse,diverseDB)){
  for(const {person,id} of opt.candidates){
    const p=diverse.people[person],e=p.evals.find(x=>x.s.id===id);
    assert.equal(p.automatic.some(x=>E.trait(x.main)===E.trait(e)),false);
  }
}
const eventChat={room:{name:'AI fixture'},people:['가','나'],msgs:[]};
for(let day=0;day<6;day++)for(let i=0;i<20;i++)eventChat.msgs.push({a:0,t:day*1440+500+i,type:'text',text:i<2?'오늘도 고생 많았어 '+day+'-'+i:'기록 '+i});
const evidence=E.aiCandidates(eventChat).filter(g=>g.rule==='R029');
assert.equal(evidence.length,12);
const aiResult=E.run(eventChat,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0},{ai:{confirmed:evidence.map(x=>x.id).concat(['R029:999999',evidence[0].id])}});
const positive=aiResult.evals.find(x=>x.s.id==='R029'&&x.target===0);
assert.equal(positive.pass,true);assert.equal(positive.v,12);assert.equal(aiResult.pending.AI.includes('R029'),true);
const absent=E.run(eventChat,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0},{ai:{confirmed:[]}});
assert.equal(absent.evals.some(x=>x.s.id==='R029'),false);
assert.equal(absent.pending.AI.includes('R029'),true);
console.log('diversity, scoring and bounded AI evidence fixtures passed');

const runsChat={room:{name:'연속 기록'},people:['가','나','다'],msgs:[]};
const observed=[0,1,2,5,6,7,8,9,10,11,12,40,41,56,63,70,77,84,91,98,105,112];
for(const day of observed)for(let j=0;j<10;j++)runsChat.msgs.push({a:0,t:day*1440+600+j,type:'text',text:'가 나 다'});
runsChat.msgs.push({a:1,t:112*1440+700,type:'photo',photoCount:1});
const runsResult=E.run(runsChat,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0});
const dayRun=runsResult.evals.find(e=>e.s.id==='R064'&&e.target==='room');
const weekRun=runsResult.evals.find(e=>e.s.id==='R062'&&e.target===0);
assert.equal(JSON.stringify(dayRun.runs),JSON.stringify([[0,3],[5,8],[40,2],[56,1],[63,1],[70,1],[77,1],[84,1],[91,1],[98,1],[105,1],[112,1]]));
assert.equal(dayRun.v,8);assert.equal(dayRun.pass,true);
assert.equal(JSON.stringify(weekRun.runs),JSON.stringify([[0,3],[6,1],[8,9]]));
assert.equal(weekRun.v,9);assert.equal(weekRun.pass,true);
const runsCards=E.statsCards(runsChat),peakRun=runsCards.find(c=>c.kind==='peakPeriod');
assert.equal(peakRun.monthlyChars.length,12);
assert.equal(JSON.stringify(peakRun.monthlyChars),JSON.stringify([330,90,120,120,0,0,0,0,0,0,0,0]));
assert.equal(peakRun.monthlyChars.reduce((a,b)=>a+b,0),peakRun.totalChars);
assert.equal(peakRun.chars,330);
const runsSnap=E.snapshot(runsResult,runsCards);
assert.equal(runsSnap.version,E.SNAPSHOT_VERSION);
assert.equal(JSON.stringify(runsSnap.result.evals.find(e=>e.s.id==='R064').runs),JSON.stringify(dayRun.runs));
assert.equal(JSON.stringify(runsSnap.result.evals.find(e=>e.s.id==='R062'&&e.target===0).runs),JSON.stringify(weekRun.runs));
assert.equal(JSON.stringify(runsSnap.cards.find(c=>c.kind==='peakPeriod').monthlyChars),JSON.stringify(peakRun.monthlyChars));
assert.equal(runsSnap.result.chat.msgs.length,2);
console.log('Claude handoff: day/week runs and monthly character aggregates passed');

const noRate=E.run(E.gen(E.ROOMS.group),ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0});
for(const e of noRate.evals.filter(e=>e.pass)){
 assert.equal(Object.hasOwn(e,'roomShare'),false);
 assert.equal(e.parts.rare,0.5);
}
assert.equal(JSON.stringify(E.snapshot(noRate,E.statsCards(noRate.chat))).includes('"roomShare"'),false);
console.log('room qualification rate removal passed');

const aiDuo={room:{name:'AI sparse fixture'},people:['A','B'],msgs:[]};
for(let d=0;d<330;d+=3){
  aiDuo.msgs.push({a:0,t:d*1440+600,type:'text',text:'미안했어 고생했어 속상해 어디 뒀어 건의할게 같이 만날까'});
  aiDuo.msgs.push({a:1,t:d*1440+601,type:'text',text:'잘게'});
}
const aiGroup={room:{name:'AI group fixture'},people:['A','B','C','D'],msgs:[]};
for(let d=0;d<110;d++)for(let a=1;a<4;a++){
  aiGroup.msgs.push({a:0,t:d*1440+600+a*2,type:'text',text:'우주감자 별빛감자'});
  aiGroup.msgs.push({a,t:d*1440+601+a*2,type:'text',text:'ㅋㅋㅋ 우주감자 별빛감자'});
}
const aiSplit={room:{name:'AI split fixture'},people:['A','B'],msgs:[]};
for(let d=0;d<40;d++)for(let j=0;j<3;j++)aiSplit.msgs.push({a:0,t:d*1440+600,type:'text',text:['오늘','학교에','갈게'][j]});
const aiSleep={room:{name:'AI sleep fixture'},people:['A','B'],msgs:[]};
for(let d=0;d<110;d++){
  aiSleep.msgs.push({a:0,t:d*1440+600,type:'text',text:'잘게'});
  aiSleep.msgs.push({a:1,t:d*1440+601,type:'text',text:'내일 뭐 할 거야?'});
}
const aiMeet={room:{name:'AI meeting fixture'},people:['A','B'],msgs:[]};
for(let d=0;d<110;d++){
  aiMeet.msgs.push({a:0,t:d*1440+600,type:'text',text:'내일 같이 만나자'});
  aiMeet.msgs.push({a:1,t:d*1440+601,type:'text',text:'그래'});
}
const aiTopic={room:{name:'AI longitudinal fixture'},people:['A','B'],msgs:[]};
for(let d=0;d<110;d++){
  aiTopic.msgs.push({a:0,t:d*1440+600,type:'text',text:'기록'});
  aiTopic.msgs.push({a:1,t:d*1440+601,type:'text',text:'응'});
}
const topics=['우주감자','별빛감자','무지개감자','은하수감자','초록색감자','보라색감자','노을빛감자','봄바람감자','겨울바다감자','여름하늘감자'];
for(let j=0;j<topics.length;j++){
  aiTopic.msgs.push({a:0,t:j*1440+620,type:'text',text:topics[j]+' 보낼게'});
  aiTopic.msgs.push({a:0,t:(j+16)*1440+620,type:'text',text:topics[j]+' 보냈어'});
  aiTopic.msgs.push({a:0,t:(j+32)*1440+620,type:'text',text:topics[j]+' 미결 논의'});
}
aiTopic.msgs.sort((a,b)=>a.t-b.t);
const aiCheck=(id,chat,choose=()=> 'yes',verified=false)=>{
  const plan=E.aiRulePlan(chat,id),cases=plan.cases.filter(c=>c.available);
  const decisions=cases.map(c=>({id:c.id,label:choose(c)}));
  const result=E.aiRuleEval(chat,ctx.window.SPEC,id,decisions,verified?cases.map(c=>c.id):[]);
  assert.equal(plan.applicable,true,id+' applicable');
  assert.equal(cases.length>0,true,id+' candidate frame');
  assert.equal(result.evals.some(e=>e.pass),true,id+' positive fixture');
  assert.equal(E.aiRuleEval(chat,ctx.window.SPEC,id,[]).evals.some(e=>e.pass),false,id+' no evidence');
  return {plan,result,decisions};
};
const aiPasses=[];
function verifyRule(id,chat,choose,verified){aiCheck(id,chat,choose,verified);aiPasses.push(id);}
for(const id of ['R009','R036','R058','R061','R090'])verifyRule(id,aiGroup);
verifyRule('R070',aiGroup,c=>c.laugh?'yes':'no');
verifyRule('R100',{...aiGroup,msgs:aiGroup.msgs.map(m=>({...m,text:m.a===0?'질문에 답해 줄래?':'ㅋㅋㅋ'}))},c=>c.laughOnly?'yes':'no');
verifyRule('R073',aiGroup);
verifyRule('R012',aiSplit);
for(const id of ['R028','R029','R031','R033','R055','R019','R030','R032','R048','R054','R077','R104','R105','R109','R110','R086'])verifyRule(id,aiDuo);
for(const id of ['R017','R018'])verifyRule(id,aiDuo);
for(const id of ['R046','R053'])verifyRule(id,aiDuo,c=>c.hasResponse?'yes':'na');
verifyRule('R047',aiDuo,c=>c.hasRestart?'yes':'na');
verifyRule('R107',aiSleep);
verifyRule('R111',aiMeet,c=>c.subject===0?'yes':'na');
verifyRule('R059',aiTopic);
verifyRule('R060',aiTopic);
verifyRule('R087',aiTopic);
verifyRule('R074',aiTopic,()=> 'yes',true);
assert.equal(new Set(aiPasses).size,E.AI_V2_RULES.length);
const rankPlan=E.aiRulePlan(aiGroup,'R009');
const rankDecisions=rankPlan.cases.filter(c=>c.available).map(c=>({id:c.id,label:'yes'}));
assert.equal(E.aiRuleEval(aiGroup,ctx.window.SPEC,'R009',rankDecisions.slice(1)).evals.some(e=>e.pass),false);
const ratioPlan=E.aiRulePlan(aiGroup,'R070');
const ratioDecisions=ratioPlan.cases.filter(c=>c.available).map(c=>({id:c.id,label:c.laugh?'yes':'no'}));
assert.equal(E.aiRuleEval(aiGroup,ctx.window.SPEC,'R070',ratioDecisions.slice(1)).evals.some(e=>e.pass),false);
const dictPlan=E.aiRulePlan(aiTopic,'R074');
assert.equal(E.aiRuleEval(aiTopic,ctx.window.SPEC,'R074',dictPlan.cases.filter(c=>c.available).map(c=>({id:c.id,label:'yes'}))).evals.some(e=>e.pass),false);
const pairPlan=E.aiRulePlan(aiGroup,'R036'),pairDecisions=pairPlan.cases.filter(c=>c.available).map(c=>({id:c.id,label:'yes'}));
const pairResult=E.run(aiGroup,ctx.window.SPEC,ctx.window.TD,{serials:{},counter:0},{ai:{decisions:{R036:pairDecisions}}});
assert.equal(pairResult.shared.some(c=>c.main.s.id==='R036'&&c.main.target.startsWith('pair:')),true);
assert.equal(pairResult.pending.AI.includes('R036'),false);
const rulePage=E.aiRulePage(aiGroup,'R036',0,60);
assert.equal(rulePage.groups.length,60);assert.equal(rulePage.groups.every(g=>Object.keys(g).sort().join(',')==='id,kind,messages,person,rule'),true);
assert.equal(E.aiRulePage(aiGroup,'R036',60,60).groups.some(g=>rulePage.groups.some(x=>x.id===g.id)),false);
assert.equal(JSON.stringify(E.snapshot(pairResult,E.statsCards(aiGroup))).includes('"decisions"'),false);
console.log('AI v2 rule fixtures: '+aiPasses.length+' rules passed');


// HTML is inert, chronological and supports both known Meta layout families.
const metaBlock=(sender,date,body)=>'<div class="_a6-g"><div class="_a6-h _a6-i">'+sender+'</div><div class="_a6-p">'+body+'</div><div class="_a6-o"><div class="_a72d">'+date+'</div></div></div>';
const metaPage=(title,body)=>'<!DOCTYPE html><html><head><title>'+title+'</title><style>.x{color:red}</style></head><body>'+body+'</body></html>';
const meta1=metaPage('우리 &amp; 방',metaBlock('나','Jan 2, 2026 9:01:10am','<a href="photos/1.jpg"><img src="photos/1.jpg"></a><img src="photos/2.jpg">')+metaBlock('가','Jan 2, 2026 9:00:55am','<div>안녕 &amp; &#x1f600;<br>두번째 줄</div><script>bad()</script>'));
const meta2=metaPage('우리 &amp; 방',metaBlock('나','2026년 1월 2일 오전 9:00:05','먼저')+metaBlock('가','Dec 31, 2025 11:59:59pm','과거'));
const metaChat=P.parse([{name:'message_1.html',text:meta1},{name:'message_2.html',text:meta2}],'auto');
assert.equal(metaChat.room.name,'우리 & 방');
assert.equal(metaChat.room.firstMessage.text,'과거');
assert.equal(metaChat.msgs.length,3);
assert.equal(metaChat.msgs[0].text,'먼저');
assert.equal(metaChat.msgs[1].text,'안녕 & 😀\n두번째 줄');
assert.equal(metaChat.msgs[2].photoCount,2);
assert.equal(metaChat.msgs[2].type,'photo');
const newMetaBlock=(sender,date,body)=>'<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><h2 class="_3-95 _2pim _a6-h _a6-i">'+sender+'</h2><div class="_3-95 _a6-p">'+body+'</div><div class="_3-94 _a6-o">'+date+'</div></div>';
const notice='<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"> <h2 class="_a6-h">일부 메시지를 볼 수 없습니다.</h2> </div>';
const directDate=newMetaBlock('가','Jan 2, 2026 9:00:55 am','나중에');
const directDate2=newMetaBlock('나','Jan 2, 2026 9:00:10 am','먼저');
const directChat=P.parse(mk(metaPage('합성 방',notice+directDate+directDate2+notice),'message_1.html'),'instagram');
assert.deepEqual(directChat.msgs.map(m=>m.text),['먼저','나중에']);
assert.equal(directChat.room.firstMessage.text,'먼저');
assert.equal(P.parse(mk(metaPage('합성 방',directDate+directDate2+
  newMetaBlock('가','invalid timestamp','읽어야 하는 메시지')),'message_1.html'),'instagram').msgs.length,2);
assert.throws(()=>P.parse(mk(metaPage('합성 방',directDate+
  newMetaBlock('가','invalid timestamp','x')+newMetaBlock('나','invalid timestamp','y')),'message_1.html'),'instagram'),/구조 또는 날짜/);
const legacyBlock=(sender,date,body)=>'<div class="pam _3-95 _2pi0 _2lej uiBoxWhite noborder"><div class="_3-96 _2pio _2lek _2lel">'+sender+'</div><div class="_3-96 _2let">'+body+'</div><div class="_3-94 _2lem">'+date+'</div></div>';
const legacy=P.parse(mk(metaPage('Legacy',legacyBlock('A','2 January 2026, 9:00 AM','<div>문자</div>')+legacyBlock('B','2 January 2026, 9:01 AM','<img src="stickers/abc.webp">')),'message_1.html'),'instagram');
assert.equal(legacy.msgs[1].type,'emoticon');
const asset=P.parse(mk(metaPage('Media',metaBlock('A','Jan 2, 2026 9:00 am','<a href="https://example.org/photos/1">link</a>')+metaBlock('B','Jan 2, 2026 9:01 am','<video src="videos/1.mp4"></video>')),'message_1.html'),'instagram');
assert.equal(asset.msgs[0].type,'text');assert.equal(asset.msgs[1].photoCount,0);assert.equal(asset.msgs[1].type,'photo');
assert.throws(()=>P.parse(mk('<html><p>unrelated</p></html>','message_1.html'),'instagram'));
assert.throws(()=>P.parse([{name:'message_1.html',text:meta1},{name:'message_2.html',text:metaPage('Other room',metaBlock('A','Jan 2, 2026 9:00am','x'))}],'instagram'));
assert.throws(()=>P.parse([{name:'message_1.html',text:meta1},{name:'message_1.html',text:meta2}],'instagram'));
assert.throws(()=>P.parse([{name:'message_1.html',text:meta1},{name:'message_2.json',text:'{}'}],'instagram'));
assert.throws(()=>P.parse(mk(meta1,'message_1.html'),'kakao'));
console.log('Instagram HTML parser fixtures passed');

/* 카카오톡 방 이름 */
const kBody='2026년 1월 2일 오전 9:00, 가 : 안녕\n2026년 1월 2일 오전 9:01, 나 : 반가워\n';
const kRoom=(text,name)=>P.parse(mk(text,name),'kakao').room.name;
assert.equal(kRoom('﻿지우 님과 카카오톡 대화\n저장한 날짜 : 2026-01-03 10:00:00\n\n'+kBody),'지우');
assert.equal(kRoom('야식 원정대 6 님과 카카오톡 대화\n저장한 날짜 : 2026년 1월 3일 오전 10:00\n\n'+kBody,'KakaoTalk_20260103_1000_12_345_group.txt'),'야식 원정대');
assert.equal(kRoom('방 2 님과 카카오톡 대화\n'+kBody),'방 2');
assert.equal(kRoom('가, 나, 다, 라 님과 카카오톡 대화\n'+kBody),'가, 나 외 2명');
assert.equal(kRoom('KakaoTalk Chats with Jiwoo\nDate Saved : 2026-01-03 10:00:00\n\n'+kBody),'Jiwoo');
assert.equal(kRoom(kBody,'KakaoTalk_20260102_0930_12_345_group.txt'),'가 · 나');
assert.equal(kRoom(kBody,'Talk_2026.1.2 09:30-1.txt'),'가 · 나');
assert.equal(kRoom(kBody,'대학 동기.txt'),'대학 동기');
assert.equal(kRoom(kBody+'2026년 1월 2일 오전 9:02, 다 : 나도\n','KakaoTalk_Chats_2026-01-03_10.00.00.txt'),'가, 나 외 1명');
assert.equal(kRoom('Date,User,Message\n2026-01-02 09:00:00,가,안녕\n2026-01-02 09:01:00,나,반가워','KakaoTalk_Chat_우리 가족_2026-01-03-10-00-00.csv'),'우리 가족');
assert.equal(P.kakaoFileName('KakaoTalk_Chat_야식 원정대.txt'),'야식 원정대');
console.log('KakaoTalk room name fixtures passed');

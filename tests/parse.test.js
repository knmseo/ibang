const assert=require('node:assert/strict'),P=require('../assets/js/parse/parse.js'),E=require('../assets/js/engine/engine.js');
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
/* 날짜 순서 자동 판별 (왓츠앱 '1/2/26' 꼴, Hans 12-23): 날이 바뀔 때 바뀌는 자리가 '일'. 고르는 칸 없이 파일에서 알아냄 */
{
 const wa=(dates,line=(d,i)=>d+', 9:0'+(i%10)+' - '+(i%2?'나':'가')+': 안녕')=>[{name:'WhatsApp Chat.txt',text:dates.map(line).join('\n')}];
 const days=chat=>chat.msgs.map(m=>{const d=new Date(Date.UTC(2026,0,1)+m.t*60000);return (d.getUTCMonth()+1)+'-'+d.getUTCDate();}).join(' ');
 const year=(fmt)=>Array.from({length:40},(_,i)=>{const d=new Date(Date.UTC(2026,0,1+i*9));return fmt(d.getUTCDate(),d.getUTCMonth()+1);});
 const cases=[
  [['1/2/26','2/2/26','3/2/26'],'2-1 2-2 2-3'],          /* 1/2 다음이 2/2 → 일/월 */
  [['1/2/26','1/3/26','1/4/26'],'1-2 1-3 1-4'],          /* 1/2 다음이 1/3 → 월/일 */
  [['31/1/26','1/2/26'],'1-31 2-1'],[['1/31/26','2/1/26'],'1-31 2-1'], /* 달이 넘어가 둘 다 바뀌어도 12 넘는 자리로 가림 */
  [['02/01/2026','03/01/2026'],'1-2 1-3'],[['01/02/2026','01/03/2026'],'1-2 1-3'],
  [['26/1/2','26/1/3','26/1/4'],'1-2 1-3 1-4'],[['2026/01/02','2026/01/03'],'1-2 1-3'], /* 년이 앞 */
  [['02.01.26','03.01.26'],'1-2 1-3'],
  [['5/6/26','5/6/26'],'6-5 6-5'],[['12/25/26','12/25/26'],'12-25 12-25'], /* 날짜가 하나뿐: 기본 일/월, 12 넘는 수가 있으면 그 자리가 일 */
  [year((d,m)=>m+'/'+d+'/26'),year((d,m)=>m+'-'+d).join(' ')],[year((d,m)=>d+'/'+m+'/26'),year((d,m)=>m+'-'+d).join(' ')]
 ];
 for(const [dates,want] of cases)assert.equal(days(P.parse(wa(dates))),want,dates.slice(0,3).join(' → '));
 assert.equal(days(P.parse(wa(['1/2/26','1/3/26'],(d,i)=>'['+d+', 9:0'+i+':00 AM] '+(i%2?'나':'가')+': 안녕'))),'1-2 1-3');
 assert.equal(days(P.parse(wa(['1/2/26','1/3/26']),'whatsapp','dmy')),'2-1 3-1'); /* 순서를 직접 주면 그대로 */
 assert.equal(P.dateOrder([]),'dmy');
}
for(const [format,files] of examples){
 const chat=P.parse(files,format,'dmy');assert.equal(chat.people.length,2);assert.equal(chat.msgs.length,2);
 assert.equal(chat.msgs[1].type,'photo');assert.equal(chat.msgs[1].t-chat.msgs[0].t,1);
 assert.ok(E.statsCards(chat).length>3); /* 숫자가 있으면 모두 보여 줌 */
}
for(const k of ['group','duo']){const c=E.gen(E.ROOMS[k]);const cards=E.statsCards(c);assert.ok(cards.length>=8);assert.equal(cards[2].total,c.msgs.length);}
assert.throws(()=>P.parse(mk('garbage'),'kakao'));
console.log('parser/statistics fixtures passed');

const empty=P.parse(mk('2026년 1월 2일 금요일\n[가] [오전 9:00] 안녕\n[나] [오전 9:00] 안녕'),'auto');
const emptyCards=E.statsCards(empty);assert.equal(emptyCards[0].kind,'opening');assert.equal(emptyCards[2].total,2);
const m=[];for(let i=0;i<24;i++){const t=i*1440+480;m.push({a:0,t,type:'text',text:'안녕'},{a:1,t:t+1,type:'text',text:'안녕'},{a:0,t:t+20,type:'text',text:'안녕'},{a:1,t:t+380,type:'text',text:'안녕'});}
const metrics=E.compute({room:{name:'test'},people:['A','B'],msgs:m}).M;
assert.equal(metrics[1].longReply,24);
assert.equal(metrics[0].longReply,0);
console.log('empty-card and R103 fixtures passed');

const ctx= {window:{}};require('vm').runInNewContext(require('fs').readFileSync(__dirname+'/../assets/js/engine/data.js','utf8'),ctx);
const ledger={serials:{},counter:0},original=E.gen(E.ROOMS.duo),result=E.runRecap(original,ctx.window.TD,ledger),snap=E.snapshot(result,E.statsCards(original));
assert.equal(snap.result.chat.msgs.length,2);assert.equal(Object.hasOwn(snap.result.chat.msgs[0],'text'),false);assert.equal(Object.hasOwn(snap.result.c,'M'),false);assert.equal(typeof snap.result.battle.rounds[0].showA,'string');
{ /* 파서가 따로 기억한 첫 메시지(이름만, 번호 없음)가 목록의 같은 메시지와 두 번 나오지 않음 */
  const chat=E.gen(E.ROOMS.duo),f=chat.msgs.find(m=>m.type==='text');chat.room.firstMessage={t:f.t,name:chat.people[f.a],type:'text',text:f.text};
  const ms=E.statsCards(chat).find(c=>c.kind==='opening').messages,keys=ms.map(m=>m.who+m.at+m.text);
  assert.equal(new Set(keys).size,keys.length);
  /* 말투 지도 · 3D 좌표는 저장해 두어 다시 열어도 보임 */
  const sm=E.snapshot(E.runRecap(chat,ctx.window.TD,{serials:{},counter:0}),E.statsCards(chat)).cards.find(c=>c.kind==='styleMatch');
  if(sm)assert.ok(sm.map&&sm.map.people.some(p=>p.pts3&&p.pts3.some(Boolean)));
}
console.log('raw-free snapshot fixtures passed');

const adaptiveMsgs=[];
for(let i=0;i<120;i++)adaptiveMsgs.push({a:i%3,t:600+i,type:'text',text:i<6?'축하해':'ㅋㅋㅋㅋ 테스트 https://example.org @나 hello'});
const adaptive={room:{name:'테스트'},people:['가','나','다'],msgs:adaptiveMsgs};
const candidates=E.statCandidates(adaptive),kinds=candidates.pool.map(c=>c.kind);
assert.equal(candidates.fixed.map(c=>c.kind).join(','),'opening,peakPeriod,total');
assert.equal(kinds.includes('photos'),false);assert.equal(kinds.includes('percentile'),false);
assert.equal(kinds.includes('echo'),false);assert.equal(kinds.includes('shortLong'),false); /* 12-23 뺌 */assert.equal(kinds.includes('domain'),false);assert.equal(kinds.includes('tagged'),true);
assert.ok(E.statsCards(adaptive).length>=8);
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
console.log('spacing and weekday fixtures passed');

const complete=E.monthComparisons({1:100,2:100,3:100,4:150,5:150,6:150,7:50,8:50,9:50},0,272);
assert.equal(complete.full.length,9);assert.equal(complete.growth.growth,50);assert.equal(complete.year.growth,-50);assert.equal(Math.round(complete.drop.growth),-67);
assert.equal(E.monthComparisons({1:100},1,30).full.length,0);
assert.equal(E.monthComparisons({4:100,5:100,6:100},0,180).growth,null);
const repeat=[];for(let d=0;d<8;d++){for(let j=0;j<15;j++)repeat.push({a:0,t:d*1440+Math.floor(j/3)*3,type:'text',text:j%3===0?'안녕!':'안녕'});repeat.push({a:1,t:d*1440+60,type:'text',text:'> 인용'});}
repeat.push({a:0,t:16*1440,type:'text',text:'돌아옴'});
const rc={room:{name:'반복'},people:['가','나'],msgs:repeat};
assert.equal(E.spamCounts(rc)[0],40);
console.log('repeat fixtures passed');
console.log('remaining DATA fixtures passed');

const invited=P.parse(mk('2025년 12월 1일 오전 9:00, 가님이 나님을 초대했습니다.\n2025년 12월 1일 오전 9:01, 나 : 첫 인사\n2026년 1월 2일 오전 9:00, 가 : 안녕\n2026년 1월 2일 오전 9:01, 나 : 반가워'),'kakao');
assert.equal(invited.room.firstMessage.text,'첫 인사');assert.equal(Object.hasOwn(E.statsCards(invited)[0],'excerpt'),false);
assert.equal(E.statsCards(invited)[0].day,'2025. 12. 1.');
assert.equal(E.statsCards(invited)[0].firstName,'나');
const invitedCSV=P.parse(mk('Date,User,Message\n2026-01-02 09:00:00,가,가님이 나님을 초대했습니다.\n2026-01-02 09:01:00,나,안녕\n2026-01-02 09:02:00,가,반가워','chat.csv'),'kakao');
assert.equal(invitedCSV.room.firstMessage.text,'안녕');assert.equal(E.statsCards(invitedCSV)[0].firstName,'나');assert.equal(invitedCSV.msgs.length,2);
const invitedSimple=P.parse(mk('2026년 1월 2일 금요일\n[가] [오전 9:00] 초대\n[나] [오전 9:01] 첫 인사\n[가] [오전 9:02] 안녕'),'kakao');
assert.equal(invitedSimple.room.firstMessage.text,'첫 인사');assert.equal(E.statsCards(invitedSimple)[0].firstName,'나');
console.log('invitation and emoticon exclusion fixtures passed');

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
const averageResult=E.runRecap(averageChat,ctx.window.TD,{serials:{},counter:0});
const averageRound=averageResult.battle.rounds.find(r=>r.k==='reply');
assert.equal(averageRound.a,219/20);assert.equal(averageRound.b,5);assert.equal(averageRound.res,'B');
assert.equal(averageRound.show(averageRound.a),'11분');
const averageSaved=E.snapshot(averageResult,E.statsCards(averageChat));
assert.equal(averageSaved.version,E.SNAPSHOT_VERSION);assert.equal(averageSaved.result.battle.rounds.find(r=>r.k==='reply').showA,'11분');
assert.equal(E.runRecap(shortReplyChat,ctx.window.TD,{serials:{},counter:0}).battle.rounds.find(r=>r.k==='reply').res,'skip');
console.log('1:1 arithmetic mean fixtures passed');

const shortFixture={room:{name:'단답 비율'},people:['가','나'],msgs:[]};
for(let d=0;d<3;d++)for(let a=0;a<2;a++)for(let j=0;j<50;j++){
 const text=j<(a?10:25)?'가 나 다 라 마':j<(a?30:35)?'가'.repeat(60):'가'.repeat(6);
 shortFixture.msgs.push({a,t:d*1440+a*60+j,type:'text',text});
}
shortFixture.msgs.push({a:0,t:3*1440,type:'photo',photoCount:1},{a:1,t:3*1440+1,type:'emoticon'});
const shortResult=E.runRecap(shortFixture,ctx.window.TD,{serials:{},counter:0});
const shortRound=shortResult.battle.rounds.find(r=>r.k==='long');
assert.equal(shortRound.shortA,50);assert.equal(shortRound.shortB,20);
assert.equal(shortRound.a,20);assert.equal(shortRound.b,40);assert.equal(shortRound.res,'B');
const shortSnap=E.snapshot(shortResult,E.statsCards(shortFixture));
assert.equal(shortSnap.result.battle.rounds.find(r=>r.k==='long').shortA,50);
assert.equal(shortSnap.result.battle.rounds.find(r=>r.k==='long').shortB,20);
const privacyCards=E.statCandidates(adaptive);
/* 단골 단어는 카드에 보임(공유는 본인 선택, Hans 결정). 저장되는 스냅숏에서는 빠짐 */
for(const c of privacyCards.fixed.concat(privacyCards.pool))for(const k of ['excerpt','domain'])assert.equal(Object.hasOwn(c,k),false);
for(const k of ['word','drip'])assert.equal(privacyCards.pool.some(c=>c.kind===k),true);
const privacySnap=E.snapshot(shortResult,[{kind:'opening',excerpt:'PRIVATE_EXCERPT'},{kind:'word',word:'PRIVATE_WORD',count:12,words:[{name:'가',word:'PRIVATE_W2',count:3}]}]);
assert.equal(JSON.stringify(privacySnap.cards).includes('PRIVATE_'),false);
assert.equal(privacySnap.cards[1].count,12);
console.log('Claude handoff: short ratios and aggregate-only statistics passed');

const runsChat={room:{name:'연속 기록'},people:['가','나','다'],msgs:[]};
const observed=[0,1,2,5,6,7,8,9,10,11,12,40,41,56,63,70,77,84,91,98,105,112];
for(const day of observed)for(let j=0;j<10;j++)runsChat.msgs.push({a:0,t:day*1440+600+j,type:'text',text:'가 나 다'});
runsChat.msgs.push({a:1,t:112*1440+700,type:'photo',photoCount:1});
assert.equal(JSON.stringify(E.compute(runsChat).room.dayRuns),JSON.stringify([[0,3],[5,8],[40,2],[56,1],[63,1],[70,1],[77,1],[84,1],[91,1],[98,1],[105,1],[112,1]]));
const runsCards=E.statsCards(runsChat),peakRun=runsCards.find(c=>c.kind==='peakPeriod');
assert.equal(peakRun.monthlyChars.length,12);
assert.equal(JSON.stringify(peakRun.monthlyChars),JSON.stringify([330,90,120,120,0,0,0,0,0,0,0,0]));
assert.equal(peakRun.monthlyChars.reduce((a,b)=>a+b,0),peakRun.totalChars);
const runsSnap=E.snapshot(E.runRecap(runsChat,ctx.window.TD,{serials:{},counter:0}),runsCards);
assert.equal(runsSnap.version,E.SNAPSHOT_VERSION);
assert.equal(JSON.stringify(runsSnap.cards.find(c=>c.kind==='peakPeriod').monthlyChars),JSON.stringify(peakRun.monthlyChars));
console.log('day runs and monthly character aggregates passed');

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
// 한국어 설정 Instagram: '12월 19, 2026 5:32 오전'
const koChat=P.parse(mk(metaPage('합성 방',newMetaBlock('가','12월 19, 2026 5:32 오전','둘째')+newMetaBlock('나','12월 19, 2026 12:53 오전','첫째')),'TalkFile_message_.html'),'instagram');
assert.deepEqual(koChat.msgs.map(m=>m.text),['첫째','둘째']);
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

/* 최고의 순간은 뺌(12-23): 결과에 장면이 없고, 시상식 숫자와 칭호 인용(기기 안)만 남음 */
{
 const db={serials:{},counter:0},chat=E.gen(E.ROOMS.group),res=E.runRecap(chat,ctx.window.TD,db,{withQuotes:true}),pp=E.issuePeople(res,ctx.window.TD,db);
 assert.equal(res.evals.length,0);assert.ok(res.people.every(p=>!p.evals.length));
 assert.equal(pp.people.length,res.people.filter(p=>p.msgs>0).length);
 assert.ok(res.awards&&res.quotes&&res.quotes._awards,'시상식 인용은 기기 안 인용에');
 assert.equal(typeof E.issueMoments,'undefined');
 const room=E.statsCards(chat).find(c=>c.kind==='roomName');assert.deepEqual(room.members,chat.people);
 assert.ok(E.STATS.order.length>=20&&!('thresholds' in E.STATS));
 console.log('no best moments, people and stat switches passed');
}

/* 복잡한 통계: 답을 아는 합성 대화 */
{
 const msgs=[];const at=(d,h,m)=>d*1440+h*60+m;
 for(let d=0;d<40;d++){
  for(let k=0;k<20;k++)msgs.push({a:k%2,t:at(d,10,k*2),type:'text',text:k%2?'응 그래':'오늘 뭐해'}); /* 매일 A가 대화를 엶 */
  if(d%7===5){msgs.push({a:0,t:at(d,14,0),type:'text',text:'어디야?'},{a:1,t:at(d,14,8),type:'text',text:'거의 다 왔어 도착'},{a:0,t:at(d,22,30),type:'text',text:'잘 들어가'});}
  else{for(let k=0;k<12;k++)msgs.push({a:(k+1)%2,t:at(d,14,k*5),type:'text',text:'ㅋㅋ 그치'});for(let k=0;k<10;k++)msgs.push({a:k%2,t:at(d,20,k*4),type:'text',text:'밥 먹었어'});}
  if(d>=12&&d%2===0)for(let k=0;k<3;k++)msgs.push({a:k%2,t:at(d,23,k),type:'text',text:'구름콕'});
 }
 msgs.push({a:1,t:at(1,21,0),type:'text',text:'민수씨 안녕하세요'},{a:1,t:at(2,21,0),type:'text',text:'민수씨 뭐해요'},{a:1,t:at(3,21,0),type:'text',text:'민수씨 밥 먹었어요'},
  {a:1,t:at(36,21,0),type:'text',text:'민수야 뭐해'},{a:1,t:at(37,21,0),type:'text',text:'민수야 밥 먹자'},{a:1,t:at(38,21,0),type:'text',text:'민수야 자?'});
 msgs.sort((x,y)=>x.t-y.t);
 const chat={room:{name:'합성 방'},people:['김민수','지영'],msgs},cards=E.statsCards(chat),get=k=>cards.find(c=>c.kind===k);
 assert.equal(get('initiative').people[0].name,'김민수');
 const meet=get('meetups');assert.equal(meet.count,5);assert.equal(meet.estimated,true);
 /* 12-21: 호칭 변화 카드는 꺼 둠 (STATS.on.callNames=false) */
 assert.equal(get('callNames'),undefined);
 assert.equal(get('memes').memes[0].word,'구름콕');
 assert.ok(get('milestone').next&&get('milestone').books.length>=5);
 assert.ok(get('styleMatch')&&get('mood'));
 const snap=E.snapshot(E.runRecap(chat,ctx.window.TD,{serials:{},counter:0}),cards);
 assert.equal(JSON.stringify(snap.cards).includes('구름콕'),false);assert.equal(JSON.stringify(snap.cards).includes('민수야'),false);
 { /* 낱말 신조어가 앞부분에서 잘리지 않음(과메 → 과메기) */
  const words=['오늘 뭐해','밥 먹자','그래','좋아','ㅋㅋ','어디야','집이야','알겠어'],msgs=[];let t=0;
  for(let i=0;i<3000;i++){t+=37;let text=words[i%words.length];if(i>900&&i%17===0)text=['과메기','과메기가','과메기 먹자','과메기는'][i%4];msgs.push({t,a:i%3,type:'text',text});}
  const mm=E.statsCards({room:{name:'r',app:'kakao'},people:['가','나','다'],msgs}).find(c=>c.kind==='memes');
  assert.equal(mm.memes[0].word,'과메기');
}
console.log('complex statistics (initiative, meetups, call names, memes, milestones) passed');
}

/* 유행어: 여러 낱말 묶기(분위기가 좋아 · 분위기는 좋아 · 분좋) + 누구나 쓰는 말(사랑해) 빼기 */
{
 const msgs=[];const at=(d,h,m)=>d*1440+h*60+m;
 for(let d=0;d<60;d++)for(let k=0;k<30;k++)msgs.push({a:k%3,t:at(d,10,k),type:'text',text:['오늘 뭐해','사랑해','점심 뭐 먹지'][k%3]});
 const forms=['분위기가 좋아','분위기는 좋아','분좋','분위기 좋아'];
 for(let d=30;d<50;d++)for(let k=0;k<2;k++)msgs.push({a:(d+k)%3,t:at(d,20,k),type:'text',text:forms[(d+k)%4]});
 msgs.sort((a,b)=>a.t-b.t);
 const mm=E.statsCards({room:{name:'r'},people:['가나다','라마바','사아자'],msgs}).find(c=>c.kind==='memes').memes;
 assert.equal(mm.length,1);assert.equal(mm[0].count,40);
 assert.deepEqual([mm[0].word,...mm[0].variants].sort(),forms.slice().sort());
 assert.ok(!mm.some(m=>/사랑해|오늘 뭐해/.test(m.word)));
 console.log('multi-word catchphrases and everyday-word filter passed');
}
{ /* 인스타그램 알림 줄: 공유는 글 없이 하나로, 좋아요 · 반응은 뺌 */
  const ms=[];const base=Date.UTC(2026,2,1,3);
  const add=(s,c,k)=>ms.push({sender_name:s,timestamp_ms:base+k*60000,content:c});
  for(let k=0;k<12;k++){add('가',k%3?'오늘 뭐함':'가 sent an attachment.',k*2);add('나',k%4?'ㅋㅋ 몰라':'나 liked a message',k*2+1);}
  add('나','나 reacted ❤ to a message',40);
  const chat=P.parse([{name:'message_1.json',text:JSON.stringify({participants:[{name:'가'},{name:'나'}],title:'테스트',messages:ms})}],'instagram');
  assert.equal(chat.msgs.filter(m=>m.type==='text'&&/sent an attachment|liked a message|reacted/.test(m.text)).length,0);
  assert.equal(chat.msgs.filter(m=>m.type==='photo').length,4);
  console.log('instagram notice-line fixtures passed');
}

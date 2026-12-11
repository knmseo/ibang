const assert=require('node:assert/strict');
const fs=require('node:fs');
const Engine=require('./engine');
const {issuanceRecords}=require('./issuance');
global.window={};require('./data');
const {SPEC,TD}=window;delete global.window;

function browserPools(){
 const vm=require('node:vm'),local=new Map([['ibang-sim-db',JSON.stringify({serials:{old:9},counter:9})]]);
 const location=new URL('https://knmseo.github.io/ibang/');
 const env={location,localStorage:{getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v)}};
 env.window=env;
 vm.runInNewContext(fs.readFileSync(__dirname+'/common.js','utf8'),env);
 const IB=env.window.IB;
 assert.equal(IB.issuancePool('group','live'),'test');
 assert.equal(IB.issuancePool('upload',undefined),'test');
 assert.equal(IB.issuancePool('upload','live'),'live');
 assert.equal(IB.loadDB('test').counter,9);
 assert.equal(IB.loadDB('live').counter,38411);
 IB.saveDB({serials:{sample:10},counter:10},'test');
 assert.equal(IB.loadDB('live').counter,38411);
 IB.saveDB({serials:{real:38412},counter:38412},'live');
 assert.equal(IB.loadDB('test').counter,10);
 location.href='https://preview.invalid/ibang/';
 assert.equal(IB.issuancePool('upload','live'),'test');
 assert.equal(IB.loadDB('live').counter,10);
 assert.equal(local.get('ibang-sim-db'),JSON.stringify({serials:{old:9},counter:9}));
 console.log('Browser issuance pools isolate demos, legacy data and preview builds');
}

function roomRecipientPolicy(){
 const alcohol=SPEC.R082,issuer=alcohol.issuers;
 const chatFor=(aCounts,bCounts)=>{
  const chat={room:{name:'방 대표 표본'},people:['가|별명','나','다','라','메시지 없는 사람'],msgs:[]};
  for(let day=0;day<aCounts.length;day++){
   for(let i=0;i<54;i++){
    const a=i%3,counts=[aCounts[day],bCounts[day],day===0?15:0];
    chat.msgs.push({a,t:day*1440+600+i,type:'text',text:Math.floor(i/3)<counts[a]?'맥주':'기록'});
   }
  }
  chat.msgs.push({a:3,t:aCounts.length*1440,type:'photo'});
  return chat;
 };
 const a=[2,2,2,2,2,1],b=[3,2,2,2,2,0],more=[3,3,3,3,3,3];
 const run=(chat,db={serials:{},counter:0},rules={R082:alcohol})=>Engine.run(chat,rules,TD,db);
 const automatic=r=>r.people.filter(p=>p.automatic.some(c=>c.main.s.id==='R082')).map(p=>p.i);
 const db={serials:{},counter:0};
 const chat=chatFor(a,b),result=run(chat,db);
 assert.deepEqual(automatic(result),[0],'more mention days break a tie in message count');
 assert.deepEqual(automatic(run(chatFor(a,more))),[1],'message count is the primary rank');
 const interestChat=chatFor(a,[3,3,3,3,3,0]);
 for(const m of interestChat.msgs)if(m.text==='맥주')m.text='고양이 노래 강아지';
 const interests=run(interestChat,{serials:{},counter:0},{R027:SPEC.R027,R083:SPEC.R083,R084:SPEC.R084});
 const holder=(r,id)=>r.people.filter(p=>p.automatic.some(c=>c.main.s.id===id)).map(p=>p.i);
 assert.deepEqual(holder(interests,'R027'),[1]);
 assert.deepEqual(holder(interests,'R083'),[1]);
 assert.deepEqual(holder(interests,'R084'),[0],'dog interest ranks days ahead of count');
 const spelling=Engine.compute(chat);
 for(const [i,p] of spelling.M.entries()){p.checked=[80,100,0,0,0][i];p.typo=0;}
 const spellingResult=Engine.run(chat,{R066:SPEC.R066},TD,{serials:{},counter:0},{computed:spelling});
 assert.deepEqual(holder(spellingResult,'R066'),[1],'equal accuracy favors the larger spell-check sample');
 const starts={room:{name:'선톡 표본'},people:['가','나'],msgs:[]};
 for(let s=0;s<24;s++){
  const start=s*420;
  for(let i=0;i<20;i++)starts.msgs.push({a:(s+i)%2,t:start+i,type:'text',text:'기록'});
 }
 const startResult=run(starts,{serials:{},counter:0},{R078:SPEC.R078});
 assert.equal(startResult.evals.filter(e=>e.pass).length,2);
 assert.deepEqual(holder(startResult,'R078'),[],'two 50% shares cannot both claim exclusivity');
 starts.msgs[20].a=0;
 assert.deepEqual(holder(run(starts,{serials:{},counter:0},{R078:SPEC.R078}),'R078'),[0]);
 assert.equal(result.people[1].evals[0].pass,true);
 assert.match(result.people[1].evals[0].roomNote,/다른 참여자/);
 assert.equal(result.people[2].evals[0].pass,false,'the most mentions on one day cannot win');
 assert.equal(result.people[3].fallback.title,'대화 참여 인증서');
 assert.equal(result.people[4].fallback,null,'there is no participation certificate for a name without messages');
 assert.equal(result.people[1].fallback.title,'대화 참여 인증서');
 assert.deepEqual(automatic(run(chatFor(a,a))),[],'default to no room title on an exact evidence tie');
 assert.deepEqual(automatic(run(chatFor(a,more),db)),[0],'a prior recipient retains the title across reanalysis');
 assert.equal(Engine.issuerOptions(result,db).some(o=>o.issuer===issuer),false,'applications cannot give the title to a runner-up after automatic issuance');
 const firstSerial=result.people[0].rep.look.serial;
 assert.equal(run(chat,db).people[0].rep.look.serial,firstSerial);

 const legacy=Engine.snapshot(result,[]).result;
 for(const p of legacy.people)p.automatic=[];
 const applicationDB={serials:{},counter:0};
 assert.deepEqual(Engine.issuerOptions(legacy,applicationDB)[0].candidates,[{person:0,id:'R082'}]);
 const issued=Engine.applyIssuer(legacy,TD,applicationDB,issuer);
 assert.deepEqual(issued.map(card=>card.person),[0]);
 assert.equal(Engine.applyIssuer(legacy,TD,applicationDB,issuer)[0].look.serial,issued[0].look.serial);
 assert.deepEqual(automatic(run(chatFor(a,more),applicationDB)),[],'an already claimed title cannot switch to automatic issuance for someone else');

 const history={serials:{[result.fp+'|가|별명|R082']:1,[result.fp+'|나|R082|'+issuer]:2},counter:2};
 const rebuilt=run(chat,history);
 assert.deepEqual(automatic(rebuilt),[]);
 assert.equal(Engine.issuerOptions(rebuilt,history).length,0);
 assert.equal(Object.keys(history.serials).filter(k=>k.includes('|R082')).length,2,'duplicate historical issues are retained without new claims');
 const diagnosisOnly=run(chat,{serials:{},counter:0},{R113:SPEC.R113,R082:{...alcohol,type:'질병'}});
 assert.equal(diagnosisOnly.people[0].automatic[0].main.s.type,'질병');
 assert.equal(diagnosisOnly.people[0].fallback.title,'대화 참여 인증서');
 console.log('Exclusive room recipients, issuance history, and participation fallback passed');
}

function pairEvidence(){
 const db={serials:{},counter:0},rules={R037:SPEC.R037,R092:SPEC.R092};
 function run(messages){
  const chat={room:{name:'두 사람 표본'},people:['가','나'],msgs:messages};
  return Engine.run(chat,rules,TD,db).evals;
 }
 const one=(a,t)=>({a,t,type:'text',text:'기록'});
 const oneSpeakerMonths=Array.from({length:7},(_,i)=>one(0,i*31*1440));
 const bothSpeakerMonths=oneSpeakerMonths.flatMap(m=>[m,one(1,m.t+1)]);
 assert.equal(run([oneSpeakerMonths[0],one(1,1),...oneSpeakerMonths.slice(1)]).find(e=>e.s.id==='R037').pass,false);
 assert.equal(run(bothSpeakerMonths).find(e=>e.s.id==='R037').pass,true);
 const balanced=Array.from({length:100},(_,i)=>one(i<40?0:1,i));
 assert.equal(run(balanced.slice(1)).find(e=>e.s.id==='R092').pass,false);
 assert.equal(run(balanced).find(e=>e.s.id==='R092').pass,true);
 assert.equal(run(balanced.map((m,i)=>i===0?one(1,m.t):m)).find(e=>e.s.id==='R092').pass,false);
 console.log('Shared activity months and minimum pair evidence passed');
}

async function test(){
 browserPools();
 roomRecipientPolicy();
 pairEvidence();
 const db={serials:{},counter:0};
 const chat=Engine.gen(Engine.ROOMS.group),result=Engine.run(chat,SPEC,TD,db);
 const extra=Engine.applyIssuer(result,TD,db,Engine.issuerOptions(result,db)[0].issuer);
 const key=new Uint8Array(32).fill(1),base=await issuanceRecords(result,extra,key);
 assert.deepEqual(base,await issuanceRecords(Engine.run(chat,SPEC,TD,db),extra,key));
 assert.equal(new Set(base.map(r=>r.room_key)).size,1);
 assert.equal(new Set(base.map(r=>[r.room_key,r.subject_key,r.rule_id,r.issuer_key].join(' '))).size,base.length);
 assert.ok(base.some(r=>r.rule_id==='OBS'));
 for(const row of base){
  for(const field of ['room_key','subject_key','issuer_key'])assert.match(row[field],/^[0-9a-f]{64}$/);
  assert.equal(Object.keys(row).length,4);
 }
 const migrated=await issuanceRecords(result,extra,new Uint8Array(32).fill(2));
 assert.notEqual(base[0].room_key,migrated[0].room_key);
 await assert.rejects(issuanceRecords(result,extra,new Uint8Array(16)),/private/);
 await assert.rejects(issuanceRecords(Engine.snapshot(result,[]).result,[],key),/fresh local/);
 console.log('Private issuance key preparation, deduplication, applications and legacy snapshot guard passed');

 if(process.argv.includes('--sql')){
  const {PGlite}=require('@electric-sql/pglite'),pg=new PGlite();
  const query=async(sql,args)=>(await pg.query(sql,args)).rows;
  const record=items=>query('select * from public.ibang_record_issuance($1::jsonb)',[JSON.stringify(items)]);
  const recordTest=items=>query('select * from public.ibang_record_test_issuance($1::jsonb)',[JSON.stringify(items)]);
  const rarity=()=>query('select * from public.ibang_issuance_rarity()');
  try{
   await pg.exec('create role anon; create role authenticated; create role service_role bypassrls;');
   for(const name of ['20261211000100_backend_foundation.sql','20261211000400_global_issuance.sql','20261211000500_test_issuance.sql']){
    await pg.exec(fs.readFileSync(__dirname+'/supabase/migrations/'+name,'utf8'));
   }
   for(const role of ['anon','authenticated']){
    await pg.exec('set role '+role);
    await assert.rejects(record(base),{code:'42501'});
    await assert.rejects(recordTest(base),{code:'42501'});
    await assert.rejects(rarity(),{code:'42501'});
    await assert.rejects(query('select room_key from public.ibang_issuance'),{code:'42501'});
   }
   await pg.exec('set role service_role');
   const blank=await rarity();
   assert.equal(blank.length,120);
   assert.ok(blank.every(x=>x.rarity===null&&x.room_share===null&&x.issuance_share===null));
   const [item]=base,ruleA={...item,rule_id:'R010'},ruleB={...item,rule_id:'R012'};
   const otherRoom={...ruleA,room_key:'b'.repeat(64)};
   const otherPerson={...ruleA,subject_key:'c'.repeat(64)};
   const fallback={...ruleA,room_key:'d'.repeat(64),rule_id:'OBS'};
   const [testIssued]=await recordTest([ruleA,otherRoom]);
   assert.match(testIssued.serial,/^T-/);
   assert.deepEqual(await rarity(),blank);
   assert.deepEqual((await recordTest([ruleA]))[0],testIssued);
   const written=await record([ruleB,ruleA,otherRoom,otherPerson,fallback,ruleA]);
   assert.ok(written.some(row=>row.serial==='G-1'));
   assert.equal(new Set(written.map(x=>x.serial)).size,5);
   assert.equal(written[1].serial,written[5].serial);
   assert.deepEqual(await record([ruleB,ruleA]),written.slice(0,2));
   assert.ok(written.every(x=>/^G-[1-9]\d*$/.test(x.serial)));
   await assert.rejects(record([{...ruleA,rule_id:'R076'}]),{code:'22023'});
   await assert.rejects(record([{...ruleB,room_key:'e'.repeat(64)},{...ruleA,subject_key:'raw name'}]),{code:'22023'});
   const rows=await rarity(),byRule=id=>rows.find(r=>r.rule_id===id);
   assert.equal(Number(byRule('R010').issued_count),3);
   assert.equal(Number(byRule('R010').issuance_share),.75);
   assert.equal(Number(byRule('R010').room_share),1);
   assert.equal(Number(byRule('R012').rarity),.5);
   assert.equal(Number(byRule('R001').rarity),1);
   await recordTest([{...ruleA,room_key:'f'.repeat(64)}]);
   assert.deepEqual(await rarity(),rows);
   assert.ok(!rows.some(r=>r.rule_id==='R076'||r.rule_id==='OBS'));
   console.log('Global issuance SQL, stable serials, access controls and measured rarity passed');
  }finally{await pg.close();}
 }
}
test().catch(e=>{console.error(e);process.exitCode=1;});

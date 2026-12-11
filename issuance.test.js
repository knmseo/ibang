const assert=require('node:assert/strict');
const fs=require('node:fs');
const Engine=require('./engine');
const {issuanceRecords}=require('./issuance');
global.window={};require('./data');
const {SPEC,TD}=window;delete global.window;

async function test(){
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
  const rarity=()=>query('select * from public.ibang_issuance_rarity()');
  try{
   await pg.exec('create role anon; create role authenticated; create role service_role bypassrls;');
   for(const name of ['20261211000100_backend_foundation.sql','20261211000400_global_issuance.sql']){
    await pg.exec(fs.readFileSync(__dirname+'/supabase/migrations/'+name,'utf8'));
   }
   for(const role of ['anon','authenticated']){
    await pg.exec('set role '+role);
    await assert.rejects(record(base),{code:'42501'});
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
   const written=await record([ruleB,ruleA,otherRoom,otherPerson,fallback,ruleA]);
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
   assert.ok(!rows.some(r=>r.rule_id==='R076'||r.rule_id==='OBS'));
   console.log('Global issuance SQL, stable serials, access controls and measured rarity passed');
  }finally{await pg.close();}
 }
}
test().catch(e=>{console.error(e);process.exitCode=1;});

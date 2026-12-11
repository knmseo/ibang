const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const {report}=require('./unit-economics');

async function browserPlacements(){
 const receipts=[],scripts=[],storage=new Map();
 let onEntries,observed=[];
 const element=()=>({hidden:false,textContent:'fixture',dataset:{},style:{},replaceChildren(ad){this.ad=ad;}});
 const context={
  URL,crypto,document:{createElement:element,head:{append:s=>scripts.push(s)},visibilityState:'visible'},
  sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  fetch:async (_url,{body})=>{receipts.push(JSON.parse(body));return {ok:true};},
  IntersectionObserver:class{
   constructor(cb){onEntries=cb;}
   observe(slot){observed.push(slot);}
   unobserve(slot){observed=observed.filter(e=>e!==slot);}
  }
 };
 context.self=context;
 vm.runInNewContext(fs.readFileSync(__dirname+'/stats-monetization.js','utf8'),context);
 const ads=context.IBStatsMonetization,settings={adsenseClient:'ca-pub-1234567890123456',
  statsCardUnit:'11',bottomBannerUnit:'22',measureStarts:true,transitionVignette:true};
 const test=ads.create(settings,false),live=ads.create(settings,true);
 const card=element(),anotherCard=element(),banner=element();
 test.observe([card,anotherCard],banner);
 await test.recordStart('test-session');
 assert.equal(observed.length,0);
 assert.equal(receipts.length,0);
 assert.equal(scripts.length,0);
 assert.equal(test.transitionVignette,false);
 live.observe([card,anotherCard],banner);
 assert.equal(live.transitionVignette,true);
 assert.equal(scripts.length,1);
 assert.equal(observed.length,3);
 onEntries([{target:card,isIntersecting:true,intersectionRatio:.4}]);
 assert.equal(card.ad,undefined);
 onEntries([{target:card,isIntersecting:true,intersectionRatio:.7},{target:banner,isIntersecting:true,intersectionRatio:1}]);
 onEntries([{target:card,isIntersecting:true,intersectionRatio:1}]);
 assert.equal(context.adsbygoogle.length,2);
 assert.equal(card.ad.dataset.adSlot,'11');
 assert.equal(banner.ad.dataset.adSlot,'22');
 assert.equal(anotherCard.ad,undefined);
 await live.recordStart('raw-session-id');
 await live.recordStart('raw-session-id');
 assert.equal(receipts.length,1);
 assert.deepEqual(Object.keys(receipts[0]),['id']);
 assert.ok(!JSON.stringify(receipts).includes('raw-session-id'));
 console.log('Production-only ad opportunities and anonymous start measurement passed');
}

async function metricsFunction(){
 let handler,received,enabled=false;
 const env={SUPABASE_URL:'mock',SUPABASE_SERVICE_ROLE_KEY:'mock'};
 const source=fs.readFileSync(__dirname+'/supabase/functions/analysis-start/index.ts','utf8').replace(/^import .*;$/m,'');
 vm.runInNewContext(stripTypeScriptTypes(source),{
  Deno:{serve:f=>{handler=f;},env:{get:k=>k==='ECONOMICS_METRICS_ENABLED'?String(enabled):env[k]}},
  Response,TextDecoder,createClient:()=>({rpc:async (name,args)=>{
   assert.equal(name,'ibang_count_analysis_start');received=args.p_id;return {data:true};
  }})
 });
 const id=crypto.randomUUID(),send=(payload,origin='https://knmseo.github.io')=>handler(new Request('https://example.invalid',{
  method:'POST',headers:{origin},body:JSON.stringify(payload)
 }));
 assert.equal((await send({id})).status,503);
 enabled=true;
 assert.equal((await send({id},'https://preview.invalid')).status,403);
 assert.equal((await send({id,room:'unexpected'})).status,400);
 assert.equal((await send({id:'x'.repeat(90)})).status,400);
 assert.equal(received,undefined);
 assert.equal((await send({id})).status,204);
 assert.equal(received,id);
 console.log('Metrics Edge Function opt-in, origin, validation and receipt handling passed');
}

async function sql(){
 const {PGlite}=require('@electric-sql/pglite'),db=new PGlite();
 const query=async(sql,args)=>(await db.query(sql,args)).rows[0]?.result;
 const id=crypto.randomUUID();
 try{
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  for(const name of ['20261211000200_private_ai_quota.sql','20261211000600_private_ai_budget.sql','20261211000700_analysis_economics.sql']){
   await db.exec(fs.readFileSync(__dirname+'/supabase/migrations/'+name,'utf8'));
  }
  await db.exec('set role anon');
  await assert.rejects(query('select public.ibang_count_analysis_start($1)',[id]),{code:'42501'});
  await assert.rejects(query('select public.ibang_reserve_budget_ai($1)',[id]),{code:'42501'});
  await db.exec('set role service_role');
  const reserve=()=>query('select public.ibang_reserve_budget_ai($1) as result',[id]);
  const start=()=>query('select public.ibang_count_analysis_start($1) as result',[id]);
  assert.equal(await reserve(),'reserved');
  assert.equal(await reserve(),'duplicate');
  assert.equal(await query('select sum(calls)::int as result from public.ibang_private_ai_daily'),1);
  const meter=()=>query('select public.ibang_record_budget_ai_usage($1,100,20,72) as result',[id]);
  assert.equal(await meter(),true);
  assert.equal(await meter(),false);
  assert.equal(await query('select sum(usd_micros)::int as result from public.ibang_budget_ai_runs'),72);
  assert.equal(await query('select count(*)::int as result from public.ibang_analysis_starts'),0);
  assert.equal(await start(),true);
  assert.equal(await start(),true);
  assert.equal(await query('select count(*)::int as result from public.ibang_analysis_starts'),1);
  assert.equal(await query('select count(*)::int as result from public.ibang_budget_ai_runs'),1);
  console.log('PostgreSQL one-call reservation, cost metering and production start deduplication passed');
 }finally{await db.close();}
}

async function test(){
 const result=report({productionAnalyses:1000,
  placements:[{paidImpressions:4200,publisherNetUsd:'8.4'},{paidImpressions:800,publisherNetUsd:'1.6'}],
  productionAiUsd:'0',otherVariableUsd:'1.5',plannedAiUsdPerAnalysis:'0.003'});
 assert.equal(result.blendedNetECPM,2);
 assert.equal(result.netAdsPerAnalysisUsd,.01);
 assert.equal(result.actualNetPerAnalysisUsd,.0085);
 assert.equal(result.projectedNetPerAnalysisUsd,.0055);
 assert.throws(()=>report({productionAnalyses:0}),/No production/);
 await browserPlacements();
 await metricsFunction();
 if(process.argv.includes('--sql'))await sql();
}
test().catch(e=>{console.error(e);process.exitCode=1;});

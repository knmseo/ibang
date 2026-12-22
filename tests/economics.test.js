const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const {report}=require('../tools/unit-economics');
const {revenuePerUpload}=require('../tools/ad-revenue-per-upload');

async function browserPlacements(){
 const receipts=[],scripts=[],storage=new Map();
 let onEntries,observed=[];
 const element=()=>({hidden:false,textContent:'fixture',dataset:{},style:{},replaceChildren(ad){this.ad=ad;}});
 const context={
  URL,crypto,document:{createElement:element,head:{append:s=>scripts.push(s)},visibilityState:'visible'},
  sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  localStorage:{getItem:k=>storage.get('L'+k),setItem:(k,v)=>storage.set('L'+k,v)},
  fetch:async (_url,{body,headers})=>{
   assert.equal(headers.apikey,'sb_publishable_fixture');
   receipts.push(JSON.parse(body));return {ok:true};
  },
  IntersectionObserver:class{
   constructor(cb){onEntries=cb;}
   observe(slot){observed.push(slot);}
   unobserve(slot){observed=observed.filter(e=>e!==slot);}
  }
 };
 context.self=context;
 vm.runInNewContext(fs.readFileSync(__dirname+'/../assets/js/stats/stats-monetization.js','utf8'),context);
 const ads=context.IBStatsMonetization,settings={adsenseClient:'ca-pub-1234567890123456',
  adsenseApproved:true,statsCardUnits:['11','12','13'],bottomBannerUnit:'22',metricsPublicKey:'sb_publishable_fixture',measureStarts:true,measureDevices:true,functions:{analysisStart:'https://fixture.supabase.co/functions/v1/analysis-start'}};
 const test=ads.create(settings,false),live=ads.create(settings,true);
 const card=element(),anotherCard=element(),third=element(),banner=element();
 test.placements([card,anotherCard,third],banner);
 await test.recordStart('test-session');
 assert.equal(observed.length,0);
 assert.equal(receipts.length,0);
 assert.equal(scripts.length,0);
 live.placements([card,anotherCard,third],banner);
 assert.equal(scripts.length,0);
 assert.equal(observed.length,4);
 assert.ok(observed.includes(third));
 onEntries([{target:card,isIntersecting:false,intersectionRatio:0}]); // 아직 화면 아래 700px 밖
 assert.equal(card.ad,undefined);
 onEntries([{target:card,isIntersecting:true,intersectionRatio:.7},{target:banner,isIntersecting:true,intersectionRatio:1}]);
 onEntries([{target:card,isIntersecting:true,intersectionRatio:1}]);
 assert.equal(scripts.length,1);
 assert.equal(context.adsbygoogle.length,2);
 assert.equal(card.ad.dataset.adSlot,'11');
 assert.equal(banner.ad.dataset.adSlot,'22');
 assert.equal(anotherCard.ad,undefined);
 anotherCard.hidden=true;
 onEntries([{target:anotherCard,isIntersecting:true,intersectionRatio:1}]);
 assert.equal(anotherCard.ad,undefined);
 anotherCard.hidden=false;
 onEntries([{target:anotherCard,isIntersecting:true,intersectionRatio:1}]);
 assert.equal(anotherCard.ad.dataset.adSlot,'12');
 assert.equal(banner.ad.dataset.adFormat,'rectangle');
 assert.equal(third.ad,undefined);
 await Promise.all([live.recordStart('raw-session-id'),live.recordStart('raw-session-id'),live.recordStart('raw-session-id')]);
 await live.recordStart('raw-session-id');
 assert.equal(receipts.length,1);
 assert.deepEqual(Object.keys(receipts[0]),['id','device']); // 업로드 번호 + 기기 번호뿐
 assert.match(receipts[0].device,/^[0-9a-f-]{36}$/);
 assert.ok(!JSON.stringify(receipts).includes('raw-session-id'));
 /* measureDevices가 꺼져 있으면 예전처럼 업로드 번호만 */
 {const off=ads.create({...settings,measureDevices:false},true);await off.recordStart('other-session');assert.deepEqual(Object.keys(receipts.at(-1)),['id']);receipts.pop();}
 /* 광고 노출: AdSense가 채우면 'filled'로 1번, 기기 번호 · 단위 번호 · 위치만 */
 {
  let watcher;
  context.MutationObserver=class{constructor(cb){watcher=cb;}observe(){}disconnect(){}};
  const timers=[];context.setTimeout=f=>{timers.push(f);};
  const live2=ads.create(settings,true),slot=element();
  live2.placements([slot],null);
  onEntries([{target:slot,isIntersecting:true,intersectionRatio:1}]);
  slot.ad.getAttribute=()=> 'filled';slot.ad.querySelector=()=>({offsetHeight:90});watcher();timers.splice(0).reverse().forEach(f=>f()); // 0.5초 확인이 8초 대기보다 먼저
  /* 승인 전처럼 'filled'라도 광고 틀이 비면 unfilled */
  const blank=ads.create(settings,true),slot2=element();blank.placements([slot2],null);onEntries([{target:slot2,isIntersecting:true,intersectionRatio:1}]);
  slot2.ad.getAttribute=()=> 'filled';slot2.ad.querySelector=()=>null;watcher();timers.splice(0).reverse().forEach(f=>f()); // 0.5초 확인이 8초 대기보다 먼저
  await new Promise(r=>setImmediate(r));
  assert.equal(receipts.at(-1).status,'unfilled');const blankReceipt=receipts.pop();
  await new Promise(r=>setImmediate(r));
  const ad=receipts.at(-1);
  assert.deepEqual(Object.keys(ad).sort(),['ad','device','place','status']);
  assert.deepEqual([ad.ad,ad.place,ad.status],['11','card','filled']);
  assert.equal(ad.device,receipts[0].device,'같은 브라우저는 같은 기기 번호');
  assert.equal(receipts.length,2,'광고 하나에 한 번만');
 }
 /* 쿠팡: 번호가 있고 한국어 화면일 때만. 승인 전 = 카드 광고 전부 쿠팡, 승인 뒤 = 번갈아, 맨 아래는 늘 AdSense */
 {
  const slot=()=>({...element(),clientWidth:300,clientHeight:300,classList:{add(){}},setAttribute(){},replaceChildren(...n){this.nodes=n;this.ad=n.at(-1);}});
  const make=context.document.createElement;context.document.createElement=()=>({...make(),setAttribute(){}});
  const cp=approved=>({...settings,adsenseApproved:approved,coupang:{id:'801591',trackingCode:'AF0123456'}}),ko={korean:true};
  assert.equal(ads.create({...settings,coupang:{id:'',trackingCode:''}},true,ko).placements([slot()],null).coupang,false,'번호가 없으면 꺼짐');
  assert.equal(ads.create(cp(false),true,{korean:false}).placements([slot()],null).coupang,false);
  assert.equal(ads.create(cp(false),false,ko).placements([slot()],null).coupang,false,'운영 주소에서만');
  const a=slot(),b=slot(),bottom=slot(),before=receipts.length;
  assert.equal(ads.create(cp(false),true,ko).placements([a,b],bottom).coupang,true);
  onEntries([a,b,bottom].map(target=>({target,isIntersecting:true})));
  const u=new URL(a.ad.src);
  assert.equal(u.origin+u.pathname,'https://ads-partners.coupang.com/widgets.html');
  assert.deepEqual([u.searchParams.get('id'),u.searchParams.get('trackingCode'),u.searchParams.get('width'),u.searchParams.get('height')],['801591','AF0123456','300','280']);
  assert.equal(a.ad.referrerPolicy,'origin','방 번호가 든 주소를 보내지 않음');
  assert.ok(b.ad.src);assert.equal(bottom.ad.dataset.adSlot,'22');
  a.ad.onload();a.ad.onload();
  assert.deepEqual(receipts.slice(before).map(r=>[r.ad,r.place,r.status]),[['801591','card','filled']]);
  {const x=ads.create(cp(false),true,{korean:false}).placements([slot()],null);assert.equal(x.cards[0],false,'승인 전 외국어 화면은 카드 광고 없음');}
  const c=slot(),d=slot();ads.create(cp(true),true,ko).placements([c,d],null);
  onEntries([c,d].map(target=>({target,isIntersecting:true})));
  assert.ok(c.ad.src);assert.equal(d.ad.dataset.adSlot,'12');
 }
 console.log('Production-only ad opportunities, anonymous start and ad view measurement passed');
}

async function metricsFunction(){
 let handler,received,enabled=false;
 const env={SUPABASE_URL:'mock',SUPABASE_SERVICE_ROLE_KEY:'mock'};
 const source=fs.readFileSync(__dirname+'/../supabase/functions/analysis-start/index.ts','utf8').replace(/^import .*;$/m,'');
 vm.runInNewContext(stripTypeScriptTypes(source),{
  Deno:{serve:f=>{handler=f;},env:{get:k=>k==='ECONOMICS_METRICS_ENABLED'?String(enabled):env[k]}},
  Response,TextDecoder,createClient:()=>({rpc:async (name,args)=>{
   if(name==='ibang_count_event'){assert.deepEqual(Object.keys(args).sort(),['p_device','p_ev','p_prop','p_prop2']);return {data:true};}
   if(name==='ibang_count_ad_view'){assert.deepEqual(Object.keys(args).sort(),['p_device','p_place','p_status','p_unit']);return {data:true};}
   assert.equal(name,'ibang_count_analysis_start');assert.ok('p_device' in args);received=args.p_id;return {data:true};
  }})
 });
 const id=crypto.randomUUID(),send=(payload,origin='https://thisbang.com')=>handler(new Request('https://example.invalid',{
  method:'POST',headers:{origin},body:JSON.stringify(payload)
 }));
 const preflight=await handler(new Request('https://example.invalid',{
  method:'OPTIONS',headers:{origin:'https://thisbang.com','access-control-request-headers':'apikey,content-type'}
 }));
 assert.equal(preflight.status,204);
 assert.match(preflight.headers.get('access-control-allow-headers'),/\bapikey\b/);
 assert.equal((await send({id})).status,503);
 enabled=true;
 assert.equal((await send({id},'https://preview.invalid')).status,403);
 assert.equal((await send({id,room:'unexpected'})).status,400);
 assert.equal((await send({id:'x'.repeat(90)})).status,400);
 assert.equal(received,undefined);
 assert.equal((await send({id})).status,204);
 assert.equal(received,id);
 const device=crypto.randomUUID();
 assert.equal((await send({id:crypto.randomUUID(),device})).status,204);
 assert.equal((await send({id,device:'not-a-uuid'})).status,400);
 assert.equal((await send({ad:'4196230332',place:'card',status:'filled',device})).status,204);
 assert.equal((await send({ad:'4196230332',place:'card',status:'filled',room:'x'})).status,400);
 assert.equal((await send({ad:'abc',place:'card',status:'filled'})).status,400);
 assert.equal((await send({ad:'1',place:'side',status:'filled'})).status,400);
 assert.equal((await send({ev:'visit',prop:'kakao',prop2:'mobile',device})).status,204);
 assert.equal((await send({ev:'analysis_done',prop:'3-5'})).status,204);
 assert.equal((await send({ev:'made_up'})).status,400,'정해진 이벤트만');
 assert.equal((await send({ev:'visit',prop:'방 이름'})).status,400,'prop은 짧은 영문 낱말만');
 assert.equal((await send({ev:'visit',text:'x'})).status,400);
 console.log('Metrics Edge Function opt-in, origin, validation and receipt handling passed');
}

async function sql(){
 const {PGlite}=require('@electric-sql/pglite'),db=new PGlite();
 const query=async(sql,args)=>(await db.query(sql,args)).rows[0]?.result;
 const id=crypto.randomUUID();
 try{
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  for(const name of ['20261211000700_analysis_economics.sql','20261215000200_analysis_ads_reporting.sql']){
   await db.exec(fs.readFileSync(__dirname+'/../supabase/migrations/'+name,'utf8'));
  }
  await db.exec('set role anon');
  await assert.rejects(query('select public.ibang_count_analysis_start($1)',[id]),{code:'42501'});
  await assert.rejects(query('select * from public.ibang_ad_uploads_daily'),{code:'42501'});
  await db.exec('set role service_role');
  const start=()=>query('select public.ibang_count_analysis_start($1) as result',[id]);
  assert.equal(await query('select count(*)::int as result from public.ibang_analysis_starts'),0);
  assert.equal(await start(),true);
  assert.equal(await start(),true);
  assert.equal(await query('select count(*)::int as result from public.ibang_analysis_starts'),1);
  assert.equal(await query('select uploads::int as result from public.ibang_ad_uploads_daily'),1);
  console.log('PostgreSQL production start deduplication passed');
 }finally{await db.close();}
}

async function test(){
 const result=report({productionAnalyses:1000,
  placements:[{paidImpressions:4200,publisherNetUsd:'8.4'},{paidImpressions:800,publisherNetUsd:'1.6'}],
  otherVariableUsd:'1.5'});
 assert.equal(result.blendedNetECPM,2);
 assert.equal(result.netAdsPerAnalysisUsd,.01);
 assert.equal(result.actualNetPerAnalysisUsd,.0085);
 assert.throws(()=>report({productionAnalyses:0}),/No production/);
 const ads=revenuePerUpload({from:'2026-12-01',to:'2026-12-02',
  ads:'Day,Ad unit,Impressions,Estimated earnings (USD)\n12/01/2026,iBang | Stats Card 1,65,$0.13\n2026-12-02,5552884899,25,$0.05\n2026-12-02,unrelated,999,$999.00',
  starts:'date,uploads\n2026-12-01,75\n2026-12-02,25\n2026-12-03,99'});
 assert.equal(ads.uploads,100);
 assert.equal(ads.estimatedEarningsPerUploadUsd,.0018);
 assert.equal(ads.estimatedEarningsPer1000UploadsUsd,1.8);
 assert.equal(ads.placements.bottom.estimatedEarningsUsd,.05);
 await browserPlacements();
 await metricsFunction();
 if(process.argv.includes('--sql'))await sql();
}
test().catch(e=>{console.error(e);process.exitCode=1;});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {stripTypeScriptTypes} = require('node:module');
const Engine = require('./engine.js');
const AI = require('./ai-test.js');

const token = 'a'.repeat(64);
const key = {
  apikey: 'header.' + Buffer.from(JSON.stringify({role:'anon'})).toString('base64url') + '.signature',
  linkToken: token
};
const fixture = {
  room:{name:'합성 심사'},people:['테스트 A','테스트 B'],
  msgs:Array.from({length:120},(_,i)=>[
    {a:0,t:i*1440+600,type:'text',text:i+'번째 연습, 오늘도 고생 많았어. 잘 쉬어.'},
    {a:1,t:i*1440+601,type:'text',text:i%2?'고마워':'고마워 ㅋㅋ'}
  ]).flat()
};
const mock = async (_url,{body})=>{
  const p=JSON.parse(body);
  if(p.check)return Response.json({version:p.version,ready:true,privateUploads:false});
  const checks=p.version===4?p.contexts.flatMap(c=>c.checks):p.groups;
  return Response.json({version:p.version,decisions:checks.map(c=>({id:c.id,label:'yes'}))});
};

function mockProvider(p,onUsage){
  const schema=p.text.format.schema;
  const labels=Object.fromEntries(schema.properties.labels.required.map(id=>[id,'yes']));
  const text=JSON.stringify({labels});
  onUsage?.(p,text);
  return Response.json({status:'completed',output:[{content:[{type:'output_text',text}]}]});
}
function mockEdge(provider,onReserve=()=>{}){
  const env={AI_PILOT_ENABLED:'true',SUPABASE_URL:'url',SUPABASE_SERVICE_ROLE_KEY:'service',SUPABASE_ANON_KEY:'anon',
    OPENAI_API_KEY:'mock',OPENAI_MODEL:'mock',AI_PILOT_USER_ID:'a1234567-1234-1234-1234-123456789abc',
    AI_TEST_LINK_SHA256:require('node:crypto').createHash('sha256').update(token).digest('hex')};
  let handler;
  const script=fs.readFileSync(__dirname+'/supabase/functions/ai-pilot/index.ts','utf8').replace(/^import .*;$/m,'');
  vm.runInNewContext(stripTypeScriptTypes(script),{
    Deno:{env:{get:k=>env[k]},serve:f=>{handler=f;}},Response,TextEncoder,TextDecoder,crypto,AbortSignal,
    createClient:()=>({rpc:async()=>{onReserve();return {data:true};},auth:{getUser:async()=>({data:{user:{id:env.AI_PILOT_USER_ID}}})}}),
    fetch:provider
  });
  return (p,secret=token)=>handler(new Request('https://example.invalid',{
    method:'POST',headers:{authorization:'Bearer mock',...(secret?{'x-ai-test-token':secret}:{})},body:JSON.stringify(p)
  }));
}
async function test(){
  const legacy=AI.makePlan(Engine,fixture,false,3),current=AI.makePlan(Engine,fixture,false);
  assert.ok(current.batches.length<legacy.batches.length);
  assert.ok(current.batches.every(b=>b.contexts.length<=48&&Buffer.byteLength(JSON.stringify(b))<=20000));
  assert.deepEqual(Object.keys(current.coverage),Engine.AI_V2_RULES);
  assert.deepEqual(Engine.aiRulePlans(fixture),Engine.AI_V2_RULES.map(r=>Engine.aiRulePlan(fixture,r)));
  const coverage=plan=>Object.values(plan.coverage).map(row=>row.selected);
  assert.deepEqual(coverage(current),coverage(legacy));
  const result=await AI.runPlan(current,key,{request:mock});
  assert.equal(result.finished,current.batches.length);
  assert.equal(result.coverage.R009.yes,result.coverage.R009.received);
  assert.equal(result.coverage.R070.yes,result.coverage.R070.no);
  assert.equal(result.coverage.R017.no,result.coverage.R017.received);
  assert.equal(result.coverage.R018.no,result.coverage.R018.received);
  assert.equal(result.coverage.R046.yes,result.coverage.R046.received);
  assert.equal((await AI.runPlan(legacy,key,{request:mock})).coverage.R017.yes,legacy.coverage.R017.selected);
  assert.equal(await AI.supportedVersion(key,false,async (...args)=>JSON.parse(args[1].body).version===4?
    Response.json({error:'invalid_test_request'},{status:400}):mock(...args)),3);
  const privatePlan=AI.makePlan(Engine,fixture,true);
  assert.equal((await AI.runPlan(privatePlan,key,{request:mock})).attempted,0);

  let calls=0,quota=0;
  const send=mockEdge(async (_url,{body})=>{
    calls++; const p=JSON.parse(body);
    assert.ok(p.instructions.includes('directReply'));
    assert.ok(JSON.parse(p.input).some(c=>c.checks.length>1));
    return mockProvider(p);
  },()=>quota++);
  const batch=current.batches[0];
  assert.equal((await send(batch,null)).status,403);
  assert.equal((await send(batch,'b'.repeat(64))).status,403);
  assert.equal((await send(privatePlan.batches[0])).status,503);
  assert.equal((await send({version:4,check:true})).status,200);
  assert.equal((await send({...batch,contexts:[batch.contexts[0],batch.contexts[0]]})).status,400);
  assert.equal(quota,0);
  const response=await send(batch);
  assert.equal(response.status,200);
  assert.equal((await response.json()).decisions.length,batch.contexts.flatMap(c=>c.checks).length);
  assert.equal(quota,1);
  assert.equal(calls,1);
  console.log('Shared AI planner, projection, compatibility, access and edge validation passed');
}

async function benchmark(){
  const encoding=process.argv.includes('--estimate')?require('js-tiktoken').getEncoding('o200k_base'):null;
  for(const [name,chat] of [['240-message fixture',fixture],['generated group',Engine.gen(Engine.ROOMS[Object.keys(Engine.ROOMS)[0]])]]){
    for(const version of [3,4]){
      const times=[];
      let plan;
      for(let i=0;i<5;i++){
        const start=performance.now();
        plan=AI.makePlan(Engine,chat,false,version);
        times.push(performance.now()-start);
      }
      const bodies=plan.batches.map(b=>JSON.stringify(b));
      const bytes=bodies.reduce((sum,b)=>sum+Buffer.byteLength(b),0);
      const checks=plan.batches.reduce((n,b)=>n+(b.contexts?.flatMap(c=>c.checks).length??b.groups.length),0);
      const rows=Object.values(plan.coverage),sum=k=>rows.reduce((n,row)=>n+row[k],0);
      const start=performance.now();
      const result=await AI.runPlan(plan,key,{request:async (...args)=>{await new Promise(r=>setTimeout(r,25));return mock(...args);}});
      let estimate;
      if(encoding){
        let inputTokens=0,outputTokens=0;
        const edge=mockEdge(async (_url,{body})=>mockProvider(JSON.parse(body),(p,text)=>{
          inputTokens+=encoding.encode(p.instructions).length+encoding.encode(p.input).length+
            encoding.encode(JSON.stringify(p.text.format.schema)).length;
          outputTokens+=encoding.encode(text).length;
        }));
        for(const body of plan.batches)assert.equal((await edge(body)).status,200);
        estimate={inputTokens,outputTokens,estimatedUSD:Number(((inputTokens*.4+outputTokens*1.6)/1000000).toFixed(4))};
      }
      console.log(JSON.stringify({fixture:name,version,planningMs:Math.round(times.sort((a,b)=>a-b)[2]),
        mockWallMs:Math.round(performance.now()-start),requests:result.attempted,bytes,checks,
        rulesWithCandidates:rows.filter(r=>r.selected).length,candidates:sum('total'),available:sum('available'),selected:sum('selected'),...estimate}));
    }
  }
}

if(process.argv.includes('--benchmark'))benchmark().catch(e=>{console.error(e);process.exitCode=1;});
else test().catch(e=>{console.error(e);process.exitCode=1;});

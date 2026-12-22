/* 팀 대시보드 Edge Function: 주소 · 비밀번호 · 시도 제한 · 기간 검사 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{stripTypeScriptTypes}=require('node:module');
(async()=>{
 let handler,gate=true,calls=[];
 const env={SUPABASE_URL:'mock',SUPABASE_SERVICE_ROLE_KEY:'mock',TEAM_DASHBOARD_PASSWORD:'team-secret-123'};
 const src=fs.readFileSync(__dirname+'/../supabase/functions/team-dashboard/index.ts','utf8').replace(/^import .*;$/m,'');
 vm.runInNewContext(stripTypeScriptTypes(src),{Deno:{serve:f=>{handler=f;},env:{get:k=>env[k]}},Response,TextEncoder,crypto,JSON,Number,Date,Uint8Array,Promise,
  createClient:()=>({rpc:async(name,args)=>{calls.push(name);if(name==='ibang_team_login_attempt')return {data:gate};return {data:{totals:{users:3},from:args.p_from}};}})});
 const send=(body,origin='https://thisbang.com')=>handler(new Request('https://x.invalid',{method:'POST',headers:{origin},body:JSON.stringify(body)}));
 const ok={password:'team-secret-123',from:'2026-12-01',to:'2026-12-22'};
 assert.equal((await send(ok,'https://evil.invalid')).status,403);
 assert.equal((await send({...ok,password:'wrong'})).status,401);
 assert.ok(!calls.includes('ibang_team_dashboard'),'틀린 비밀번호로는 숫자를 안 읽음');
 assert.equal((await send({...ok,from:'2026/12/01'})).status,400);
 assert.equal((await send({...ok,from:'2024-01-01'})).status,400,'기간은 400일까지');
 assert.equal((await send({...ok,device:'nope'})).status,400);
 assert.equal((await send({...ok,device:crypto.randomUUID()})).status,200);assert.ok(calls.includes('ibang_team_mark'),'팀 기기 표시');
 const r=await send(ok);assert.equal(r.status,200);assert.equal((await r.json()).totals.users,3);
 gate=false;assert.equal((await send(ok)).status,429,'1분 시도 제한');
 env.TEAM_DASHBOARD_PASSWORD='short';gate=true;assert.equal((await send({...ok,password:'short'})).status,503,'비밀번호가 짧으면 잠금');
 console.log('Team dashboard origin, password, rate limit and range checks passed');
})().catch(e=>{console.error(e);process.exitCode=1;});

/* Private, explicit-preview AI testing. Credentials and evidence stay in memory. */
(function(root){
'use strict';
const origin='https://cbmilwqzeugfhniqnpxv.supabase.co';
function publicKey(key){
 if(typeof key!=='string'||key.length>5000)return false;
 if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return true;
 try{return JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon';}catch{return false;}
}
function legacyAnon(key){
 return typeof key==='string'&&key.split('.').length===3&&publicKey(key);
}
function readLink(hash){
 const p=new URLSearchParams(String(hash||'').replace(/^#/,''));
 const apikey=p.get('key'),linkToken=p.get('token');
 if(!legacyAnon(apikey)||!(/^[0-9a-f]{64}$/.test(linkToken||'')))return null;
 return {apikey,linkToken};
}
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
async function createLink(apikey,base){
 if(!legacyAnon(apikey))throw Error('Supabase legacy anon JWT 키를 입력하세요.');
 const linkToken=hex(crypto.getRandomValues(new Uint8Array(32)));
 const digest=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(linkToken))));
 return {digest,url:base+'#'+new URLSearchParams({key:apikey,token:linkToken}).toString()};
}
function redact(s,names){
 // Best-effort minimization, not a guarantee of anonymization.
 for(const name of [...new Set(names)].filter(n=>typeof n==='string'&&n.trim().length>=2).sort((a,b)=>b.length-a.length)){
   s=s.split(name).join('[이름]');
 }
 return s.replace(/https?:\/\/[^\s<>"']+/giu,'[링크]')
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/giu,'[이메일]')
  .replace(/(?:\+82[- .]?)?0?1[016789][- .]?\d{3,4}[- .]?\d{4}/gu,'[전화번호]')
  .replace(/\b\d{6}[- ]?[1-4]\d{6}\b/gu,'[식별번호]');
}
const MAX_CALLS=60,MAX_PER_RULE=120,MAX_GROUPS=48,MAX_BYTES=20000;
const validKey=s=>!!s&&legacyAnon(s.apikey)&&/^[0-9a-f]{64}$/.test(s.linkToken||'');
function sampleEvenly(items,n){
 if(items.length<=n)return items;
 return Array.from({length:n},(_,i)=>items[Math.floor(i*(items.length-1)/(n-1))]);
}
function makePlan(Engine,chat,privateTest){
 const coverage={},queues=[],encoder=new TextEncoder();
 const common={version:3,consent:true,synthetic:!privateTest,...(privateTest?{privateTest:true,participantConsent:true}:{})};
 for(const rule of Engine.AI_V2_RULES){
   const p=Engine.aiRulePlan(chat,rule);
   const available=p.cases.filter(c=>c.available);
   const chosen=sampleEvenly(available,MAX_PER_RULE);
   const row=coverage[rule]={total:p.total,available:available.length,applicable:p.applicable,complete:p.complete,selected:0,sent:0,received:0,yes:0,no:0,na:0,unknown:0};
   const groups=[];
   for(const {id,kind,person,messages} of chosen){
     const g={id,rule,kind,person,messages:messages.map(s=>privateTest?redact(s,chat.people):s)};
     // Redaction can increase length. Never truncate context or create false evidence.
     if(g.messages.some(s=>s.length<1||s.length>180))continue;
     groups.push(g);
   }
   queues.push({groups,index:0,row});
 }
 const batches=[];let body={...common,groups:[]};
 let more=true;
 outer:while(more){
   more=false;
   for(const q of queues){
     if(q.index>=q.groups.length)continue;
     more=true;const g=q.groups[q.index++];
     const candidate={...common,groups:[...body.groups,g]};
     if(body.groups.length>=MAX_GROUPS||encoder.encode(JSON.stringify(candidate)).length>MAX_BYTES){
       if(body.groups.length)batches.push(body);
       if(batches.length>=MAX_CALLS)break outer;
       body={...common,groups:[]};
     }
     if(encoder.encode(JSON.stringify({...common,groups:[g]})).length>MAX_BYTES)continue;
     body.groups.push(g);q.row.selected++;
   }
 }
 if(batches.length<MAX_CALLS&&body.groups.length)batches.push(body);
 return {batches,coverage};
}
async function checkAccess(key,privateFile,request=fetch){
 if(!validKey(key))throw Error('비공개 테스트 링크가 필요합니다.');
 const r=await request(origin+'/functions/v1/ai-pilot',{method:'POST',headers:{apikey:key.apikey,Authorization:'Bearer '+key.apikey,'x-ai-test-token':key.linkToken,'Content-Type':'application/json'},body:JSON.stringify({version:3,check:true}),signal:AbortSignal.timeout(15000)});
 let data;try{data=await r.json();}catch{throw Error('접근 점검 실패 ('+r.status+')');}
 if(!r.ok)throw Error('접근 점검 실패 ('+r.status+'): '+String(data.error||'unknown').slice(0,80)+(data.error==='pilot_access'||data.error==='invalid_test_request'?' — 최신 함수 재배포 필요':''));
 if(data.version!==3||data.ready!==true)throw Error('최신 Edge Function 재배포 필요');
 if(privateFile&&!data.privateUploads)throw Error('AI_PRIVATE_UPLOAD_ENABLED=true 설정 필요');
 return true;
}
async function submit(body,key,request=fetch){
 if(!validKey(key))throw Error('비공개 테스트 링크가 필요합니다.');
 if(!body.groups.length)throw Error('보낼 후보가 없습니다.');
 const response=await request(origin+'/functions/v1/ai-pilot',{method:'POST',headers:{apikey:key.apikey,Authorization:'Bearer '+key.apikey,'x-ai-test-token':key.linkToken,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(35000)});
 let data;try{data=await response.json();}catch{throw Error('AI 응답 오류 ('+response.status+')');}
 if(!response.ok){const e=Error('AI 요청 실패 ('+response.status+'): '+String(data.error||'unknown').slice(0,80));e.status=response.status;e.code=data.error;throw e;}
 const ids=new Set(body.groups.map(g=>g.id)),seen=new Set();
 if(data.version!==3||!Array.isArray(data.decisions)||data.decisions.length!==ids.size)throw Object.assign(Error('불완전한 AI 응답'),{status:502,code:'ai_missing_labels'});
 return data.decisions.map(d=>{
   if(!d||!ids.has(d.id)||seen.has(d.id)||!['yes','no','na','unknown'].includes(d.label))throw Object.assign(Error('잘못된 AI 판정'),{status:502,code:'ai_invalid_result'});
   seen.add(d.id);return {id:d.id,label:d.label};
 });
}
async function runPlan(plan,key,{request=fetch,onProgress=()=>{},shouldStop=()=>false}={}){
 if(!validKey(key))throw Error('비공개 테스트 링크가 필요합니다.');
 const coverage=Object.fromEntries(Object.entries(plan.coverage).map(([rule,row])=>[rule,{...row}]));
 const decisions=Object.fromEntries(Object.entries(coverage).filter(([,row])=>row.applicable).map(([rule])=>[rule,[]]));
 const total=plan.batches.length,queue=plan.batches.map((body,root)=>({body,root,depth:0}));
 const remaining=plan.batches.map(()=>1),failed=new Set(),sent=new Set(),received=new Set();
 let cursor=0,finished=0,attempted=0,error=null,firstFailure=null,retries=0;
 const stats=()=>({decisions,coverage,finished,attempted,total,error:error||firstFailure,failed:failed.size,retries,stopped:shouldStop(),unresolved:total-finished});
 try{await checkAccess(key,plan.batches.some(b=>b.synthetic===false),request);}
 catch(e){error=e.message;return stats();}
 function settle(root,ok){
   if(!ok)failed.add(root);
   remaining[root]--;
   if(remaining[root]===0&&!failed.has(root))finished++;
 }
 async function worker(){
   while(!error&&!shouldStop()&&cursor<queue.length&&attempted<MAX_CALLS){
     const job=queue[cursor++],{body,root,depth}=job;attempted++;
     if(depth)retries++;
     for(const g of body.groups)if(!sent.has(g.id)){sent.add(g.id);coverage[g.rule].sent++;}
     try{
       const ds=await submit(body,key,request);
       for(const d of ds){
         if(received.has(d.id))continue;received.add(d.id);
         const rule=d.id.split(':')[0],row=coverage[rule];
         decisions[rule].push(d);row.received++;row[d.label]++;
       }
       settle(root,true);
     }catch(e){
       // Quota, permissions and bad request are fatal. Model failures are local.
       const transient=e.status===502||e.status===503||e.status===504||!e.status;
       if(!transient){error=e.message||'AI 요청 오류';settle(root,false);}
       else {
         const n=body.groups.length;
         const split=n>1&&['ai_incomplete','ai_missing_labels','ai_invalid_result','ai_output_limit','ai_content_filter','ai_no_result'].includes(e.code);
         const children=split?[
           {...body,groups:body.groups.slice(0,Math.ceil(n/2))},
           {...body,groups:body.groups.slice(Math.ceil(n/2))}
         ]:[body];
         // Reserve capacity for all original queued requests; bounded recovery.
         if(depth<2&&queue.length+children.length<=MAX_CALLS&&!shouldStop()){
           remaining[root]+=children.length-1;
           for(const child of children)queue.push({body:child,root,depth:depth+1});
         }else{settle(root,false);if(!firstFailure)firstFailure=e.message||'AI 요청 오류';}
       }
     }
     onProgress(stats());
   }
 }
 await Promise.all(Array.from({length:Math.min(3,total)},worker));
 return stats();
}
const api={validKey,readLink,createLink,redact,makePlan,checkAccess,submit,runPlan,MAX_CALLS,MAX_PER_RULE};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PrivateAI=api;
})(typeof self!=='undefined'?self:globalThis);

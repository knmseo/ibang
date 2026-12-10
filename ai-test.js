/* Private, explicit-preview AI testing. Credentials and evidence stay in memory. */
(function(root){
'use strict';
const origin='https://cbmilwqzeugfhniqnpxv.supabase.co';
function publicKey(key){
 if(typeof key!=='string'||key.length>5000)return false;
 if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return true;
 try{return JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon';}catch{return false;}
}
async function login(apikey,email,password,request=fetch){
 if(!publicKey(apikey))throw Error('Supabase anon 또는 publishable 키만 사용하세요.');
 const response=await request(origin+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({email,password}),signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('테스트 계정 로그인 실패 ('+response.status+')');
 const data=await response.json();
 if(typeof data.access_token!=='string'||!data.access_token)throw Error('인증 응답 오류');
 return {apikey,accessToken:data.access_token};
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
function prepare(Engine,chat,rule,offset,limit,privateTest){
 const p=Engine.aiRulePage(chat,rule,offset,limit);
 const body={version:2,rule,consent:true,synthetic:!privateTest,...(privateTest?{privateTest:true,participantConsent:true}:{}),groups:[]};
 for(const group of p.groups){
   const g={...group,messages:group.messages.map(s=>privateTest?redact(s,chat.people):s)};
   if(new TextEncoder().encode(JSON.stringify({...body,groups:[...body.groups,g]})).length>20000)break;
   body.groups.push(g);
 }
 return {body,nextOffset:offset+body.groups.length,total:p.total,available:p.available,complete:p.complete,applicable:p.applicable};
}
async function submit(preview,session,request=fetch){
 if(!session||!publicKey(session.apikey)||!session.accessToken)throw Error('테스트 계정으로 로그인하세요.');
 const b=preview.body;
 if(!b.groups.length)throw Error('보낼 후보가 없습니다.');
 const response=await request(origin+'/functions/v1/ai-pilot',{method:'POST',headers:{apikey:session.apikey,Authorization:'Bearer '+session.accessToken,'Content-Type':'application/json'},body:JSON.stringify(b),signal:AbortSignal.timeout(35000)});
 let data;try{data=await response.json();}catch{throw Error('AI 응답 오류 ('+response.status+')');}
 if(!response.ok)throw Error('AI 요청 실패 ('+response.status+'): '+String(data.error||'unknown').slice(0,80));
 const ids=new Set(b.groups.map(g=>g.id)),seen=new Set();
 if(data.rule!==b.rule||!Array.isArray(data.decisions)||data.decisions.length!==ids.size)throw Error('불완전한 AI 응답. v2 함수 배포 여부를 확인하세요.');
 const decisions=data.decisions.map(d=>{
   if(!d||!ids.has(d.id)||seen.has(d.id)||!['yes','no','na','unknown'].includes(d.label))throw Error('잘못된 AI 판정');
   seen.add(d.id);return {id:d.id,label:d.label};
 });
 return decisions;
}
const api={publicKey,login,redact,prepare,submit};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PrivateAI=api;
})(typeof self!=='undefined'?self:globalThis);

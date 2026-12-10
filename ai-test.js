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
 if(!session||!legacyAnon(session.apikey)||!(/^[0-9a-f]{64}$/.test(session.linkToken||'')))throw Error('비밀 테스트 링크로 접속하세요.');
 const b=preview.body;
 if(!b.groups.length)throw Error('보낼 후보가 없습니다.');
 const response=await request(origin+'/functions/v1/ai-pilot',{method:'POST',headers:{apikey:session.apikey,Authorization:'Bearer '+session.apikey,'x-ai-test-token':session.linkToken,'Content-Type':'application/json'},body:JSON.stringify(b),signal:AbortSignal.timeout(35000)});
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
const api={publicKey,legacyAnon,readLink,createLink,redact,prepare,submit};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PrivateAI=api;
})(typeof self!=='undefined'?self:globalThis);

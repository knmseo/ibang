/* 짧은 공유 주소. 서버(Supabase certificate-links)는 암호문만 받고, 여는 열쇠는 주소의 # 뒤에만 있음(서버로 안 감).
   v2(지금): thisbang.com/#<코드 6자><열쇠 12자> — 내용은 압축(deflate-raw) 후 AES-GCM, 열쇠는 PBKDF2로 늘림.
   v1(예전 주소도 계속 열림): .../certificate.html#t=<코드 22자>.<열쇠 22자> */
(function(root){
'use strict';
const endpoint=(typeof module!=='undefined'&&module.exports?require('../core/config.js'):root.IB_CONFIG).functions.certificateLinks;
const B62='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const shortPattern=/^#([A-Za-z0-9]{6})([A-Za-z0-9]{12})$/;
const v1Pattern=/^#t=([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{22})$/;
const v1Sealed=/^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/;
const v2Sealed=/^2\.([01])\.([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]+)$/;
const longPattern=/^[A-Za-z0-9_-]+$/;
const MAX_FRAGMENT=60000,MAX_SEALED=16000;
const adV1=new TextEncoder().encode('ibang/certificate-link/v1'),adV2=new TextEncoder().encode('ibang/link/v2');
const encode=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const decode=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
/* 고르게 뽑은 base62 글자 n개 (치우침 없게 248 이상 버림) */
function randomB62(n){let out='';while(out.length<n){for(const b of crypto.getRandomValues(new Uint8Array(n*2))){if(b<248&&out.length<n)out+=B62[b%62];}}return out;}
async function v2Key(secret,usage){
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:adV2,iterations:60000},base,{name:'AES-GCM',length:128},false,[usage]);
}
async function pipe(bytes,stream){return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());}
const canZip=typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
async function send(data,timeout,request){
 const response=await request(endpoint,{
  method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',
  body:JSON.stringify(data),signal:AbortSignal.timeout(timeout)
 });
 if(!response.ok)throw Error('Certificate link unavailable');
 return response.json();
}
async function shortenLink(longUrl,request=fetch){
 const url=new URL(longUrl),payload=url.hash.slice(1);
 if(!longPattern.test(payload)||payload.length>MAX_FRAGMENT)throw Error('Invalid certificate fragment');
 let clear=new TextEncoder().encode(payload),zipped=0;
 /* 이미 압축된 팩(z) · 통계(s) 주소는 base64를 다시 압축하면 거의 안 줄어듦: 풀어서 원래 JSON을 한 번만 압축.
    안쪽 첫 바이트 0 = 이 방식(다음 바이트가 머리 글자). 여는 쪽에서 다시 압축해 같은 주소 모양으로 돌려줌 */
 if(canZip&&/^[sz][A-Za-z0-9_-]{40,}$/.test(payload)){
  try{const raw=await pipe(decode(payload.slice(1)),new DecompressionStream('deflate-raw'));const inner=new Uint8Array(raw.length+2);inner[0]=0;inner[1]=payload.charCodeAt(0);inner.set(raw,2);
   clear=await pipe(inner,new CompressionStream('deflate-raw'));zipped=1;}catch(e){clear=new TextEncoder().encode(payload);}
 }
 if(!zipped&&canZip){const z=await pipe(clear,new CompressionStream('deflate-raw'));if(z.length<clear.length){clear=z;zipped=1;}}
 const secret=randomB62(12),iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:adV2},await v2Key(secret,'encrypt'),clear);
 const sealed='2.'+zipped+'.'+encode(iv)+'.'+encode(new Uint8Array(cipher));
 if(sealed.length>MAX_SEALED)throw Error('Certificate fragment too large');
 const {code}=await send({payload:sealed},2500,request);
 if(typeof code!=='string'||!/^[A-Za-z0-9]{6}$/.test(code))throw Error('Invalid link code');
 /* 사이트 첫 화면 주소에 붙임: index.html이 인증서 화면으로 넘겨 줌 */
 return new URL('./',url).href+'#'+code+secret;
}
function isShortHash(hash){return shortPattern.test(hash)||v1Pattern.test(hash);}
async function resolveShortLink(hash,request=fetch){
 const m2=shortPattern.exec(hash),m1=m2?null:v1Pattern.exec(hash);
 if(!m2&&!m1)throw Error('Invalid short certificate fragment');
 const {payload}=await send({code:m2?m2[1]:m1[1]},5000,request);
 if(typeof payload!=='string'||payload.length>MAX_SEALED)throw Error('Invalid encrypted certificate');
 let fragment;
 if(m2){
  const s=v2Sealed.exec(payload);if(!s)throw Error('Invalid encrypted certificate');
  let bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(s[2]),additionalData:adV2},await v2Key(m2[2],'decrypt'),decode(s[3])));
  if(s[1]==='1')bytes=await pipe(bytes,new DecompressionStream('deflate-raw'));
  if(s[1]==='1'&&bytes[0]===0&&bytes.length>2)fragment=String.fromCharCode(bytes[1])+encode(await pipe(bytes.subarray(2),new CompressionStream('deflate-raw')));
  else fragment=new TextDecoder().decode(bytes);
 }else{
  if(!v1Sealed.test(payload))throw Error('Invalid encrypted certificate');
  const [iv,cipher]=payload.split('.');
  const key=await crypto.subtle.importKey('raw',decode(m1[2]),'AES-GCM',false,['decrypt']);
  fragment=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv),additionalData:adV1},key,decode(cipher)));
 }
 if(!longPattern.test(fragment))throw Error('Invalid certificate fragment');
 return '#'+fragment;
}
const api={shortenLink,resolveShortLink,isShortHash};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else Object.assign(root.IB,api);
})(typeof self!=='undefined'?self:globalThis);

/* The short link's decryption key never leaves its URL fragment. */
(function(root){
'use strict';
const endpoint='https://cbmilwqzeugfhniqnpxv.supabase.co/functions/v1/certificate-links';
const codePattern=/^[A-Za-z0-9_-]{22}$/;
const shortPattern=/^#t=([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{22})$/;
const sealedPattern=/^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/;
const longPattern=/^[A-Za-z0-9_-]+$/;
const additionalData=new TextEncoder().encode('ibang/certificate-link/v1');
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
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
 if(!longPattern.test(payload)||payload.length>1500)throw Error('Invalid certificate fragment');
 const keyBytes=crypto.getRandomValues(new Uint8Array(16));
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await crypto.subtle.importKey('raw',keyBytes,'AES-GCM',false,['encrypt']);
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData},key,new TextEncoder().encode(payload));
 const sealed=encode(iv)+'.'+encode(new Uint8Array(cipher));
 if(sealed.length>2048)throw Error('Certificate fragment too large');
 const {code}=await send({payload:sealed},1300,request);
 if(typeof code!=='string'||!codePattern.test(code))throw Error('Invalid link code');
 url.hash='t='+code+'.'+encode(keyBytes);
 return url.href;
}
async function resolveShortLink(hash,request=fetch){
 const match=shortPattern.exec(hash);
 if(!match)throw Error('Invalid short certificate fragment');
 const [,code,keyData]=match;
 const {payload}=await send({code},5000,request);
 if(typeof payload!=='string'||payload.length>2048||!sealedPattern.test(payload))throw Error('Invalid encrypted certificate');
 const [iv,cipher]=payload.split('.');
 const key=await crypto.subtle.importKey('raw',decode(keyData),'AES-GCM',false,['decrypt']);
 const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv),additionalData},key,decode(cipher));
 const fragment=new TextDecoder().decode(clear);
 if(!longPattern.test(fragment))throw Error('Invalid certificate fragment');
 return '#'+fragment;
}
const api={shortenLink,resolveShortLink};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else Object.assign(root.IB,api);
})(typeof self!=='undefined'?self:globalThis);

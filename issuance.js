/* Operator-side preparation. The normal site neither imports this nor submits records. */
'use strict';
const encoder=new TextEncoder();
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const validRule=id=>typeof id==='string'&&/^(?:R(?:00[1-9]|0[1-9]\d|1[01]\d|12[01])|OBS|DEF)$/.test(id)&&id!=='R076';

async function issuanceRecords(result,applications,pepper){
 const {chat,people,shared}=result;
 if(!(pepper instanceof Uint8Array)||pepper.byteLength<32)throw Error('Issuance requires a private 32-byte operator key');
 if(!chat?.msgs?.length||!chat.msgs.every(m=>Number.isInteger(m.a)&&typeof chat.people?.[m.a]==='string'&&
   Number.isSafeInteger(m.t)&&['text','photo','emoticon'].includes(m.type)&&
   (m.type!=='text'||typeof m.text==='string')))throw Error('Issuance requires a fresh local analysis');
 const key=await crypto.subtle.importKey('raw',pepper,{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const digest=async (domain,value)=>hex(await crypto.subtle.sign('HMAC',key,encoder.encode(JSON.stringify(['ibang-issuance-v1',domain,value]))));
 const names=chat.people.map(n=>n.normalize('NFC'));
 const room_key=await digest('room',chat.msgs.slice(0,50).map(m=>[names[m.a],m.t,m.type,m.text??null,m.photoCount??null]));
 function subject(target){
  if(target==='room')return ['room'];
  if(Number.isInteger(target)&&names[target]!==undefined)return ['person',names[target]];
  const pair=target==='pair'&&names.length===2?[0,1]:
   typeof target==='string'?target.match(/^pair:(\d+):(\d+)$/)?.slice(1).map(Number):null;
  if(pair&&pair[0]!==pair[1]&&pair.every(i=>names[i]!==undefined))return ['pair',...pair.map(i=>names[i]).sort()];
  throw Error('Invalid issuance recipient');
 }
 const cards=people.flatMap(p=>p.automatic.concat(p.fallback?[{
  main:{target:p.i,s:{id:p.fallback.kind==='observer'?'OBS':'DEF'}},issuer:p.fallback.issuer
 }]:[])).concat(shared,applications);
 const subjects=new Map(),issuers=new Map(),records=new Map();
 for(const {main,issuer} of cards){
  const rule_id=main?.s?.id;
  if(!validRule(rule_id)||typeof issuer!=='string'||!issuer)throw Error('Invalid issuance document');
  if(!subjects.has(main.target))subjects.set(main.target,await digest('subject',[room_key,subject(main.target)]));
  if(!issuers.has(issuer))issuers.set(issuer,await digest('issuer',issuer));
  const subject_key=subjects.get(main.target),issuer_key=issuers.get(issuer);
  records.set(subject_key+'|'+rule_id+'|'+issuer_key,{room_key,subject_key,rule_id,issuer_key});
 }
 return [...records.values()];
}

module.exports={issuanceRecords};

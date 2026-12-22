const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const links=require('../assets/js/cards/cert-links.js');

async function test(){
 const env={CERT_LINKS_ENABLED:'true',SUPABASE_URL:'local',SUPABASE_SERVICE_ROLE_KEY:'mock'};
 const origin='https://knmseo.github.io',store=new Map(),network=[];
 let handler,limited=false;
 const script=fs.readFileSync(__dirname+'/../supabase/functions/certificate-links/index.ts','utf8').replace(/^import .*;$/m,'');
 vm.runInNewContext(stripTypeScriptTypes(script),{
  Deno:{serve:f=>{handler=f;},env:{get:k=>env[k]}},Response,TextDecoder,crypto,btoa,
  createClient:()=>({
   rpc:async (_name,{p_code,p_payload})=>{
    if(limited)return {data:false};
    store.set(p_code,p_payload);return {data:true};
   },
   from:()=>({select:()=>({eq:(_k,code)=>({maybeSingle:async()=>({data:store.has(code)?{payload:store.get(code)}:null})})})})
  })
 });
 const send=(url,options)=>{
  network.push(JSON.parse(options.body));
  return handler(new Request(url,{...options,headers:{...options.headers,origin}}));
 };
 const card=Buffer.from(JSON.stringify([2,'R010',0,'Fixture Person','Fixture Room',[],[0,1,2,3,0,0],0])).toString('base64url');
 const long=origin+'/ibang/certificate.html#'+card;
 const short=await links.shortenLink(long,send);
 assert.ok(short.length<long.length);
 assert.equal(await links.resolveShortLink(new URL(short).hash,send),'#'+card);
 assert.deepEqual(Object.keys(network[0]),['payload']);
 assert.deepEqual(Object.keys(network[1]),['code']);
 assert.ok(!JSON.stringify(network).includes(card));
 const [,code,key]=new URL(short).hash.match(/^#([A-Za-z0-9]{6})([A-Za-z0-9]{12})$/);
 assert.equal(new URL(short).pathname,'/ibang/');
 assert.ok(!JSON.stringify(network).includes(key));
 await assert.rejects(links.resolveShortLink('#'+code+(key.startsWith('a')?'b':'a')+key.slice(1),send));
 await assert.rejects(links.resolveShortLink('#zzzzzz'+key,send));
 await assert.rejects(links.resolveShortLink('#t=invalid',send));
 /* 팩처럼 긴 내용도 압축해서 짧은 주소로 */
 const big=Buffer.from(JSON.stringify([3,'Fixture pack',Array.from({length:40},(_,i)=>[i,'Person '+(i%6),'Room','같은 말 반복 '.repeat(8)])])).toString('base64url');
 assert.ok(big.length>4000);
 const bigShort=await links.shortenLink(origin+'/ibang/certificate.html#'+big,send);
 assert.match(bigShort,/#[A-Za-z0-9]{18}$/);
 assert.equal(await links.resolveShortLink(new URL(bigShort).hash,send),'#'+big);
 /* 이미 압축된 통계(s) · 팩(z) 주소: 한 번만 압축해서 보내고, 열면 같은 내용(다시 압축한 s/z 주소)으로 돌아옴 */
 const zlib=require('node:zlib'),json=JSON.stringify([4,'Fixture room',Array.from({length:30},(_,i)=>({kind:'k'+i,score:i,people:6,label:'2026. 1. '+(i+1)+'.'})),0]);
 const sHash='s'+zlib.deflateRawSync(json).toString('base64url');
 const sSent=network.length,sShort=await links.shortenLink(origin+'/ibang/stats.html#'+sHash,send);
 assert.match(sShort,/\/ibang\/#[A-Za-z0-9]{18}$/);
 assert.ok(network[sSent].payload.length<sHash.length*1.2,'s 주소는 두 번 base64가 되지 않음');
 const back=(await links.resolveShortLink(new URL(sShort).hash,send)).slice(1);
 assert.equal(back[0],'s');
 assert.equal(zlib.inflateRawSync(Buffer.from(back.slice(1),'base64url')).toString(),json);
 /* 예전 v1 주소(#t=코드22.열쇠22)도 열림 */
 const kb=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),b64=x=>Buffer.from(x).toString('base64url');
 const ck=await crypto.subtle.importKey('raw',kb,'AES-GCM',false,['encrypt']);
 const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode('ibang/certificate-link/v1')},ck,new TextEncoder().encode(card)));
 const oldCode='a'.repeat(22);store.set(oldCode,b64(iv)+'.'+b64(ct));
 assert.equal(await links.resolveShortLink('#t='+oldCode+'.'+b64(kb),send),'#'+card);
 const post=(body,source=origin)=>handler(new Request(origin,{method:'POST',headers:{origin:source},body:JSON.stringify(body)}));
 assert.equal((await post({payload:card})).status,400);
 assert.equal((await post({payload:'a'.repeat(5000)})).status,400);
 assert.equal((await post({payload:'a'.repeat(20000)})).status,400);
 assert.equal((await post({code},'https://example.invalid')).status,403);
 limited=true;
 await assert.rejects(links.shortenLink(long,send));
 delete env.CERT_LINKS_ENABLED;
 assert.equal((await post({code})).status,503);
 console.log('Encrypted short link round trip, private fragments, invalid inputs, quota and opt-in passed');

 if(process.argv.includes('--sql')){
  const {PGlite}=require('@electric-sql/pglite'),db=new PGlite();
  try{
   await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
   await db.exec(fs.readFileSync(__dirname+'/../supabase/migrations/20261211000300_certificate_links.sql','utf8'));
   await db.exec(fs.readFileSync(__dirname+'/../supabase/migrations/20261221000100_short_links_v2.sql','utf8'));
   const payload=store.get(code);
   await db.exec('set role anon');
   await assert.rejects(db.query('select * from public.ibang_links'),{code:'42501'});
   await assert.rejects(db.query('select public.ibang_put_cert_link($1,$2)',[code,payload]),{code:'42501'});
   await db.exec('set role service_role');
   for(let i=0;i<31;i++){
    const actual=await db.query('select public.ibang_put_cert_link($1,$2) as ok',[String(i).padStart(22,'0'),payload]);
    assert.equal(actual.rows[0].ok,i<30);
   }
   assert.equal((await db.query('select count(*)::int AS n from public.ibang_links')).rows[0].n,30);
   await db.exec('reset role');await db.exec("delete from public.ibang_link_write_quota");await db.exec('set role service_role');
   assert.equal((await db.query('select public.ibang_put_cert_link($1,$2) as ok',['Ab3dE9',store.get(code)])).rows[0].ok,true);
   await assert.rejects(db.query('select public.ibang_put_cert_link($1,$2) as ok',['Ab3d-9',store.get(code)]));
   console.log('Short links PostgreSQL migration, grants and atomic quota passed');
  }finally{await db.close();}
 }
}
test().catch(e=>{console.error(e);process.exitCode=1;});

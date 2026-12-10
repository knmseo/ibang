const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const links=require('./cert-links.js');

async function test(){
 const env={CERT_LINKS_ENABLED:'true',SUPABASE_URL:'local',SUPABASE_SERVICE_ROLE_KEY:'mock'};
 const origin='https://knmseo.github.io',store=new Map(),network=[];
 let handler,limited=false;
 const script=fs.readFileSync(__dirname+'/supabase/functions/certificate-links/index.ts','utf8').replace(/^import .*;$/m,'');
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
 const [,code,key]=new URL(short).hash.match(/^#t=(.+)\.(.+)$/);
 assert.ok(!JSON.stringify(network).includes(key));
 await assert.rejects(links.resolveShortLink('#t='+code+'.'+(key.startsWith('a')?'b':'a')+key.slice(1),send));
 await assert.rejects(links.resolveShortLink('#t='+('z'.repeat(22))+'.'+key,send));
 await assert.rejects(links.resolveShortLink('#t=invalid',send));
 const post=(body,source=origin)=>handler(new Request(origin,{method:'POST',headers:{origin:source},body:JSON.stringify(body)}));
 assert.equal((await post({payload:card})).status,400);
 assert.equal((await post({payload:'a'.repeat(5000)})).status,400);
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
   await db.exec(fs.readFileSync(__dirname+'/supabase/migrations/20261211000300_certificate_links.sql','utf8'));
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
   console.log('Short links PostgreSQL migration, grants and atomic quota passed');
  }finally{await db.close();}
 }
}
test().catch(e=>{console.error(e);process.exitCode=1;});

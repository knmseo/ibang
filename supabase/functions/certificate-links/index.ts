import { createClient } from "npm:@supabase/supabase-js@2";

const env=(key:string)=>Deno.env.get(key)||"";
/* v2 코드 6자(base62) · v1 코드 22자(예전 주소). 암호문 v2는 '2.<압축 0|1>.<iv>.<본문>', v1은 '<iv>.<본문>' */
const CODE=/^(?:[A-Za-z0-9]{6}|[A-Za-z0-9_-]{22})$/;
const SEALED=/^(?:2\.[01]\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,15980})$/;
const MAX_BODY=16100;
const B62="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const randomCode=()=>{let out="";while(out.length<6)for(const b of crypto.getRandomValues(new Uint8Array(12)))if(b<248&&out.length<6)out+=B62[b%62];return out;};

async function readBody(req:Request){
 if(!req.body||Number(req.headers.get("content-length"))>MAX_BODY)return null;
 const reader=req.body.getReader(),bytes=new Uint8Array(MAX_BODY);
 let size=0;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   if(size+value.length>MAX_BODY){await reader.cancel();return null;}
   bytes.set(value,size);size+=value.length;
  }
  return JSON.parse(new TextDecoder().decode(bytes.subarray(0,size)));
 }catch{return null;}finally{reader.releaseLock();}
}
Deno.serve(async req=>{
 /* 허용 출처: 쉼표로 여럿(thisbang.com과 github.io 둘 다) */
 const allowed=(env("CERT_LINKS_ORIGIN")||"https://thisbang.com,https://www.thisbang.com,https://knmseo.github.io").split(",").map(x=>x.trim()),origin=req.headers.get("origin")||"";
 const headers={"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":origin,
  "Access-Control-Allow-Headers":"content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
 const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers});
 if(!allowed.includes(origin))return reply(403,{error:"origin"});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply(405,{error:"method"});
 const url=env("SUPABASE_URL"),key=env("SUPABASE_SERVICE_ROLE_KEY");
 if(env("CERT_LINKS_ENABLED")!=="true"||!url||!key)return reply(503,{error:"unavailable"});
 const body=await readBody(req);
 if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==1)return reply(400,{error:"invalid_request"});
 try{
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  if(typeof body.payload==="string"&&SEALED.test(body.payload)){
   /* 6자 코드가 겹치면(드묾) 새로 뽑아 다시 */
   for(let i=0;i<5;i++){
    const code=randomCode();
    const {data,error}=await db.rpc("ibang_put_cert_link",{p_code:code,p_payload:body.payload});
    if(error&&error.code==="23505")continue;
    if(error)return reply(503,{error:"unavailable"});
    return data===true?reply(201,{code}):reply(429,{error:"write_limit"});
   }
   return reply(503,{error:"unavailable"});
  }
  if(typeof body.code==="string"&&CODE.test(body.code)){
   const {data,error}=await db.from("ibang_links").select("payload").eq("code",body.code).maybeSingle();
   if(error)return reply(503,{error:"unavailable"});
   return data?reply(200,{payload:data.payload}):reply(404,{error:"unknown_code"});
  }
  return reply(400,{error:"invalid_request"});
 }catch{return reply(503,{error:"unavailable"});}
});

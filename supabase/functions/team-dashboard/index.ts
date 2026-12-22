import { createClient } from "npm:@supabase/supabase-js@2";

/* 팀 대시보드 숫자(thisbang.com/team.html). 팀 비밀번호(비밀값 TEAM_DASHBOARD_PASSWORD)가 맞을 때만
   ibang_team_dashboard(기간)의 집계를 돌려줌. 비밀번호 시도는 1분에 30번까지(DB에서 셈). */
const origin="https://thisbang.com";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS",
  "Access-Control-Allow-Headers":"apikey, content-type","Vary":"Origin","Cache-Control":"no-store"};
const reply=(status:number,body?:unknown)=>new Response(body===undefined?null:JSON.stringify(body),
  {status,headers:body===undefined?headers:{...headers,"Content-Type":"application/json"}});
const ymd=/^\d{4}-\d{2}-\d{2}$/;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const day=(s:string)=>new Date(s+"T00:00:00Z").getTime();

async function same(a:string,b:string){
 const enc=new TextEncoder(),[x,y]=await Promise.all([a,b].map(s=>crypto.subtle.digest("SHA-256",enc.encode(s))));
 const p=new Uint8Array(x),q=new Uint8Array(y);let d=0;for(let i=0;i<p.length;i++)d|=p[i]^q[i];return d===0;
}

Deno.serve(async req=>{
 if(req.headers.get("origin")!==origin)return reply(403);
 if(req.method==="OPTIONS")return reply(204);
 if(req.method!=="POST")return reply(405);
 if(Number(req.headers.get("content-length"))>300)return reply(400);
 let input;
 try{input=JSON.parse((await req.text()).slice(0,300));}catch{return reply(400);}
 const {password,from,to,device}=input||{};
 if(device!=null&&(typeof device!=="string"||!uuid.test(device)))return reply(400);
 if(typeof password!=="string"||password.length>200||typeof from!=="string"||typeof to!=="string"||!ymd.test(from)||!ymd.test(to))return reply(400);
 const span=(day(to)-day(from))/864e5;
 if(!(span>=0&&span<=400))return reply(400);
 const secret=Deno.env.get("TEAM_DASHBOARD_PASSWORD")||"";
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(secret.length<8||!url||!key)return reply(503);
 try{
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const gate=await db.rpc("ibang_team_login_attempt");
  if(gate.error)return reply(503);
  if(gate.data!==true)return reply(429);
  if(!await same(password,secret))return reply(401);
  if(device)await db.rpc("ibang_team_mark",{p_device:device}); /* 팀 기기(대시보드에 들어온 브라우저)는 모든 숫자에서 뺌 */
  const {data,error}=await db.rpc("ibang_team_dashboard",{p_from:from,p_to:to});
  return error?reply(503):reply(200,data);
 }catch{return reply(503);}
});

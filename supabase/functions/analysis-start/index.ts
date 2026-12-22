import { createClient } from "npm:@supabase/supabase-js@2";

/* 받는 것 세 가지 (대화 · 이름 · 방 정보는 없음):
   - 이벤트: {ev, prop?, prop2?, device?}  ev = 정해진 이름, prop = 짧은 낱말(유입 · 올린 앱 · 방 크기 구간 · 화면 종류)
   - 분석 시작: {id, device?}  id = 업로드마다 새 무작위 번호, device = 브라우저에 저장한 무작위 기기 번호(팀 대시보드의 '사용자')
   - 광고 노출: {ad, place, status, device?}  ad = AdSense 광고 단위 번호 */
const origin="https://thisbang.com";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS",
  "Access-Control-Allow-Headers":"apikey, content-type","Vary":"Origin","Cache-Control":"no-store"};
const empty=(status:number)=>new Response(null,{status,headers});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAX=240;
const EVENTS=['visit','upload_start','upload_error','analysis_done','stats_finished','certs_open','card_image','card_link','pack_link','shared_open'];
const word=(v:unknown)=>v==null||(typeof v==="string"&&/^[a-z0-9_-]{1,16}$/.test(v));
const only=(o:Record<string,unknown>,need:string[],opt:string[])=>need.every(k=>k in o)&&Object.keys(o).every(k=>need.includes(k)||opt.includes(k));

Deno.serve(async req=>{
 if(req.headers.get("origin")!==origin)return empty(403);
 if(req.method==="OPTIONS")return empty(204);
 if(req.method!=="POST")return empty(405);
 if(Deno.env.get("ECONOMICS_METRICS_ENABLED")!=="true")return empty(503);
 if(!req.body||Number(req.headers.get("content-length"))>MAX)return empty(400);
 const reader=req.body.getReader(),bytes=new Uint8Array(MAX);
 let size=0,input;
 try{
  for(;;){
   const {value,done}=await reader.read();
   if(done)break;
   if(value.length>bytes.length-size){await reader.cancel();return empty(400);}
   bytes.set(value,size);size+=value.length;
  }
  input=JSON.parse(new TextDecoder().decode(bytes.subarray(0,size)));
 }catch{return empty(400);}finally{reader.releaseLock();}
 if(!input||typeof input!=="object"||Array.isArray(input))return empty(400);
 if(input.device!=null&&(typeof input.device!=="string"||!uuid.test(input.device)))return empty(400);
 const device=input.device??null;
 let call:[string,Record<string,unknown>];
 if(only(input,["id"],["device"])){
  if(typeof input.id!=="string"||!uuid.test(input.id))return empty(400);
  call=["ibang_count_analysis_start",{p_id:input.id,p_device:device}];
 }else if(only(input,["ad","place","status"],["device"])){
  if(typeof input.ad!=="string"||!/^\d{1,16}$/.test(input.ad)||!["card","bottom"].includes(input.place)||!["filled","unfilled","unknown"].includes(input.status))return empty(400);
  call=["ibang_count_ad_view",{p_device:device,p_unit:input.ad,p_place:input.place,p_status:input.status}];
 }else if(only(input,["ev"],["prop","prop2","device"])){
  if(!EVENTS.includes(input.ev)||!word(input.prop)||!word(input.prop2))return empty(400);
  call=["ibang_count_event",{p_device:device,p_ev:input.ev,p_prop:input.prop??null,p_prop2:input.prop2??null}];
 }else return empty(400);
 try{
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)return empty(503);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.rpc(call[0],call[1]);
  if(error?.code==="P0031")return empty(429);
  return empty(!error&&data===true?204:503);
 }catch{return empty(503);}
});

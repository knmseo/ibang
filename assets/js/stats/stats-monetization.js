/* Ads and measurement run only for production analysis sessions. */
(function(root){
'use strict';
const validClient=value=>typeof value==='string'&&/^ca-pub-\d{16}$/.test(value);
const validUnit=value=>typeof value==='string'&&/^\d{1,16}$/.test(value);

/* 쿠팡 파트너스: 번호 두 개가 다 맞아야 켜짐. 한국어 화면에서만(쿠팡은 한국 쇼핑몰) */
const validCoupang=c=>!!c&&/^\d{1,16}$/.test(c.id)&&/^AF\d{4,12}$/.test(c.trackingCode);

function create(config,live,options){
 const coupang=live&&options?.korean===true&&validCoupang(config?.coupang)?config.coupang:null;
 const client=live&&validClient(config?.adsenseClient)?config.adsenseClient:'';
 const seen=new WeakSet(),slots=new Map(),inFlight=new Set();
 let scriptAdded=false;
 const measure=live&&config?.measureStarts===true&&!!config.metricsPublicKey&&!!config?.functions?.analysisStart,devices=measure&&config.measureDevices===true;
 /* 팀 대시보드의 '사용자' = 이 브라우저의 무작위 기기 번호(대화 · 이름과 무관). 운영 주소에서만 만들고 보냄 */
 function device(){
  try{
   let id=root.localStorage.getItem('ibang-device');
   if(!id||!/^[0-9a-f-]{36}$/.test(id)){id=root.crypto.randomUUID();root.localStorage.setItem('ibang-device',id);}
   return id;
  }catch{return null;}
 }
 function send(body){
  return root.fetch(config.functions.analysisStart,{method:'POST',
   headers:{'Content-Type':'application/json',apikey:config.metricsPublicKey},body:JSON.stringify(body),credentials:'omit',
   referrerPolicy:'no-referrer',keepalive:true});
 }
 /* 광고 노출 1번 = 광고 칸이 광고를 요청한 순간. AdSense가 채웠는지(data-ad-status)를 8초까지 기다렸다가 보냄 */
 function countAd(ad,unit,place){
  if(!devices||!root.MutationObserver||!root.setTimeout)return;
  let done=false;
  const finish=status=>{if(done)return;done=true;watch.disconnect();const d=device();send(d?{ad:unit,place,status,device:d}:{ad:unit,place,status}).catch(()=>{});};
  /* 'filled'는 AdSense 표시 + 실제 광고 틀(iframe)에 높이가 있을 때만. 승인 전 · 빈 광고는 unfilled */
  const shown=()=>{const f=ad.querySelector&&ad.querySelector('iframe');return !!f&&f.offsetHeight>0;};
  const read=()=>{const v=ad.getAttribute&&ad.getAttribute('data-ad-status');if(v==='unfilled')finish(v);else if(v==='filled')root.setTimeout(()=>finish(shown()?'filled':'unfilled'),500);};
  const watch=new root.MutationObserver(read);
  watch.observe(ad,{attributes:true,attributeFilter:['data-ad-status']});
  read();root.setTimeout(()=>finish('unknown'),8000);
 }
 function loadScript(){
  if(scriptAdded)return;
  const script=document.createElement('script');
  script.async=true;
  script.crossOrigin='anonymous';
  const url=new URL('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
  url.searchParams.set('client',client);
  script.src=url.href;
  document.head.append(script);
  scriptAdded=true;
 }
 function mount(element,{unit,format,place}){
  if(seen.has(element))return;
  seen.add(element);
  loadScript();
  const ad=document.createElement('ins');
  ad.className='adsbygoogle';
  ad.style.display='block';
  ad.dataset.adClient=client;
  ad.dataset.adSlot=unit;
  ad.dataset.adFormat=format;
  ad.dataset.fullWidthResponsive='true';
  element.replaceChildren(ad);
  try{(root.adsbygoogle=root.adsbygoogle||[]).push({});countAd(ad,unit,place);}
  catch{element.dataset.adFailed='true';element.replaceChildren();}
 }
 /* 쿠팡이 준 배너를 그대로 칸 크기에 맞춰 보여 줌. 위에 덮거나 누르게 유도하는 장식은 금지(쿠팡 정책) */
 function mountCoupang(element,{place}){
  if(seen.has(element))return;
  seen.add(element);
  element.classList.add('ad-cp'); // 크기를 재기 전에
  const url=new URL('https://ads-partners.coupang.com/widgets.html'),frame=document.createElement('iframe'),label=document.createElement('span');
  const width=Math.round(element.clientWidth)||320,height=Math.max(80,(Math.round(element.clientHeight)||120)-20);
  for(const [k,v] of Object.entries({id:coupang.id,template:'carousel',trackingCode:coupang.trackingCode,subId:'',width,height,tsource:''}))url.searchParams.set(k,v);
  label.className='cp-label';label.textContent='광고 · 쿠팡 파트너스';
  frame.className='cp-frame';frame.title='쿠팡 파트너스 광고';
  frame.referrerPolicy='origin'; // 사이트 주소만. 방 번호가 든 전체 주소는 보내지 않음
  frame.setAttribute('scrolling','no');frame.setAttribute('frameborder','0');
  if(devices&&root.setTimeout){
   let done=false;
   const finish=status=>{if(done)return;done=true;const d=device(),body={ad:coupang.id,place,status};if(d)body.device=d;send(body).catch(()=>{});};
   frame.onload=()=>finish('filled');root.setTimeout(()=>finish('unknown'),8000);
  }
  frame.src=url.href;
  element.replaceChildren(label,frame);
 }
 const observer=(client||coupang)&&root.IntersectionObserver?new root.IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting||entry.target.hidden||document.visibilityState!=='visible')continue;
   const placement=slots.get(entry.target);
   if(!placement)continue;
   observer.unobserve(entry.target);
   slots.delete(entry.target);
   if(placement.coupang)mountCoupang(entry.target,placement);else mount(entry.target,placement);
  }
 },{rootMargin:'0px 0px 700px 0px',threshold:0}):null; /* 화면 아래 700px 전에 미리 붙여서, 광고 크기가 바뀌어도 보는 화면은 흔들리지 않음 */

 function observe(element,unit,format,place){
  if(!client||!observer||!element||!validUnit(unit))return false;
  if(seen.has(element)||slots.has(element))return true;
  slots.set(element,{unit,format,place});
  observer.observe(element);
  return true;
 }
 function observeCoupang(element,place){
  if(!observer||!element)return false;
  if(seen.has(element)||slots.has(element))return true;
  slots.set(element,{coupang:true,place});
  observer.observe(element);
  return true;
 }
 const approved=config?.adsenseApproved===true,useCoupang=i=>!!coupang&&(!approved||i%2===0); // 승인 전에는 모두 쿠팡, 뒤에는 번갈아
 function placements(cardSlots,banner){
  return {
   coupang:cardSlots.some((_,i)=>useCoupang(i)), // 대가성 문구를 보여야 하는지
   cards:cardSlots.map((element,i)=>{if(useCoupang(i))return observeCoupang(element,'card');if(!approved)return false;const units=config?.statsCardUnits||[];return observe(element,units[i%Math.max(1,units.length)],'horizontal','card');}), // 통계 카드마다 광고 하나 (Hans 요청)
   bottom:observe(banner,config?.bottomBannerUnit,'rectangle','bottom')
  };
 }
 async function recordStart(session){
  if(!measure||!session)return;
  // A separate random ID deduplicates delivery across reloads. The analysis
  // session ID is used only as a local sessionStorage key and is never sent.
  const key='ibang-analysis-start:'+session;
  if(inFlight.has(key))return;
  inFlight.add(key);
  try{
   const previous=root.sessionStorage.getItem(key);
   if(previous==='sent')return;
   const id=previous||root.crypto.randomUUID();
   root.sessionStorage.setItem(key,id);
   const d=devices?device():null,response=await send(d?{id,device:d}:{id});
   if(response.ok)root.sessionStorage.setItem(key,'sent');
  }catch{}finally{inFlight.delete(key);}
 }
 return {placements,recordStart};
}
const api={create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.IBStatsMonetization=api;
})(typeof self!=='undefined'?self:globalThis);

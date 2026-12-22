/* 정리 작업용 화면 기준선: 페이지마다 보이는 글 · SVG 그림 · 카드 수를 해시로 비교 (1280px · 390px).
   node golden-browser.test.js           → 기준선과 비교
   node golden-browser.test.js --write   → 기준선 다시 씀
   스크린숏은 /tmp/ibang-shots/<폭>/ 에 남음. 다르면 /tmp/ibang-golden-browser/ 에 지금 결과. */
'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),FILE=path.join(__dirname,'golden-browser.json'),write=process.argv.includes('--write');
const mime={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'};
function serve(){
 return http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const asset=path.resolve(ROOT,decodeURIComponent(url.pathname).replace(/^\/ibang\//,'').replace(/(^|\/)$/,'$1index.html'));
  if(!url.pathname.startsWith('/ibang/')||!asset.startsWith(ROOT+'/'))return res.writeHead(404),res.end();
  fs.readFile(asset,(e,b)=>{if(e)return res.writeHead(404),res.end();res.writeHead(200,{'content-type':mime[path.extname(asset).slice(1)]||'application/octet-stream'});res.end(b);});
 });
}
const ready={
 stats:p=>p.waitForFunction(()=>document.querySelectorAll('#track>.card:not(.sk)').length>0&&!document.getElementById('go').disabled,null,{timeout:60000}),
 certs:async p=>{
  await p.waitForFunction(()=>document.querySelector('#rep [data-ib-box]')||document.querySelector('#mine [data-ib-box]')||document.querySelector('#awShow')&&!document.querySelector('#awShow').hidden,null,{timeout:60000});
  await p.locator('#awShow').waitFor({state:'visible',timeout:1500}).catch(()=>{});
  if(await p.locator('#awShow').isVisible())await p.locator('#awSkip').click();
 }
};
const PAGES=[
 ['index-ko','index.html?lang=ko'],['index-en','index.html?lang=en'],['how','how.html'],['inside','inside.html'],
 ['privacy','privacy.html'],['terms','terms.html'],['guide','guide/index.html'],['guide-kakao','guide/kakaotalk.html'],
 ['stats-group','stats.html?room=group',ready.stats],['stats-duo','stats.html?room=duo',ready.stats],
 ['certs-group','certs.html?room=group',ready.certs],['certs-group-me','certs.html?room=group&view=me',ready.certs],['certs-duo','certs.html?room=duo',ready.certs],
 ['lab','lab/index.html'],['lab-pack','lab/pack.html']
];
const sha=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16);
(async()=>{
 const server=serve();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/ibang/';
 const browser=await chromium.launch({executablePath:process.env.IBANG_CHROMIUM||'/usr/bin/chromium'});
 const want=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE,'utf8')):{},got={},errs=[];let bad=0;
 try{
  for(const width of [1280,390]){
   const shots=(process.env.IBANG_SHOTS||'/tmp/ibang-shots')+'/'+width;fs.mkdirSync(shots,{recursive:true});
   for(const [name,url,wait] of PAGES){
    const ctx=await browser.newContext({viewport:{width,height:900},locale:'ko-KR',reducedMotion:'reduce'});
    const page=await ctx.newPage();
    page.on('pageerror',e=>errs.push(name+'@'+width+': '+e.message));
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
    await page.goto(base+url,{waitUntil:'load'});
    if(wait)await wait(page);
    /* 그림이 다 그려질 때까지: SVG 수와 글이 1.5초 동안 안 바뀌면 (최대 20초) */
    const settle=async()=>{let last='',same=0;
     for(let t=0;t<40&&same<3;t++){await page.waitForTimeout(500);const now=await page.evaluate(()=>document.querySelectorAll('svg').length+'|'+document.body.innerText.length);same=now===last?same+1:0;last=now;}};
    await settle();
    /* 시상식 전체 화면이 늦게 뜨면 여기서 건너뛰고 다시 기다림 */
    if(await page.locator('#awShow').isVisible().catch(()=>false)){await page.locator('#awSkip').click();await settle();}
    const snap=await page.evaluate(VERSION=>{
     const text=document.body.innerText.replace(/\s+/g,' ').trim().split(VERSION).join('VERSION'); /* 버전 숫자는 합칠 때마다 바뀜 */
     /* 질감 카드는 그림을 언제 PNG로 굽느냐가 그때그때 다름: 구운 것은 원래 SVG(_fxSrc)로 바꿔 비교 */
     const ser=new XMLSerializer(),xml=x=>x.replace(/^<svg(?![^>]*xmlns=)/,'<svg xmlns="http://www.w3.org/2000/svg"');
     let svgs=[...document.querySelectorAll('svg, img.lab-raster')].map(e=>{
      if(e.tagName==='IMG'){const c=e.closest('.lab-fx');return c&&c._fxSrc||'raster';}
      const c=e.closest('.lab-fx');if(c&&c._fxSrc&&e.parentElement&&e.parentElement.classList.contains('tc-gen'))return c._fxSrc;
      return xml(ser.serializeToString(e));
     }).map(x=>x.replace(/\s+/g,' '));
     /* 무작위로 만든 id(그라데이션 · 마스크)는 나온 순서대로 바꿔 비교 */
     const ids=new Map();svgs=svgs.map(x=>x.replace(/\bid="([^"]+)"/g,(m,id)=>{if(!ids.has(id))ids.set(id,'i'+ids.size);return 'id="'+ids.get(id)+'"';}));
     svgs=svgs.map(x=>x.replace(/#([A-Za-z_][\w-]*)/g,(m,id)=>ids.has(id)?'#'+ids.get(id):m));
     const count=s=>document.querySelectorAll(s).length;
     return {text,svgs,counts:{card:count('.card'),box:count('[data-ib-box]'),canvas:count('canvas')}};
    },require('../version.json').version);
    /* 통계 격자: 카드 · 광고가 서로 겹치면 안 됨 (PC 조적식 줄 수를 모바일 벤토가 지웠던 회귀) */
    const overlaps=await page.evaluate(()=>{const r=[...document.querySelectorAll('.track>.card[data-kind],.track>.ad')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect());let c=0;
     for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++){const a=r[i],b=r[j];if(a.left<b.right-2&&b.left<a.right-2&&a.top<b.bottom-2&&b.top<a.bottom-2)c++;}return c;});
    if(overlaps)errs.push(name+'@'+width+': '+overlaps+' overlapping stat cards');
    /* PC: 빈틈 채우느라 늘린 카드가 원래보다 30% 넘게 커지면 안 됨 (속이 텅 빈 카드) */
    const stretched=await page.evaluate(()=>[...document.querySelectorAll('.track>.card.fill')].filter(c=>c.offsetParent).map(c=>[c.dataset.kind,c.offsetHeight/c.querySelector('.cf').offsetHeight]).filter(x=>x[1]>1.3));
    for(const x of stretched)errs.push(name+'@'+width+': '+x[0]+' stretched x'+x[1].toFixed(2));
    /* 모바일 이야기: 장 제목 · 요약 장이 장마다 있고, 진행 막대 칸 수 = 장 수 */
    const story=await page.evaluate(()=>{const t=document.querySelector('.track.story');if(!t)return null;return {ins:t.querySelectorAll(':scope>.ch-in').length,sums:t.querySelectorAll(':scope>.ch-sum').length,prog:document.querySelectorAll('.st-prog span').length};});
    if(story&&(story.ins!==story.sums||!story.ins))errs.push(name+'@'+width+': story chapters '+JSON.stringify(story));
    await page.screenshot({path:shots+'/'+name+'.png',fullPage:true});
    const key=name+'@'+width,h={text:sha(snap.text),svg:sha(snap.svgs.join('\n')),counts:JSON.stringify(snap.counts)};
    got[key]=h;
    if(!write&&JSON.stringify(want[key])!==JSON.stringify(h)){
     bad++;fs.mkdirSync('/tmp/ibang-golden-browser',{recursive:true});
     fs.writeFileSync('/tmp/ibang-golden-browser/'+key+'.json',JSON.stringify(snap,null,1));
     console.log('changed:',key,JSON.stringify(want[key]),'→',JSON.stringify(h));
    }
    await ctx.close();
   }
  }
 }finally{await browser.close();server.close();}
 if(errs.length)console.log('page errors:\n '+errs.join('\n '));
 if(write){fs.writeFileSync(FILE,JSON.stringify(got,null,1)+'\n');console.log('browser golden written',Object.keys(got).length);}
 else{assert.equal(bad,0,bad+' pages changed');assert.equal(errs.length,0,'page errors');console.log('browser golden unchanged ('+Object.keys(got).length+' views)');}
})().catch(e=>{console.error(e);process.exit(1);});

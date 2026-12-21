/* 정리 작업용 화면 기준선: 페이지마다 보이는 글 · SVG 그림 · 카드 수를 해시로 비교 (1280px · 390px).
   node golden-browser.test.js           → 기준선과 비교
   node golden-browser.test.js --write   → 기준선 다시 씀
   스크린숏은 /tmp/ibang-shots/<폭>/ 에 남음. 다르면 /tmp/ibang-golden-browser/ 에 지금 결과. */
'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const ROOT=__dirname,FILE=path.join(ROOT,'golden-browser.json'),write=process.argv.includes('--write');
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
   const shots='/tmp/ibang-shots/'+width;fs.mkdirSync(shots,{recursive:true});
   for(const [name,url,wait] of PAGES){
    const ctx=await browser.newContext({viewport:{width,height:900},locale:'ko-KR',reducedMotion:'reduce'});
    const page=await ctx.newPage();
    page.on('pageerror',e=>errs.push(name+'@'+width+': '+e.message));
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
    await page.goto(base+url,{waitUntil:'load'});
    if(wait)await wait(page);
    await page.waitForTimeout(2500);
    const snap=await page.evaluate(()=>{
     const text=document.body.innerText.replace(/\s+/g,' ').trim();
     let svgs=[...document.querySelectorAll('svg')].map(s=>s.outerHTML.replace(/\s+/g,' '));
     /* 무작위로 만든 id(그라데이션 · 마스크)는 나온 순서대로 바꿔 비교 */
     const ids=new Map();svgs=svgs.map(x=>x.replace(/\bid="([^"]+)"/g,(m,id)=>{if(!ids.has(id))ids.set(id,'i'+ids.size);return 'id="'+ids.get(id)+'"';}));
     svgs=svgs.map(x=>x.replace(/#([A-Za-z_][\w-]*)/g,(m,id)=>ids.has(id)?'#'+ids.get(id):m));
     const count=s=>document.querySelectorAll(s).length;
     return {text,svgs,counts:{card:count('.card'),box:count('[data-ib-box]'),canvas:count('canvas')}};
    });
    await page.screenshot({path:shots+'/'+name+'.png',fullPage:false});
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

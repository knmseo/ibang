const assert=require('node:assert/strict');
// 흐름(12-23): 방 이름 → 사람별 칭호(저절로 차례로 열림) → '다음 · 시상식' → 시상식 → 세부 수치(stats ?feed=1)
async function statsToEnd(page){
 for(let t=0;t<600;t++){ /* 칭호로 바로 넘어가면 페이지가 바뀌므로 직접 확인 */
  const ok=await page.evaluate(()=>/certs\.html/.test(location.href)||!!document.querySelector('#roomGo')&&!document.getElementById('roomScreen').hidden||document.querySelectorAll('#track>.card:not(.sk)').length>0&&!document.getElementById('go').disabled).catch(()=>false);
  if(ok)break;await page.waitForTimeout(100);
 }
 if(!/feed=1/.test(page.url())&&!/certs\.html/.test(page.url())&&await page.locator('#roomGo').isVisible()){
  assert.equal(await page.locator('#roomGo').textContent(),'우리 방 칭호 보기 →');
  await page.locator('#roomGo').click();
 }
 if(!/feed=1/.test(page.url())){
  await page.waitForURL('**/certs.html*');
  await page.locator('#mine .tt-row').first().waitFor();
  await page.locator('#flowGo.on').waitFor({timeout:15000});
  assert.equal(await page.getByText('칭호를 눌러보세요').count(),1); /* 안내는 이 한 줄만 */
  assert.equal(await page.locator('.flow-bar [data-step]').count()>=3,true); /* 단계 막대 */
  const lbl=await page.locator('#flowGo').textContent();
  await page.locator('#flowGo').click();
  if(/시상식/.test(lbl)){await page.locator('#awShow').waitFor();await page.locator('#awNext').click();}
  await page.waitForURL('**/stats.html*feed=1*');
 }
 await page.waitForFunction(()=>document.querySelectorAll('#track>.card:not(.sk)').length>0&&!document.getElementById('go').disabled);
 assert.equal(await page.locator('#roomScreen').isVisible(),false);
 const feed=await page.evaluate(()=>({cards:document.querySelectorAll('#track>.card').length,ads:document.querySelectorAll('#track>.ad').length}));
 assert.equal(await page.evaluate(()=>document.querySelectorAll('#track>.ad').length),0); // 통계 카드 사이 광고 없음 (Hans 12-24): 장 표지 위 · 마지막 장에만
 if(await page.locator('.pg-next').isVisible()){await page.locator('.pg-next').click();assert.equal(await page.locator('#feedHead h1').textContent(),'세부 수치');} /* PC는 두 쪽 */
 await page.locator('#go').scrollIntoViewIfNeeded();
}
/* 통계 → 칭호: PC는 아래 버튼, 모바일은 위 단계 막대의 '칭호' (아래 버튼은 공유하기) */
/* 팩 링크 공유 (버튼은 없앰, 같은 동작을 직접) */
async function sharePackNow(page){await page.evaluate(()=>IB.sharePack().then(r=>{if(r==='copied')IB.toast('링크를 복사했어요');}).catch(e=>IB.toast(IB.shareFailText(e))));}
async function toCerts(page){if(await page.locator('#go.go-share').count())await page.locator('.flow-bar a[data-step="1"]').click();else await page.locator('#go').click();}
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const ROOT=path.join(__dirname,'..'); /* 사이트 맨 위 */
const {chromium}=require('playwright');
const {sparseZIP}=require('./zip.test');
const {version}=require('../version.json');

function serve(){
 const mime={html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json'};
 return http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const asset=path.resolve(ROOT,url.pathname.replace(/^\/ibang\//,'').replace(/(^|\/)$/,'$1index.html')); /* GitHub Pages처럼 폴더 주소는 index.html */
  if(!url.pathname.startsWith('/ibang/')||!asset.startsWith(ROOT+'/')){res.writeHead(404);res.end();return;}
  try{
   let payload=await fs.readFile(asset);
   res.writeHead(200,{'content-type':mime[path.extname(asset).slice(1)]||'application/octet-stream'});res.end(payload);
  }catch{res.writeHead(404);res.end();}
 });
}
function instagramFixture(directory,prefix,preferredHTML=false){
 const start=new Date(2026,1,10,2).getTime();
 const make=(title,days)=>({
  title,participants:[{name:'Fixture A'},{name:'Fixture B'}],
  messages:Array.from({length:days*40},(_,i)=>({
   sender_name:i%2?'Fixture B':'Fixture A',
   timestamp_ms:start+Math.floor(i/40)*86400000+i%40*60000,content:'Synthetic private fixture ㅋㅋ ㅋ'
  }))
 });
 const data=make('Preferred fixture',6);
 for(const [i,m] of data.messages.entries()){
  if(!(i%2)&&i%40<8)m.content='ㄱㄱ';
  if(i%40>=8&&i%40<12)m.content='구름콕';
 }
 // A local scene: Fixture A announces focus mode, then comes back nine minutes later.
 const focusAt=start+5*86400000+41*60000;
 data.messages.push({sender_name:'Fixture A',timestamp_ms:focusAt,content:'나 공부하러 간다 폰 끈다'},
  {sender_name:'Fixture A',timestamp_ms:focusAt+9*60000,content:'근데 이거 봤어?'});
 data.participants.push({name:'Fixture C'});
 data.messages.splice(7,0,{sender_name:'Fixture C',timestamp_ms:start+7*60000,content:'Synthetic appearance'});
 const notice='<div class="_a6-g"><h2 class="_a6-h">Synthetic export notice</h2></div>';
 const html=data.messages.map(m=>{
  const day=new Date(m.timestamp_ms),minute=String(day.getMinutes()).padStart(2,'0');
  return '<div class="_a6-g"><h2 class="_a6-h _a6-i">'+m.sender_name+'</h2>'+
   '<div class="_a6-p">'+m.content+'</div><div class="_a6-o">Feb '+day.getDate()+', 2026 2:'+minute+' am</div></div>';
 }).join('');
 const chosen=preferredHTML?Buffer.from('<title>'+data.title+'</title>'+notice+html):Buffer.from(JSON.stringify(data));
 return sparseZIP([
  {name:'your_instagram_activity/messages/inbox/chosen_1/message_1.'+(preferredHTML?'html':'json'),bytes:chosen,method:8},
  {name:'your_instagram_activity/messages/inbox/other_2/message_1.json',bytes:Buffer.from(JSON.stringify(make('Other fixture',1)))}
 ],directory,prefix);
}
async function verify(browser,base,width,archive){
 const page=await browser.newPage({viewport:{width,height:850},locale:'ko-KR',serviceWorkers:'allow'});
 const errors=[],sealed=new Map();
 let edgeDown=false,otherFunctions=0,counter=0;
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const nativeFetch=window.fetch;
  window.fetch=(resource,options)=>{
   if(typeof resource==='string'&&resource.endsWith('/functions/v1/certificate-links'))resource='/ibang/test-certificate-links';
   return nativeFetch(resource,options);
  };
 });
 await page.route('https://**',route=>{
  const fn=/\/functions\/v1\/([^/?]+)/.exec(new URL(route.request().url()).pathname)?.[1];
  if(fn&&!['analysis-start','certificate-links'].includes(fn))otherFunctions++;
  return route.abort();
 });
 let readCount=0;
 await page.route('**/test-certificate-links',async route=>{
  if(edgeDown)return route.fulfill({status:503,json:{error:'Unavailable'}});
  const payload=route.request().postDataJSON();
  if(payload.code){readCount++;return route.fulfill({json:{payload:sealed.get(payload.code)}});}
  const code=String(++counter).padStart(6,'0');
  sealed.set(code,payload.payload);
  return route.fulfill({status:201,json:{code}});
 });
 let manifest={version},versionStatus=200,versionRequests=0;
 await page.route('**/version.json',route=>{
  versionRequests++;
  return route.fulfill({status:versionStatus,json:manifest});
 });
 const fullWidth=async()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 try{
  await page.goto(base+'index.html?lang=ko');
  assert.equal(await fullWidth(),true);
  /* 처음 온 사람 안내: 앱마다 단계가 나오고, 마지막에 예시 방 결과로 감 */
  await page.locator('[data-tour]').click();
  await page.locator('dialog#tour[open]').waitFor();
  assert.ok(await page.locator('.tr-steps li').count()>=6);
  for(const a of ['insta','line','kakao']){await page.locator(`[data-app=${a}]`).click();assert.ok(await page.locator('.tr-steps li').count()>=6);}
  assert.equal(await page.locator('.tr-go').getAttribute('href'),'stats.html?room=group');
  assert.equal(await page.evaluate(()=>document.querySelector('dialog#tour').scrollWidth<=innerWidth),true);
  await page.locator('.tr-x').click();
  /* 커플 모드: 첫 화면 → 예시 커플, 한 화면에 하나씩(세로 · 가로 넘침 없음) */
  {const cp=await browser.newPage({viewport:{width,height:850},locale:'ko-KR'});
   await cp.goto(base+'couple.html');await cp.locator('[data-open]').click();await cp.locator('dialog#pick[open]').waitFor();
   await cp.goto(base+'couple.html?room=sample');await cp.locator('#cpStory:not([hidden])').waitFor();
   const n=await cp.locator('.sl').count();assert.ok(n>=14&&n<=22,'커플 장 수 '+n);assert.equal(await cp.locator('.sl-score').count(),1,'최종 스코어');assert.ok(await cp.locator('.sl-stat').count()>=3,'기존 통계 카드가 커플 화면에');assert.equal(await cp.locator('.sl-sum').count(),0);assert.equal(await cp.locator('.sl-end .cp-cert .tk3d').count(),1,'커플 인증서');assert.equal(await cp.locator('.sl[data-kind=roomRank],.sl[data-kind=settlement]').count(),0);assert.equal(await cp.locator('.sl-stat .flip-btn,.sl-stat .qp').count(),0);
   for(let i=0;i<n;i++){assert.equal(await cp.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&document.documentElement.scrollWidth<=innerWidth&&[...document.querySelector('.sl.on').children].every(c=>{const r=c.getBoundingClientRect();return !r.height||r.bottom<=innerHeight})),true,'couple slide '+i);await cp.keyboard.press('ArrowRight');}
   assert.equal(await cp.locator('.sl.on #cpShare').count(),1);await cp.close();}
  const versionNumber=page.locator('#siteVersionNumber'),checkVersion=page.locator('#siteVersionCheck');
  const versionStatusText=page.locator('#siteVersionStatus'),openNewVersion=page.locator('#siteVersionUpdate');
  assert.equal(await versionNumber.textContent(),version);
  await page.waitForFunction(()=>!document.querySelector('#siteVersionCheck').disabled);
  assert.equal(versionRequests,1);
  assert.equal(await openNewVersion.isVisible(),false);
  await checkVersion.click();
  await versionStatusText.getByText('최신 버전입니다.').waitFor();
  const [major,minor,patch]=version.split('.');
  manifest={version:[major,minor,+patch+1].join('.')};
  await checkVersion.click();
  await versionStatusText.getByText('새 버전 '+manifest.version).waitFor();
  assert.equal(await versionNumber.textContent(),version);
  assert.equal(new URL(page.url()).searchParams.has('v'),false);
  await Promise.all([
   page.waitForURL(url=>url.searchParams.get('v')===manifest.version),
   openNewVersion.click()
  ]);
  assert.equal(new URL(page.url()).searchParams.has('lang'),false); /* ?lang= 은 저장 후 주소에서 지움 */
  await versionStatusText.getByText('새 버전 '+manifest.version).waitFor();
  manifest={version:'invalid'};
  await checkVersion.click();
  await versionStatusText.getByText('버전을 확인할 수 없어요.').waitFor();
  assert.equal(await openNewVersion.isVisible(),false);
  versionStatus=503;
  await page.goto(base+'index.html?lang=en');
  await page.waitForFunction(()=>!document.querySelector('#siteVersionCheck').disabled);
  assert.equal(await versionNumber.textContent(),version);
  assert.equal(await versionStatusText.textContent(),'');
  await page.getByRole('button',{name:'Check for updates'}).click();
  await versionStatusText.getByText('Could not check for updates.').waitFor();
  await page.goto(base+'index.html?lang=ko');

  await page.locator('[data-open]:visible').first().click();
  /* 앱은 고르지 않음(자동 감지만): 앱 칸 · 날짜 순서 칸이 없고, 앱별 내보내기 가이드로 가는 줄이 있음 */
  assert.equal(await page.locator('[data-app],#uploadFormat,#dateOrder').count(),0);
  assert.equal(await page.locator('.up-guides a').count(),4);
  assert.equal(await page.locator('#inappNote').isVisible(),false);
  assert.match(await page.locator('#uploadFiles').getAttribute('accept'),/\.zip/);
  await page.locator('#uploadFiles').setInputFiles(archive);
  assert.ok(await page.locator('#uploadFiles').evaluate(input=>input.files[0].size>256*1024**2));
  await page.locator('#uploadGo').click();
  await page.getByRole('button',{name:/Preferred fixture/}).waitFor();
  await page.locator('#threadCancel').click();
  await page.waitForFunction(()=>!document.querySelector('#uploadGo').disabled);
  await page.locator('#uploadGo').click();
  await page.getByRole('button',{name:/Preferred fixture/}).click();
  await page.waitForURL('**/stats.html?room=upload*');
  await page.waitForFunction(()=>document.getElementById('stage').textContent.startsWith('분석 완료'));
  assert.equal((await page.locator('#roomName').textContent()).trim(),'Preferred fixture');
  assert.equal(await fullWidth(),true);
  const session=await page.evaluate(()=>ChatStorage.read(ChatStorage.id()));
  assert.equal('raw' in session,false);
  assert.equal(session.pool,'test');
  assert.equal(session.snapshot.result.deferred,true);
  assert.ok(session.snapshot.result.people.every(p=>p.automatic.length===0));
  assert.equal(session.snapshot.result.recap,true);
  assert.equal(session.snapshot.result.evals.length,0); /* 장면 카드 없음(12-23) */
  assert.ok(session.snapshot.result.awards);
  assert.equal(await page.evaluate(()=>localStorage.getItem('ibang-issuance-live')),null);
  // The saved analysis has no chat text; the few quoted lines live only in this device's session (same expiry).
  assert.doesNotMatch(JSON.stringify(session.snapshot),/Synthetic private fixture|구름콕|"quotes"/);
  assert.ok(session.local&&typeof session.local.quotes==='object');
  // The opening card shows the first messages as a chat on this page only; the saved snapshot keeps none of them.
  assert.equal(await page.locator('#track .card[data-kind="opening"] .op-chat').count(),0); /* 방의 시작 카드에는 인용 없이 첫 대화 한 줄 (Hans 12-24), 인용은 상세보기 */
  assert.equal(Object.hasOwn(session.snapshot.cards[0],'messages'),false);
  /* 12-23 흐름: 방 이름 → 칭호 → 시상식 → 통계. 통계 끝 버튼은 칭호로 돌아감 */
  await statsToEnd(page);
  assert.equal(await page.locator('#moments, #moGrid').count(),0);
  assert.equal(await page.getByText('우리 방의 기록실').count(),0); /* 기록실 카드 없앰 (Hans 12-22) */
  assert.equal(await page.locator('#go').textContent(),page.viewportSize().width<900?'공유하기':'칭호 다시 보기 →'); /* 모바일은 가운데 공유하기 (Hans 12-24) */
  await toCerts(page);
  await page.waitForURL('**/certs.html?room=upload*');
  await skipAw(page);
  assert.equal(new URL(page.url()).hash,'');
  assert.equal(await page.locator('#awardLbl, #packLink').count(),0); /* 시상식 다시 보기 칸 · 팩 링크 버튼 없음 (Hans 12-24) */
  /* 시상식 다음 바로 모든 사람의 칭호 (최고의 순간은 통계 페이지에만) */
  await page.locator('#mine .tt-row').first().waitFor();
  assert.equal(await page.locator('#mine .tt-row').count(),3);
  assert.equal(await page.locator('#rep').count(),0);
  /* 칭호 카드: 앞면은 칭호와 이름만 (횟수 · 인용 줄 없음) */
  assert.equal(await page.locator('#mine .tc-sub, #mine .tc-quote').count(),0);
  assert.equal(await page.locator('#awShow').isVisible(),false);
  await page.reload();await skipAw(page); /* 시상식은 '다음 · 시상식' 버튼으로만 */
  await page.locator('#mine .tt-row').first().waitFor();
  assert.equal(await page.locator('#mine .tt-row').count(),3);
  assert.equal(await fullWidth(),true);
  const ledgerAfterSelection=await page.evaluate(()=>Object.keys(IB.loadDB('test').serials));
  assert.ok(ledgerAfterSelection.includes(session.snapshot.result.fp+'|Fixture C|TT'));

  const ledgerUpdates=await page.evaluate(async()=>{
   const before=IB.loadDB('test').counter;
   const update=()=>IB.withIssuanceDB('test',async db=>{
    await new Promise(resolve=>setTimeout(resolve,10));
    db.counter++;
    if(!IB.saveDB(db,'test'))throw Error('Could not persist test issuance');
    return db.counter-before;
   });
   return await Promise.all([update(),update()]);
  });
  assert.deepEqual(ledgerUpdates,[1,2]);
  await page.evaluate(()=>IB.packLinkFor()); /* 팩 링크를 만들면 팩에 담기는 카드가 모두 그려짐 */
  if(await page.locator('#pkSkip').isVisible()){
   await page.locator('#pkSkip').click();
   await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  }
  await page.waitForFunction(()=>!document.body.classList.contains('pk-on')&&document.querySelector('#mine .tt-row'));
  /* 짧은 주소를 못 만들면 긴 주소로 넘어가지 않음 (점검 R-02): 공유 없이 '다시 눌러 주세요' 알림, 다시 누르면 다시 시도 */
  await page.evaluate(()=>{
   window.shortTries=0;window.lastShared=null;
   IB.shortenLink=async ()=>{window.shortTries++;throw Error('Certificate link unavailable');};
   IB.shareLink=async url=>{window.lastShared=url;return 'shared';};
  });
  await sharePackNow(page);
  await page.waitForFunction(()=>/다시 눌러/.test(document.getElementById('ib-toast')?.textContent||''));
  await sharePackNow(page);
  await page.waitForFunction(()=>window.shortTries===2);
  assert.equal(await page.evaluate(()=>window.lastShared),null);
  /* 여기서부터는 서버 없이 팩 링크 내용을 보려고, 짧게 만들기가 긴 주소를 그대로 돌려주게 함 */
  await page.evaluate(()=>{
   IB.shortenLink=async long=>{window.didShortenRecap=true;return long;};
  });
  /* 카드 버튼의 링크 공유 · 팩 공유 버튼은 팩 통째로, 크게 보기의 링크 공유는 한 장만 */
  const participationShare=page.locator('#mine .tt-row').first().locator('[data-ib-link]');
  if(await participationShare.isVisible())await participationShare.click();
  else{
   await page.locator('#mine .tt-row').first().click();
   await page.locator('.tk-focus [data-ib-link]').click();
  }
  await page.waitForFunction(()=>window.lastShared);
  assert.equal(await page.evaluate(()=>Boolean(window.didShortenRecap)),true); // 공유는 짧은 주소 만들기를 거침
  let packShared=await page.evaluate(()=>window.lastShared);
  /* 크게 보기의 '링크 공유'는 그 칭호 한 장만 (점검 R-03): certificate.html. 팩 전체는 팩 공유 버튼으로 */
  if(new URL(packShared).pathname.endsWith('/certificate.html')){
   await page.evaluate(()=>{window.lastShared=null;});
   if(await page.locator('.tk-focus.on .tk-focus-x').isVisible()){await page.locator('.tk-focus.on .tk-focus-x').click();await page.waitForFunction(()=>!document.querySelector('.tk-focus.on'));}
   await sharePackNow(page);await page.waitForFunction(()=>window.lastShared);
   packShared=await page.evaluate(()=>window.lastShared);
  }
  /* 공유 링크는 통계 페이지로 (12-22): stats.html#s… → 통계 카드, '다음'은 팩 화면 */
  assert.match(new URL(packShared).pathname,/\/stats\.html$/);
  assert.match(new URL(packShared).hash,/^#s[\w-]+$/);
  await page.evaluate(()=>{window.lastShared=null;});
  if(await page.locator('.tk-focus.on .tk-focus-x').isVisible())await page.locator('.tk-focus.on .tk-focus-x').click();
  await sharePackNow(page);
  await page.waitForFunction(()=>window.lastShared);
  assert.equal(await page.evaluate(()=>window.lastShared),packShared);
  /* 깨진 공유 링크(잘림 · 엉터리)는 샘플 방 대신 안내 한 장 (점검 R-01) */
  for(const broken of [packShared.slice(0,-200),packShared.split('#')[0]+'#sabcd']){
   await page.goto(base+'index.html');
   await page.goto(broken);
   await page.locator('.lk-err').waitFor();
   assert.equal(await page.locator('#roomScreen').isVisible(),false);
   assert.equal(await page.locator('#track').isVisible(),false);
   assert.equal(await page.locator('#go').isVisible(),false);
  }
  await page.goto(base+'index.html');
  await page.goto(packShared);
  /* 받은 사람도 내 방과 같은 순서 (Hans 12-24): 방 이름 → 칭호 팩 → 세부 수치 → 다시 칭호 */
  await page.locator('#roomGo').click();
  await page.waitForURL(/certificate\.html#[zy]/);
  await page.locator('.pk-next').click();
  await page.waitForURL(/stats\.html\?feed=1#/);
  await page.locator('.track>.card[data-kind]').first().waitFor();
  assert.equal(await page.locator('#roomScreen').isVisible(),false);
  assert.ok(await page.locator('.track>.card[data-kind]').count()>10);
  if(await page.locator('.pg-next').isVisible())await page.locator('.pg-next').click();
  await page.locator('#go').click();
  await page.waitForURL(/certificate\.html#[zy]/);
  await page.locator('#packMine .tk3d').first().waitFor(); /* 최고의 순간 없음(12-23): 팩은 칭호만 */
  assert.equal(await page.locator('#packGrid .tk3d').count(),0);
  assert.match(await page.locator('#kicker').textContent(),/칭호 · \d+장/);
  /* 링크를 받은 사람도 이름 고르기 없이 모든 사람의 칭호를 봄 */
  assert.doesNotMatch(await page.locator('#packGrid').textContent(),/칭호 심의위원회/);
  await page.locator('#packMine .tk3d').first().waitFor();
  assert.equal(await page.locator('#packMine .tk3d').count(),3);
  assert.equal(await page.locator('#packGrid .tk3d').count(),await page.evaluate(()=>new Set([...document.querySelectorAll('#packGrid .tk3d')].map(t=>t.textContent)).size));

  const long=await page.evaluate(()=>IB.certLink({
   rid:'R010',issuer:SPEC.R010.issuers,name:'Fixture A',room:'Preferred fixture',
   stats:[['메시지','120개']],look:{finish:TD.finishes[0][0],serial:230}
  }));
  await page.goto(long);
  await page.reload();
  await page.locator('#headline').getByText(/Fixture A/).waitFor();
  await page.evaluate(()=>{IB.shareLink=async url=>{window.lastShared=url;return 'shared';};});
  await page.locator('#acts [data-ib-link]').click();
  await page.waitForFunction(()=>window.lastShared);
  const short=await page.evaluate(()=>window.lastShared);
  assert.match(short,/\/#[A-Za-z0-9]{18}$/); /* 짧은 주소 v2: 첫 화면 주소 + 코드 6자 + 열쇠 12자 */
  await page.goto(base+'index.html');
  await page.goto(short);
  await page.locator('#headline').getByText(/Fixture A/).waitFor();
  assert.equal(await fullWidth(),true);
  assert.equal(readCount,1);
  edgeDown=true;
  /* 서버가 죽으면 긴 주소를 대신 공유하지 않고 알림만 (점검 R-02) */
  await page.evaluate(()=>{window.lastShared=null;IB.shareLink=async url=>{window.lastShared=url;return 'shared';};});
  await page.locator('#acts [data-ib-link]').click();
  await page.waitForFunction(()=>/다시 눌러/.test(document.getElementById('ib-toast')?.textContent||''));
  assert.equal(await page.evaluate(()=>window.lastShared),null);
  const legacy=Buffer.from(JSON.stringify({id:'R010',t:'칭호',i:'기관',ti:'Legacy fixture',n:'Fixture A',r:'Fixture room',
    s:[['횟수','1']],l:{f:'블랙 크롬',n:1,e:1,s:123}})).toString('base64url');
  await page.goto(base+'certificate.html#c='+legacy);
  // Fragment-only navigation of a static shared page is intentionally reloaded
  // as it would be from a fresh link, tab, or OS share sheet.
  await page.reload();
  await page.locator('#headline').getByText(/Legacy fixture/).waitFor();
  assert.equal(otherFunctions,0);
  assert.deepEqual(errors,[]);
  console.log('Version check, upload, stats, certificates, links and server isolation passed at '+width+'px');
 }finally{await page.close();}
}
/* 칭호 화면이 준비될 때까지 (시상식이 떠 있으면 건너뜀) */
async function skipAw(page){
 await page.waitForFunction(()=>document.querySelector('#rep [data-ib-box]')||document.querySelector('#mine .tt-row')||document.querySelector('#awShow')&&!document.querySelector('#awShow').hidden);
 await page.locator('#awShow').waitFor({state:'visible',timeout:1500}).catch(()=>{});
 if(await page.locator('#awShow').isVisible())await page.locator('#awNext').click();

 }
async function verifyScenePack(browser,base,width){
 const page=await browser.newPage({viewport:{width,height:850},locale:'ko-KR',serviceWorkers:'allow',reducedMotion:'reduce'});
 const calls=[];
 await page.route('https://**',route=>{calls.push(route.request().url());return route.abort();});
 try{
  await page.goto(base+'index.html?lang=ko');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.locator('[data-open]:visible').first().click();
  await page.locator('#uploadFiles').setInputFiles({name:'synthetic.csv',mimeType:'text/csv',buffer:Buffer.from([
   'Date,User,Message','2026-07-01 13:00:00,Fixture Chat A,통화 괜찮아?',
   '2026-07-01 13:00:11,Fixture Chat B,ㅇㅋ','2026-07-01 13:00:20,Fixture Chat A,010-0000-1234',
   '2026-07-01 13:00:21,Fixture Chat A,ㅇㅋ 두 글자면 충분한 거였네'
  ].join('\n'))});
  await page.locator('#uploadGo').click();
  await page.waitForURL('**/stats.html?room=upload*');
  assert.equal(new URL(page.url()).searchParams.get('writer'),null);
  await statsToEnd(page); /* 방 이름이 없으면 분석 뒤 바로 칭호로 */
  /* 최고의 순간 없음(12-23): 통계 → 시상식 → 칭호. 다시 열어도 칭호가 이 기기 세션에서 그대로 */
  for(let i=0;i<2;i++){
   if(i){await page.goto(base+'stats.html?room=upload&feed=1');await statsToEnd(page);}
   assert.equal(await page.locator('#moGrid').count(),0);
   await toCerts(page);
   await page.waitForURL('**/certs.html?room=upload*');await skipAw(page);
   await page.locator('#mine .tt-row').first().waitFor();
  }
  const privateCheck=await page.evaluate(async()=>{
   const card=Object.values(IB._t).find(o=>o.name==='Fixture Chat B')||Object.values(IB._t)[0];
   const shared=IB.readCertLink(new URL(IB.certLink(card)).hash);
   const {snapshot}=await ChatStorage.read(ChatStorage.id());
   return {shared,snapshot,math:card.art.includes('<svg')&&card.art===IB.issueDesign(shared).art,cropped:card.print};
  });
  assert.ok(privateCheck.shared&&privateCheck.shared.name);
  assert.doesNotMatch(JSON.stringify(privateCheck.snapshot),/ㅇㅋ|충분한 거였네|010-0000-1234/);
  assert.doesNotMatch(JSON.stringify(privateCheck.shared),/010-0000-1234/);
  assert.ok(calls.every(url=>!/\/functions\/v1\/(?!analysis-start|certificate-links)/.test(url)),'no other server calls');
  assert.equal(privateCheck.math,true);
  assert.equal(privateCheck.cropped,undefined);
  await page.goto(base+'lab/index.html?mode=3');
  assert.equal(await page.getByRole('button',{name:'수학·다각형',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#grid .lab-card').count(),12);
  assert.equal(await page.locator('#grid .lab-watermark').count(),0);
  console.log('Stats → titles without moments, link privacy and Lab passed at '+width+'px');
 }finally{await page.close();}
}
async function verifyLargeLocalScenes(browser,base){
 const page=await browser.newPage({viewport:{width:390,height:850},locale:'ko-KR',serviceWorkers:'allow',reducedMotion:'reduce'});
 await page.route('https://**',route=>route.abort());
 try{
  await page.goto(base+'index.html?lang=ko');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.locator('[data-open]:visible').first().click();
  await page.locator('#uploadFiles').setInputFiles({name:'large.csv',mimeType:'text/csv',buffer:Buffer.from([
   'Date,User,Message','2026-07-01 13:00:00,Fixture A,도착했어!',
   '2026-07-01 13:00:05,Fixture B,어딘데?','2026-07-01 13:00:11,Fixture A,골목 입구',
   '2026-07-01 13:00:29,Fixture B,드디어 너 찾았다',
   '2026-07-01 15:00:00,Fixture A,택시비 3만원이었어',
   '2026-07-01 15:00:05,Fixture B,보내줄게',
   '2026-07-01 15:00:10,Fixture A,송금 말고 간식 사 줘',
   '2026-07-02 13:00:00,Fixture A,'+'x'.repeat(1_280_000)
  ].join('\n'))});
  await page.locator('#uploadGo').click();
  await page.waitForURL('**/stats.html?room=upload*');
  await statsToEnd(page);
  /* 큰 파일도 기기 안에서: 저장된 결과에 대화 원문이 없음 */
  const snap=await page.evaluate(async()=>JSON.stringify((await ChatStorage.read(ChatStorage.id())).snapshot));
  assert.doesNotMatch(snap,/드디어 너 찾았다|송금 말고/);
  await toCerts(page);
  await page.waitForURL('**/certs.html?room=upload*');await skipAw(page);
  await page.locator('#mine .tt-row').first().waitFor();
  console.log('Large file stays local, stats → titles at 390px');
 }finally{await page.close();}
}
/* 한 팩: 원하는 카드가 나올 때까지 다음으로 넘김 */
async function main(){
 const server=serve();
 const fixtures=await fs.mkdtemp(path.join(os.tmpdir(),'ibang-browser-archives-'));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.IBANG_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  const base='http://127.0.0.1:'+server.address().port+'/ibang/';
  await verify(browser,base,1280,instagramFixture(fixtures,5*1024**3));
  await verify(browser,base,390,instagramFixture(fixtures,300*1024**2,true));
  await verifyScenePack(browser,base,1280);
  await verifyScenePack(browser,base,390);
  await verifyLargeLocalScenes(browser,base);
 }finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  await fs.rm(fixtures,{recursive:true,force:true});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});

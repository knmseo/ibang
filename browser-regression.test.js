const assert=require('node:assert/strict');
// 새 흐름: 분석이 끝나면 방 이름 화면(있으면) → 세로 통계 피드(카드 사이 광고) → 최고의 순간 버튼
async function statsToEnd(page){
 await page.waitForFunction(()=>document.querySelectorAll('#track>.card:not(.sk)').length>0&&!document.getElementById('go').disabled);
 if(await page.locator('#roomGo').isVisible())await page.locator('#roomGo').click();
 const feed=await page.evaluate(()=>({cards:document.querySelectorAll('#track>.card').length,ads:document.querySelectorAll('#track>.ad').length}));
 assert.ok(feed.ads>=1&&feed.ads<feed.cards); // 광고는 카드 사이 몇 곳에 (모바일은 들쭉날쭉, PC는 세 장마다)
 await page.locator('#go').scrollIntoViewIfNeeded();
}
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {chromium}=require('playwright');
const {sparseZIP}=require('./zip.test');
const {version}=require('./version.json');

function serve(){
 const mime={html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json'};
 return http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const asset=path.resolve(__dirname,url.pathname.replace(/^\/ibang\//,''));
  if(!url.pathname.startsWith('/ibang/')||!asset.startsWith(__dirname+'/')){res.writeHead(404);res.end();return;}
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
  const code=String(++counter).padStart(22,'0');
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
  assert.equal(new URL(page.url()).searchParams.get('lang'),'ko');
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
  await page.locator('[data-app="instagram"]').click();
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
  await page.waitForFunction(()=>document.getElementById('stage').textContent.startsWith('심사 완료'));
  assert.equal((await page.locator('#roomName').textContent()).trim(),'Preferred fixture');
  assert.equal(await fullWidth(),true);
  const session=await page.evaluate(()=>ChatStorage.read(ChatStorage.id()));
  assert.equal('raw' in session,false);
  assert.equal(session.pool,'test');
  assert.equal(session.snapshot.result.deferred,true);
  assert.ok(session.snapshot.result.people.every(p=>p.automatic.length===0));
  assert.equal(session.snapshot.result.recap,true);
  const focusId=session.snapshot.result.evals.find(e=>e.s.family==='resolution'&&e.pass)?.s.id;
  assert.ok(focusId);
  assert.ok(session.snapshot.result.evals.every(e=>/^C\d{2,3}$/.test(e.s.id)));
  assert.equal(await page.evaluate(()=>localStorage.getItem('ibang-issuance-live')),null);
  // The saved analysis has no chat text; the few quoted lines live only in this device's session (same expiry).
  assert.doesNotMatch(JSON.stringify(session.snapshot),/Synthetic private fixture|구름콕|"quotes"/);
  assert.ok(session.local&&typeof session.local.quotes==='object');
  // The opening card shows the first messages as a chat on this page only; the saved snapshot keeps none of them.
  assert.ok(await page.locator('#track .op-chat .ibc-b').count()>0);
  assert.equal(Object.hasOwn(session.snapshot.cards[0],'messages'),false);
  await statsToEnd(page);await page.locator('#go').click();
  await page.waitForURL('**/certs.html?room=upload*');
  await page.locator('#whoPick button').first().waitFor({state:'attached'});
  await skipAw(page);
  assert.equal(new URL(page.url()).hash,'');
  assert.equal(await page.locator('#whoPick button').count(),3);
  /* 팩 = 톡방 이름 + 통계적으로 뽑은 최고의 순간: 겉면은 지어 준 방 이름 */
  const packName=session.snapshot.cards.find(c=>c.kind==='roomName')?.name||session.snapshot.result.chat.room.name;
  await page.locator('.pk-name').filter({hasText:packName}).waitFor();
  await page.emulateMedia({colorScheme:'dark'});
  for(let opening=0;opening<3;opening++){
   if(opening)await page.locator('#pkReplay').click();
   await page.getByRole('button',{name:'팩 열기',exact:true}).click();
   await page.waitForFunction(()=>{
    const info=document.querySelector('.pk-review .pk-info');
    return info&&Number(getComputedStyle(info).opacity)>.98&&info.querySelector('.ti-title');
   },null,{timeout:6000});
   assert.equal(await page.locator('.pk-info .ti-title').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
   await page.locator('#pkSkip').click();
   await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  }
  await page.emulateMedia({colorScheme:null});
  assert.ok(await page.locator('#rep [data-ib-box]').count()>=1);
  assert.match(await page.locator('#repLbl').textContent(),/통계적으로 뽑은 2026 최고의 순간/);
  /* 12-21 흐름: 시상식 → 최고의 순간 → 이름 고르기 오버레이 → 칭호 한 장 */
  assert.match(await page.locator('#awardLbl').textContent(),/시상식/);
  await page.locator('#meOpen').evaluate(b=>b.hidden||b.click()); /* 이미 처음에 골랐으면 칭호가 바로 있음 */
  if(await page.locator('#whoOv').isVisible())await page.locator('#whoOvList button').filter({hasText:'Fixture C'}).click();
  await page.locator('#mine [data-ib-box]').first().waitFor();
  assert.equal(await page.locator('#whoOv').isVisible(),false);
  assert.equal(await page.locator('#mine [data-ib-box]').count(),1);
  /* 고른 이름 저장은 꺼 둠(IB.mePick.lock=false): 다른 이름으로 바꿀 수 있고, 새로고침하면 다시 고름 */
  assert.equal(await page.locator('#whoPick button').filter({hasText:'Fixture A'}).isDisabled(),false);
  assert.equal(await page.locator('#meNote').isVisible(),false);
  /* 새로고침하면 처음처럼 이름부터 다시 고름 (검색으로) */
  await page.reload();await page.locator('#whoOv').waitFor();
  assert.equal(await page.locator('#whoOvX').isVisible(),false); /* 처음 고를 때는 닫기 없음 */
  if(await page.locator('#whoQ').isVisible()){await page.locator('#whoQ').fill('Fixture C');assert.equal(await page.locator('#whoOvList button').count(),1);}
  await skipAw(page);if(await page.locator('#pkSkip').isVisible()){await page.locator('#pkSkip').click();await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));}
  await page.locator('#mine [data-ib-box]').first().waitFor();
  assert.doesNotMatch(await page.locator('#rep').textContent(),/Fixture A · Fixture B · Fixture C/); /* 톡방 이름 카드는 팩에 없음 */
  assert.ok(await page.locator('#me').evaluate(me=>!!(me.compareDocumentPosition(document.getElementById('rep'))&Node.DOCUMENT_POSITION_PRECEDING))); /* 칭호는 최고의 순간 아래 */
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
  /* 방 말투(C17)는 횟수 카드라 12-21부터 최고의 순간에 안 나옴: 그려졌을 때만 인용 링크를 검사 */
  const memeWinner=session.snapshot.result.people.find(person=>person.evals.some(card=>card.s.id==='C17'))?.name;
  const memeShown=memeWinner&&await page.evaluate(name=>Object.values(IB._t).some(c=>c.name===name&&c.rid==='C17'),memeWinner);
  if(memeShown){
    const meme=await page.evaluate(name=>{
     const card=Object.values(IB._t).find(c=>c.name===name&&c.rid==='C17');
     const shared=IB.readCertLink(new URL(IB.certLink(card)).hash);
     return {quotes:card.detail.quotes,markup:IB.ticketInfo(card),shared,art:card.art,print:card.print,
      sharedHasSameArt:IB.issueDesign(shared).art===card.art};
    },memeWinner);
    assert.deepEqual(meme.quotes.map(({who,text})=>({who,text})),[{who:memeWinner,text:'구름콕'}]);
    assert.match(meme.markup,/<li[^>]*><small>.*<p>구름콕<\/p><\/li>/);
    assert.match(meme.markup,/class="ti-quotes ti-stack" data-snap-hide/);
    /* 공유 링크에는 카드 앞면의 인용 한 줄만 (대화 원문 목록은 없음) */
    assert.match(meme.shared.line,/구름콕/);
    assert.doesNotMatch(JSON.stringify(meme.shared),/"quotes"/);
    assert.match(meme.art,/<svg/); /* 발급 카드 = 실험실 수학·다각형 디자인 */
    assert.equal(meme.print,undefined);
    assert.equal(meme.sharedHasSameArt,true);
  }
  const shortWinner=session.snapshot.result.people.find(person=>person.evals.some(card=>card.s.id===focusId)).name;
  const storyLink=await page.evaluate(([name,id])=>{
   const card=Object.values(IB._t).find(c=>c.name===name&&c.rid===id);
   return IB.readCertLink(new URL(IB.certLink(card)).hash);
  },[shortWinner,focusId]);
  assert.equal(storyLink.name,shortWinner);
  assert.equal(storyLink.room,'');
  assert.match(storyLink.detail.crit,/결심을 말한/);
  assert.ok(storyLink.line);
  if(memeShown)assert.notEqual(shortWinner,memeWinner);
  if(await page.locator('#pkSkip').isVisible()){
   await page.locator('#pkSkip').click();
   await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  }
  await page.waitForFunction(()=>!document.body.classList.contains('pk-on')&&document.querySelector('#mine [data-ib-box]'));
  await page.evaluate(()=>{
   IB.shortenLink=async ()=>{window.didShortenRecap=true;throw Error('unexpected');};
   IB.shareLink=async url=>{window.lastShared=url;return 'shared';};
  });
  /* 공유는 팩 통째로: 카드의 링크 공유도, 팩 공유 버튼도 같은 팩 링크 */
  const participationShare=page.locator('#mine [data-ib-box]').first().locator('[data-ib-link]');
  if(await participationShare.isVisible())await participationShare.click();
  else{
   await page.locator('#mine [data-ib-box]').first().locator('.tk-tap').click();
   await page.locator('.tk-focus [data-ib-link]').click();
  }
  await page.waitForFunction(()=>window.lastShared);
  assert.equal(await page.evaluate(()=>Boolean(window.didShortenRecap)),true); // 짧은 주소를 시도하고, 실패하면 긴 주소
  const packShared=await page.evaluate(()=>window.lastShared);
  assert.match(new URL(packShared).hash,/^#[zy][\w-]+$/);
  await page.evaluate(()=>{window.lastShared=null;});
  if(await page.locator('.tk-focus.on .tk-focus-x').isVisible())await page.locator('.tk-focus.on .tk-focus-x').click();
  await page.locator('#packLink').click();
  await page.waitForFunction(()=>window.lastShared);
  assert.equal(await page.evaluate(()=>window.lastShared),packShared);
  await page.goto(packShared);
  await page.locator('#packGrid .tk3d').first().waitFor();
  assert.match(await page.locator('#kicker').textContent(),/인증서 팩 · \d+장/);
  /* 링크를 받은 사람도 나는 누구?에서 자기 이름을 한 번 고름 */
  assert.doesNotMatch(await page.locator('#packGrid').textContent(),/칭호 심의위원회/);
  await page.locator('#packWho button').filter({hasText:'Fixture C'}).click();
  await page.locator('#packMine .tk3d').first().waitFor();
  assert.equal(await page.locator('#packWho button').filter({hasText:'Fixture A'}).isDisabled(),false); /* 저장 · 잠금 꺼 둠 */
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
  assert.match(new URL(short).hash,/^#t=[\w-]{22}\.[\w-]{22}$/);
  await page.goto(base+'index.html');
  await page.goto(short);
  await page.locator('#headline').getByText(/Fixture A/).waitFor();
  assert.equal(await fullWidth(),true);
  assert.equal(readCount,1);
  edgeDown=true;
  await page.evaluate(()=>{IB.shareLink=async url=>{window.lastShared=url;return 'shared';};});
  await page.locator('#acts [data-ib-link]').click();
  await page.waitForFunction(()=>window.lastShared);
  assert.ok(!(await page.evaluate(()=>window.lastShared)).includes('#t='));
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
/* 시상식(전체 화면)이 처음에 자동으로 뜸: 검사에서는 건너뜀 */
async function skipAw(page,name='Fixture C'){
 await page.locator('#whoPick button').first().waitFor({state:'attached'});
 /* 먼저 이름 고르기(필수) → 시상식 */
 await page.locator('#whoOv').waitFor({state:'visible',timeout:3000}).catch(()=>{});
 if(await page.locator('#whoOv').isVisible()){const row=page.locator('#whoOvList button').filter({has:page.locator('.who-nm',{hasText:new RegExp('^'+name+'$')})});await (await row.count()?row:page.locator('#whoOvList button').first()).click();}
 await page.locator('#awShow').waitFor({state:'visible',timeout:1500}).catch(()=>{});
 if(await page.locator('#awShow').isVisible())await page.locator('#awSkip').click();}
async function verifyScenePack(browser,base,width){
 const page=await browser.newPage({viewport:{width,height:850},locale:'ko-KR',serviceWorkers:'allow',reducedMotion:'reduce'});
 const calls=[];
 await page.route('https://**',route=>{calls.push(route.request().url());return route.abort();});
 try{
  await page.goto(base+'index.html?lang=ko');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.locator('[data-open]:visible').first().click();
  await page.locator('[data-app="kakao"]').click();
  await page.locator('#uploadFiles').setInputFiles({name:'synthetic.csv',mimeType:'text/csv',buffer:Buffer.from([
   'Date,User,Message','2026-07-01 13:00:00,Fixture Chat A,통화 괜찮아?',
   '2026-07-01 13:00:11,Fixture Chat B,ㅇㅋ','2026-07-01 13:00:20,Fixture Chat A,010-0000-1234',
   '2026-07-01 13:00:21,Fixture Chat A,ㅇㅋ 두 글자면 충분한 거였네'
  ].join('\n'))});
  await page.locator('#uploadGo').click();
  await page.waitForURL('**/stats.html?room=upload*');
  assert.equal(new URL(page.url()).searchParams.get('writer'),null);
  await page.waitForFunction(()=>document.getElementById('stage').textContent.includes('심사 완료'));
  await statsToEnd(page);await page.locator('#go').click();
  await page.waitForURL('**/certs.html?room=upload*');await skipAw(page);
  for(let i=0;i<2;i++){
   if(i)await page.locator('#pkReplay').click();
   await page.getByRole('button',{name:'팩 열기',exact:true}).click();
   const info=page.locator('.pk-info');
   await packTo(page,info.locator('[data-recap-chart="C01"]').getByText('두 글자 결재 과정'));
   assert.match(await info.locator('.ti-who').textContent(),/^Fixture Chat B/);
   assert.equal(await info.locator('.ti-title').textContent(),'두 글자 속기사상');
   assert.ok(await info.locator('.recap-scene-metrics').isVisible());
   assert.match(await info.textContent(),/2026-07-01/);
   assert.match(await info.locator('.ti-quotes .ibc-b').allTextContents().then(values=>values.join(' ')),/두 글자면 충분한 거였네/);
   assert.equal(await info.locator('.ti-quotes .ibc-name').filter({hasText:'Fixture Chat A'}).count()>0,true);
   await page.locator('#pkSkip').click();
   await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  }
  // Reloading keeps the quotes: they are stored with this device's analysis session, not handed over once.
  await page.reload();await skipAw(page);
  await page.getByRole('button',{name:'팩 열기',exact:true}).click();
  await packTo(page,page.locator('.pk-info .ti-quotes .ibc-b').filter({hasText:'두 글자면 충분한 거였네'}));
  await page.locator('#pkSkip').click();
  await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  const privateCheck=await page.evaluate(async()=>{
   const card=Object.values(IB._t).find(o=>o.rid==='C01'&&o.name==='Fixture Chat B');
   const shared=IB.readCertLink(new URL(IB.certLink(card)).hash);
   const {snapshot}=await ChatStorage.read(ChatStorage.id());
   return {shared,snapshot,math:card.art.includes('<svg')&&card.art===IB.issueDesign(shared).art,cropped:card.print};
  });
  assert.equal(privateCheck.shared.name,'Fixture Chat B');
  assert.doesNotMatch(JSON.stringify(privateCheck.snapshot),/ㅇㅋ|충분한 거였네|010-0000-1234/);
  assert.doesNotMatch(JSON.stringify(privateCheck.shared),/010-0000-1234/);
  assert.ok(calls.every(url=>!/\/functions\/v1\/(?!analysis-start|certificate-links)/.test(url)),'no other server calls');
  assert.equal(privateCheck.math,true);
  assert.equal(privateCheck.cropped,undefined);
  await page.goto(base+'lab/index.html?mode=3');
  assert.equal(await page.getByRole('button',{name:'수학·다각형',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#grid .lab-card').count(),12);
  assert.equal(await page.locator('#grid .lab-watermark').count(),0);
  console.log('Local scene pack, separate quotes and charts, link privacy and Lab passed at '+width+'px');
 }finally{await page.close();}
}
async function verifyLargeLocalScenes(browser,base){
 const page=await browser.newPage({viewport:{width:390,height:850},locale:'ko-KR',serviceWorkers:'allow',reducedMotion:'reduce'});
 await page.route('https://**',route=>route.abort());
 try{
  await page.goto(base+'index.html?lang=ko');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.locator('[data-open]:visible').first().click();
  await page.locator('[data-app="kakao"]').click();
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
  await statsToEnd(page);await page.locator('#go').click();
  await page.waitForURL('**/certs.html?room=upload*');await skipAw(page);
  const owner=await page.evaluate(async()=>{
   const {snapshot}=await ChatStorage.read(ChatStorage.id());
   return snapshot.result.people.find(p=>p.evals.some(e=>e.s.id==='C11')).name;
  });
  assert.ok(owner);
  await page.getByRole('button',{name:'팩 열기',exact:true}).click();
  await page.locator('.pk-review .pk-info .ti-title').waitFor();
  const chart=page.locator('.pk-info [data-recap-chart="C11"]');
  await packTo(page,chart.getByText('도착부터 발견까지'));
  assert.deepEqual(await page.locator('.pk-info .ti-quotes .ibc-b').allTextContents(),['도착했어!','어딘데?','드디어 너 찾았다']);
  assert.match(await page.locator('.pk-info .ti-copy').textContent(),/어딘데\?.*드디어 너 찾았다/);
  await page.locator('#pkSkip').click();
  await page.waitForFunction(()=>!document.body.classList.contains('pk-on'));
  assert.ok(await page.locator('#rep [data-ib-box]').count()>=1);
  console.log('Large file stays local with scene quotes and one room pack at 390px');
 }finally{await page.close();}
}
/* 한 팩: 원하는 카드가 나올 때까지 다음으로 넘김 */
async function packTo(page,locator){
 for(let i=0;i<40;i++){
  try{await locator.waitFor({timeout:i?1200:4000});return;}catch(e){}
  await page.locator('#pkNext').click();
 }
 throw Error('card not found in pack');
}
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

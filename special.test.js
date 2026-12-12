'use strict';

const assert=require('node:assert/strict');
const Engine=require('./engine');
const Special=require('./special/model');
global.window={};require('./data');
const {SPEC,TD}=window;delete global.window;

function distinctOptions(){
  const candidate=(id,trait,issuers,type='인증서')=>({id,trait,issuers,type});
  const person={candidates:[
    candidate('R001','writing',['A','B']),candidate('R082','alcohol',['A']),
    candidate('R066','writing',['C']),candidate('R101','repeat',['C'],'고발서'),
    candidate('R113','initial',['D'],'질병')
  ],participation:{id:'participation'}};
  assert.deepEqual(Special.proposals(person,false).map(c=>[c.id,c.issuer]),[['R001','B'],['R082','A']]);
  assert.deepEqual(Special.proposals(person,true).map(c=>c.id),['R001','R082','R101','R113']);
  assert.deepEqual(Special.proposals(person,false,new Set(['R082'])).map(c=>c.id),['R001']);
  assert.deepEqual(Special.proposals({...person,candidates:[person.candidates[4]]},false),[person.participation]);
}

async function analyze(){
  distinctOptions();
  const chat={room:{name:'공동 기록'},people:['테스트 A','테스트 B','테스트 C'],msgs:[]};
  for(let d=0;d<5;d++)for(let i=0;i<40;i++){
    const alcoholic=i%2?i<4:i<6;
    chat.msgs.push({a:i%2,t:d*1440+360+i,type:'text',text:alcoholic?'맥주':'SYNTHETIC SECRET'});
  }
  chat.msgs.push({a:2,t:6*1440,type:'text',text:'SYNTHETIC SECRET'});
  const project=pool=>Special.analyze(chat,Engine,SPEC,TD,pool);
  const room=await project('upload');
  assert.equal(room.id,(await project('upload')).id);
  assert.notEqual(room.id,(await project('sample')).id);
  const renamed=await Special.analyze({...chat,room:{name:'다른 공동 기록'}},Engine,SPEC,TD,'upload');
  assert.notEqual(room.id,renamed.id);
  assert.ok(Special.roomTitles[room.award.id]);
  assert.ok(room.stats.length>=3);
  assert.deepEqual(room.people.map(p=>p.candidates.some(c=>c.id==='R082')),[true,false,false]);
  assert.equal(Special.proposals(room.people[2],false)[0].id,'participation');
  assert.ok(!JSON.stringify(room).includes('SYNTHETIC SECRET'));
  assert.ok(!JSON.stringify(room).includes('"msgs":'));
  const duo=await Special.analyze(Engine.gen(Engine.ROOMS.duo),Engine,SPEC,TD,'sample');
  assert.equal(duo.battle.rounds.length,8);
  assert.ok(duo.battle.rounds.some(r=>r.showA));
  console.log('Special-card room evidence, distinct issuer choices, exclusive winners, fallback, and pool isolation passed');
}

async function browserTest(){
  const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
  const {chromium}=require('playwright');
  const {sparseZIP}=require('./zip.test');
  const mime={html:'text/html',js:'text/javascript',css:'text/css'};
  const server=http.createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost');
    if(!url.pathname.startsWith('/ibang/')){res.writeHead(404).end();return;}
    const local=url.pathname.slice('/ibang/'.length)+(url.pathname.endsWith('/')?'index.html':'');
    const file=path.resolve(__dirname,local);
    if(!file.startsWith(__dirname+'/')){res.writeHead(404).end();return;}
    try{const bytes=await fs.readFile(file);res.writeHead(200,{'content-type':mime[path.extname(file).slice(1)]||'application/octet-stream'}).end(bytes);}
    catch{res.writeHead(404).end();}
  });
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'ibang-special-'));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.IBANG_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
    const url=`http://127.0.0.1:${server.address().port}/ibang/special/`;
    const message=(sender_name,t)=>({sender_name,timestamp_ms:Date.UTC(2026,3,2,9,t),content:'SYNTHETIC SECRET'});
    const entry=(folder,title)=>({name:`your_instagram_activity/messages/inbox/${folder}/message_1.json`,method:8,
      bytes:Buffer.from(JSON.stringify({title,participants:[{name:'테스트 A'},{name:'테스트 B'}],messages:[message('테스트 A',0),message('테스트 B',1)]}))});
    const zip=sparseZIP([entry('a_1','공동 기록 A'),entry('b_2','공동 기록 B')],directory,0);

    for(const width of [1280,390]){
      const page=await browser.newPage({viewport:{width,height:850}}),errors=[],remote=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**',route=>{remote.push(route.request().url());return route.abort();});
      const reveal=async()=>{
        await page.locator('#reveal').click();
        await page.locator('#choose').click();
      };
      try{
        await page.goto(url);
        await page.evaluate(()=>{localStorage.setItem('ibang-issuance-live','untouched-live');localStorage.setItem('ibang-issuance-test','untouched-test');});
        await page.locator('[data-sample=group]').click();
        await page.locator('#statistics .stat').first().waitFor();
        assert.equal(await page.locator('#roomAward').isVisible(),false);
        await reveal();
        assert.equal(await page.locator('#award .citation').count(),1);
        const citation=await page.locator('#award .citation').boundingBox();
        if(width===1280)assert.ok(citation.width>citation.height*1.5);
        assert.ok(await page.locator('#candidates .choice').count()>=2);
        await page.locator('#candidates input').nth(1).check();
        const chosen=await page.locator('#personalDisplay h3').textContent();
        await page.locator('#issue').click();
        await page.locator('#personalDisplay .stamp-motion').waitFor();
        assert.ok((await page.locator('#personalDisplay').textContent()).includes(chosen));
        assert.match(await page.locator('#issueStatus').textContent(),/SP-000001/);
        assert.match(await page.locator('#personalDisplay .tk-hd').textContent(),/실험판 SP-000001/);
        assert.equal(await page.locator('#options').isVisible(),false);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);

        if(width===1280){
          for(const [selector,name] of [['#personalDisplay [data-save=personal]','SP-000001.png'],['#awardActions [data-save=room]','ibang-room-award.png']]){
            const [file]=await Promise.all([page.waitForEvent('download'),page.locator(selector).click()]);
            assert.equal(file.suggestedFilename(),name);
            const bytes=await fs.readFile(await file.path());
            assert.equal(bytes.subarray(1,4).toString(),'PNG');
          }
        }

        await page.evaluate(()=>{IB.shareLink=async url=>{window.lastShare=url;return 'copied';};});
        await page.locator('#personalDisplay [data-share=personal]').click();
        const personalLink=await page.evaluate(()=>window.lastShare);
        await page.locator('#awardActions [data-share=room]').click();
        const roomLink=await page.evaluate(()=>window.lastShare);
        assert.notEqual(personalLink,roomLink);
        for(const [link,selector] of [[personalLink,'#sharedDocument .tk3d'],[roomLink,'#sharedDocument .citation']]){
          const external=await browser.newPage({viewport:{width,height:850}});
          await external.goto(link);
          await external.locator(selector).waitFor();
          assert.match(link,/#shared=/);
          await external.close();
        }
        await page.reload();
        await reveal();
        assert.match(await page.locator('#personalDisplay').textContent(),/SP-000001/);
        assert.equal(await page.locator('#personalDisplay .stamp-motion').count(),0);
        assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('ibang-issuance-live'),localStorage.getItem('ibang-issuance-test')]),['untouched-live','untouched-test']);

        const race=await page.evaluate(async()=>{
          const room=await SpecialStore.currentRoom(),p=room.people[1],options=SpecialCards.proposals(p,false);
          const results=await Promise.all(options.slice(0,2).map(c=>SpecialStore.issue(room.id,p.key,c.id,c.issuer,false)));
          return results.map(({created,card})=>[created,card.serial]);
        });
        assert.equal(race.filter(([created])=>created).length,1);
        assert.deepEqual(race.map(([,serial])=>serial),[2,2]);

        await page.locator('[data-sample=duo]').click();
        await page.locator('#statsHeading').getByText(/우리 둘만의 방/).waitFor();
        await reveal();
        assert.equal(await page.locator('#battleWrap').isVisible(),true);
        await page.locator('#battleWrap summary').click();
        await page.locator('#battle button.bt-next').click();
        await page.locator('#battle .bt-stage').getByText(/ROUND 1/).waitFor();
        await page.locator('#issue').click();
        await page.locator('#issueStatus').getByText(/SP-000003/).waitFor();
        assert.equal(await page.locator('#collectionItems button').count(),3);

        await page.locator('#files').setInputFiles(zip);
        await page.locator('#upload button[type=submit]').click();
        await page.locator('#threadList button').filter({hasText:'공동 기록 B'}).click();
        await page.locator('#statsHeading').getByText(/공동 기록 B/).waitFor();
        await reveal();
        assert.match(await page.locator('#personalDisplay').textContent(),/대화 참여 인증서/);
        assert.equal(await page.evaluate(async()=>JSON.stringify(await SpecialStore.currentRoom()).includes('SYNTHETIC SECRET')),false);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        const pins=await page.evaluate(async()=>{
          const room=await SpecialStore.currentRoom();
          const one={...room,id:'pin-test'};
          const option={id:'R082',title:SPEC.R082.name,type:'인증서',copy:SPEC.R082.copy,crit:SPEC.R082.crit,
            trait:'alcohol',issuers:[SPEC.R082.issuers],evidence:[['술 이야기','15개']]};
          one.people[0].candidates=[option];
          await SpecialStore.saveRoom(one);
          await SpecialStore.issue(one.id,one.people[0].key,option.id,option.issuers[0],false);
          one.people[0].candidates=[];
          one.people[1].candidates=[option];
          const previousAward=one.award.id;
          one.award={...one.award,id:'R095'};
          const reanalysis=await SpecialStore.saveRoom(one);
          const rejected=await SpecialStore.issue(one.id,one.people[1].key,option.id,option.issuers[0],false).then(()=>false,()=>true);
          return [reanalysis.award.id===previousAward,rejected];
        });
        assert.deepEqual(pins,[true,true]);
        assert.deepEqual(errors,[]);
        assert.equal(remote.some(url=>/ai-pilot|openai|supabase/.test(url)),false);
        console.log('Special-card upload, room plaque, distinct choices, stamping, reopen, sharing and concurrent issuance passed at '+width+'px');
      }finally{await page.close();}
    }
  }finally{await browser?.close();server.close();await fs.rm(directory,{recursive:true,force:true});}
}

analyze().then(()=>process.argv.includes('--browser')&&browserTest()).catch(e=>{console.error(e);process.exitCode=1;});

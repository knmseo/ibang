'use strict';

(()=>{
  const $=id=>document.getElementById(id);
  const esc=IB.esc;
  const serialLabel=n=>'SP-'+String(n).padStart(6,'0');
  const baseTicket=IB.ticket;
  IB.ticket=options=>{
    const card=options.specialCard;
    const markup=baseTicket(options);
    if(!card)return markup;
    const defaultSerial='제 2026-'+String(card.serial).padStart(7,'0')+'호';
    return markup.replaceAll(defaultSerial,'실험판 '+serialLabel(card.serial));
  };
  let room=null,parser=null,threads=[],cards=[],choices=[];
  $('brand').innerHTML=IB.mark(24)+'이방뭐야';

  const tell=text=>{$('status').textContent=text;};
  const failure=e=>tell(e.message||'처리하지 못했어요. 다시 시도해 주세요.');
  function busy(value){
    $('upload').querySelector('button').disabled=value;
    document.querySelectorAll('[data-sample]').forEach(btn=>{btn.disabled=value;});
  }
  function closeParser(){if(parser)parser.terminate();parser=null;threads=[];$('threads').hidden=true;}
  function focus(id){$(id).focus({preventScroll:true});$(id).scrollIntoView({block:'start'});}
  function currentPerson(){return room?.people.find(p=>p.key===$('person').value);}
  const evidence=rows=>'<ul class="evidence">'+rows.map(([key,value])=>'<li><span>'+esc(key)+' '+esc(value)+'</span></li>').join('')+'</ul>';
  const actionButtons=(kind,key)=>'<button type="button" data-save="'+kind+'" data-key="'+esc(key)+'">이미지 저장</button> <button type="button" data-share="'+kind+'" data-key="'+esc(key)+'">링크 공유</button>';

  function awardMarkup(document){
    return '<article class="citation"><p class="paper-kicker">우리 방 표창장</p><h2>'+esc(document.title)+'</h2><p class="room-name">'+esc(document.room)+'</p>'+
      '<p class="reason">'+esc(document.reason)+'</p>'+evidence(document.evidence)+'<span class="seal" aria-label="공동 수여 직인">공동 수여</span></article>';
  }
  function styleFor(card){
    const index=Array.from(card.id+'|'+card.issuer+'|'+card.serial).reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,0);
    const finishes=card.type==='질병'?TD.finishes.slice(57):TD.finishes.slice(0,50);
    const [finish,bg,holo,ink]=finishes[index%finishes.length];
    return {finish,bg,holo,ink,serial:card.serial,paper:card.type==='질병',noise:index%100+1,edge:index%10+1};
  }
  function personalMarkup(card,animate=false){
    const ticket=IB.ticket({rid:card.id==='participation'?'':card.id,issuer:card.issuer,name:card.name,room:card.room,
      title:card.title,type:card.type,copy:card.copy,stats:card.evidence,look:styleFor(card),
      detail:{crit:card.crit,stats:card.evidence},specialCard:card});
    return '<div class="stamp-surface'+(animate?' stamp-motion':'')+'"><div class="ticket-frame">'+ticket+'</div>'+
      '<p class="number-line"><span class="stamp-label">발급 확정</span><br>실험판 발급번호 '+serialLabel(card.serial)+'</p></div>';
  }

  function renderRoom(next){
    room=next;
    $('flow').hidden=false;
    $('statsHeading').textContent=room.name+' 통계카드';
    $('statistics').innerHTML=room.stats.map(s=>'<article class="stat"><h3>'+esc(s.label)+'</h3><b>'+esc(s.value)+'</b><p>'+esc(s.detail)+'</p></article>').join('');
    $('roomAward').hidden=true;
    $('personal').hidden=true;
    $('award').innerHTML=awardMarkup({...room.award,room:room.name});
    $('awardActions').innerHTML=actionButtons('room','');
    $('battleWrap').hidden=!room.battle;
    $('battleWrap').open=false;
    $('battle').replaceChildren();
    if(room.battle)IB.battle($('battle'),room.battle,room.people.map(p=>p.name),{msgs:room.people.map(p=>p.messages)});
    $('person').replaceChildren(...room.people.map(p=>new Option(p.name,p.key)));
    $('playful').checked=false;
    $('issueStatus').textContent='';
    renderPerson();
  }
  function updatePreview(){
    const option=$('candidates').querySelector('input:checked');
    const choice=option&&choices[Number(option.value)];
    $('issue').disabled=!choice;
    if(!choice)return;
    $('personalDisplay').innerHTML='<div class="preview-content"><small>'+esc(choice.issuer)+' · '+esc(choice.type==='질병'?'진단서':choice.type)+'</small><h3>'+esc(choice.title)+
      '</h3><p>'+esc(choice.copy)+'</p>'+evidence(choice.evidence)+'<p><small>'+esc(choice.crit)+'</small></p></div>';
  }
  function renderPerson(animate=false){
    const person=currentPerson();
    if(!person)return;
    const issued=cards.find(c=>c.roomId===room.id&&c.personKey===person.key);
    $('options').hidden=Boolean(issued);
    if(issued){
      $('personalDisplay').innerHTML=personalMarkup(issued,animate)+'<div class="actions">'+actionButtons('personal',issued.serial)+'</div>';
    }else{
      const claimed=new Set(cards.filter(c=>c.roomId===room.id&&SpecialCards.roomExclusive.includes(c.id)).map(c=>c.id));
      choices=SpecialCards.proposals(person,$('playful').checked,claimed);
      $('candidates').innerHTML=choices.map((c,i)=>'<label class="choice"><input type="radio" name="candidate" value="'+i+'"'+(i?'':' checked')+'><span><small>'+esc(c.issuer)+
        '</small><b>'+esc(c.title)+'</b>'+(i?'':'<em>추천</em>')+'</span></label>').join('');
      updatePreview();
    }
    const extras=SpecialCards.alternateHighlights(person,issued);
    $('personalHighlights').innerHTML='<h3>대화 하이라이트</h3>'+evidence(person.highlights)+(extras.length?'<ul>'+extras.map(c=>'<li><b>'+esc(c.title)+'</b> <small>'+c.evidence.slice(0,2).map(([k,v])=>esc(k)+' '+esc(v)).join(' · ')+'</small></li>').join('')+'</ul>':'');
  }
  async function refreshCollection(){
    cards=await SpecialStore.collection();
    $('collectionItems').innerHTML=cards.length?cards.map(c=>'<button type="button" data-open-card="'+c.serial+'"><small>'+esc(c.room)+' · '+esc(c.name)+
      (c.pool==='sample'?' · 샘플':'')+'</small>'+esc(c.title)+'</button>').join(''):'<p>발급을 마친 스페셜 카드가 여기에 모여요.</p>';
  }

  async function analyze(data){
    closeParser();busy(true);tell('대화 기록을 집계하고 있어요.');
    const worker=new Worker('analyze-worker.js?v=1');
    try{
      const result=await new Promise((resolve,reject)=>{
        worker.onerror=()=>reject(Error('분석 프로그램을 실행할 수 없어요.'));
        worker.onmessage=({data:message})=>message.error?reject(Error(message.error)):resolve(message.room);
        worker.postMessage(data);
      });
      const saved=await SpecialStore.saveRoom(result);
      await refreshCollection();renderRoom(saved);
      tell('분석을 마쳤어요.');focus('statsHeading');
    }catch(e){failure(e);}finally{worker.terminate();busy(false);}
  }
  function renderThreads(){
    const blocked={old:'올해 기록 없음',solo:'올해 발신자 1명',empty:'메시지 없음',bad:'파일 확인 필요',failed:'분석 실패'};
    $('threadList').innerHTML=threads.map((t,i)=>'<button type="button" data-thread="'+i+'"'+(blocked[t.state]?' disabled':'')+'>'+esc(t.title)+
      (blocked[t.state]?' · '+blocked[t.state]:Number.isInteger(t.messages)?' · '+t.messages+'개':'')+'</button>').join('');
    $('threads').hidden=false;
  }
  $('format').addEventListener('change',()=>{$('orderField').hidden=$('format').value!=='whatsapp';});
  $('upload').addEventListener('submit',event=>{
    event.preventDefault();
    closeParser();busy(true);tell('대화 파일을 읽고 있어요.');
    parser=new Worker('../parse-worker.js?v=20261211-th1');
    parser.onerror=()=>{closeParser();busy(false);failure(Error('대화 파일을 읽는 중 오류가 발생했어요.'));};
    parser.onmessage=({data})=>{
      if(data.threads){threads=data.threads;busy(false);renderThreads();tell('분석할 대화방을 골라 주세요.');return;}
      if(data.chat){$('files').value='';analyze({chat:data.chat});return;}
      if(data.failedThread){const t=threads.find(t=>t.id===data.failedThread);if(t)t.state='failed';renderThreads();}
      else closeParser();
      busy(false);tell(data.error||'파일을 읽을 수 없어요.');
    };
    parser.postMessage({files:Array.from($('files').files),format:$('format').value,order:$('order').value,chooseInstagram:true});
  });
  $('threads').addEventListener('click',event=>{
    const button=event.target.closest('[data-thread]');
    if(!button||!parser)return;
    busy(true);$('threadList').querySelectorAll('button').forEach(b=>{b.disabled=true;});
    tell('선택한 방의 메시지를 읽고 있어요.');parser.postMessage({thread:threads[Number(button.dataset.thread)].id});
  });
  document.querySelectorAll('[data-sample]').forEach(button=>button.addEventListener('click',()=>analyze({sample:button.dataset.sample})));
  $('reveal').addEventListener('click',()=>{$('roomAward').hidden=false;focus('awardHeading');});
  $('choose').addEventListener('click',()=>{$('personal').hidden=false;focus('personalHeading');});
  $('candidates').addEventListener('change',updatePreview);
  $('playful').addEventListener('change',()=>renderPerson());
  $('person').addEventListener('change',()=>{$('playful').checked=false;$('issueStatus').textContent='';renderPerson();});
  $('issue').addEventListener('click',async()=>{
    const option=$('candidates').querySelector('input:checked');
    const choice=option&&choices[Number(option.value)],person=currentPerson();
    if(!choice||!person)return;
    $('issue').disabled=true;
    try{
      const {card,created}=await SpecialStore.issue(room.id,person.key,choice.id,choice.issuer,$('playful').checked);
      await refreshCollection();
      renderPerson(created&&currentPerson()?.key===person.key);
      $('issueStatus').textContent=created?`${card.name}님의 스페셜 카드를 발급했어요. ${serialLabel(card.serial)}`:'이미 발급한 카드를 불러왔어요.';
    }catch(e){
      $('issueStatus').textContent=e.message;$('issue').disabled=false;
      try{await refreshCollection();renderPerson();}catch{}
    }
  });

  function publicDocument(kind,doc){
    const short=(value,size=160)=>String(value||'').slice(0,size);
    const rows=doc.evidence.slice(0,4).map(([k,v])=>[short(k,48),short(v,96)]);
    const base={kind,id:doc.id,room:short(doc.room),evidence:rows};
    if(kind==='room')return {...base,title:SpecialCards.roomTitles[doc.id],reason:SpecialCards.roomCopy(doc.id,SPEC)};
    return {...base,name:short(doc.name),issuer:doc.issuer,serial:doc.serial,title:short(doc.title),type:doc.type,
      copy:short(doc.copy,230),crit:short(doc.crit,420)};
  }
  function shareURL(kind,doc){
    const payload=JSON.stringify(publicDocument(kind,doc));
    const encoded=btoa(Array.from(new TextEncoder().encode(payload),byte=>String.fromCharCode(byte)).join(''));
    const url=new URL('./',location.href);
    url.hash='shared='+encoded.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    return url.href;
  }
  function readShared(){
    const source=location.hash.slice('#shared='.length);
    if(!/^[\w-]{1,12000}$/.test(source))throw Error('공유 링크를 읽을 수 없어요.');
    const bytes=Uint8Array.from(atob(source.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
    const doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    const text=(v,n)=>typeof v==='string'&&v.length<=n;
    const knownEvidence=Array.isArray(doc?.evidence)&&doc.evidence.length<=4&&doc.evidence.every(r=>Array.isArray(r)&&r.length===2&&text(r[0],48)&&text(r[1],96));
    if(!knownEvidence||!text(doc.room,160))throw Error('공유 링크를 읽을 수 없어요.');
    if(doc.kind==='room'&&Object.hasOwn(SpecialCards.roomTitles,doc.id))return publicDocument('room',doc);
    const spec=doc.id==='participation'?{name:'대화 참여 인증서',type:'인증서',issuers:'단톡방 인사처'}:Object.hasOwn(SPEC,doc.id)?SPEC[doc.id]:null;
    if(doc.kind==='personal'&&spec&&spec.issuers.split(',').map(s=>s.trim()).includes(doc.issuer)&&Number.isSafeInteger(doc.serial)&&doc.serial>0&&
      text(doc.name,160)&&text(doc.copy,230)&&text(doc.crit,420))return publicDocument('personal',{...doc,title:spec.name,type:spec.type});
    throw Error('공유 링크를 읽을 수 없어요.');
  }
  IB.certLink=ticket=>shareURL('personal',ticket.specialCard);

  let shared=null;
  document.addEventListener('click',async event=>{
    const open=event.target.closest('[data-open-card]');
    if(open){
      const card=cards.find(c=>c.serial===Number(open.dataset.openCard));
      if(card){$('collectionCard').innerHTML=personalMarkup(card)+'<div class="actions">'+actionButtons('personal',card.serial)+'</div>';$('collectionCard').hidden=false;focus('collectionCard');}
      return;
    }
    const button=event.target.closest('[data-share],[data-save]');
    if(!button)return;
    const kind=button.dataset.share||button.dataset.save;
    const doc=shared||(kind==='room'?{...room.award,room:room.name}:cards.find(c=>c.serial===Number(button.dataset.key)));
    if(!doc)return;
    try{
      if(button.dataset.share){
        const result=await IB.shareLink(shareURL(kind,doc),doc.title);
        if(result==='copied')button.textContent='링크 복사됨';
      }else{
        const surface=button.closest('.actions').previousElementSibling.querySelector(kind==='room'?'.citation':'.tk3d');
        if(!surface)throw Error('저장할 문서를 찾을 수 없어요.');
        const result=await IB.snap(surface,{width:kind==='room'?surface.offsetWidth:360,title:doc.title,
          filename:kind==='room'?'ibang-room-award':serialLabel(doc.serial)});
        if(result==='saved')button.textContent='이미지 저장됨';
      }
    }catch(e){if(e.name!=='AbortError'){button.textContent='다시 시도';tell(e.message||'문서를 공유할 수 없어요.');}}
  });
  $('clear').addEventListener('click',async()=>{
    if(!confirm('이 브라우저의 실험판 분석과 발급 기록을 모두 지울까요?'))return;
    try{await SpecialStore.clear();location.assign('./');}catch(e){failure(e);}
  });

  async function init(){
    if(location.hash.startsWith('#shared=')){
      $('start').hidden=$('collection').hidden=$('collectionLink').hidden=$('localInfo').hidden=true;
      $('shared').hidden=false;
      shared=readShared();
      $('sharedDocument').innerHTML=shared.kind==='room'?awardMarkup(shared):'<div class="personal-display panel">'+personalMarkup(shared)+'</div>';
      $('sharedActions').innerHTML=actionButtons(shared.kind,shared.serial||'');
      return;
    }
    await refreshCollection();
    const previous=await SpecialStore.currentRoom();
    if(previous)renderRoom(previous);
  }
  init().catch(failure);
})();

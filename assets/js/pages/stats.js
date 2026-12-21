(async function () {
  var esc = IB.esc, key = IB.room();
  const session=key==='upload'?IB.sessionId():null;
  // Each placement has one opportunity. Publisher settings control live requests.
  var bottomAd=document.getElementById('bottomAd'),shell=document.querySelector('.shell');
  var adSlots=[],adPlacements={cards:[],bottom:false};
  function syncAds(){
    const visible=rendered&&finished;
    adSlots.forEach((el,i)=>{el.hidden=!(visible&&adPlacements.cards[i]);});
    bottomAd.hidden=!(visible&&adPlacements.bottom);
  }
  async function openCertificates(){
    location.href='certs.html?room='+key;
  }
  var steps=['대화 정리','기록 측정','장면별 근거 정리','상장 후보 선택','발급 후보 준비'];
  /* 분석 중: 왼쪽 대화 말풍선이 위로 흘러 신경망(층 4 · 6 · 6 · 4)을 지나 오른쪽 두 판정(말이 되나 · 웃긴가)으로. 실제 계산이 아니라 그림 */
  function showNN(){
    var W=340,H=300,L=[[120,4],[170,6],[220,6],[270,4]],out=[[316,110],[316,190]],s='',e='',p='',nodes=[];
    L.forEach(function(l,li){var n=l[1];for(var k=0;k<n;k++)nodes.push({x:l[0],y:150+(k-(n-1)/2)*38,li:li});});
    var ins=[[80,90],[80,150],[80,210]];
    function line(a,b,cls,d){return '<line class="'+cls+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'"'+(d!=null?' style="animation-delay:'+d+'s"':'')+'/>';}
    var layer=function(li){return nodes.filter(function(n){return n.li===li;});};
    ins.forEach(function(a){layer(0).forEach(function(b){e+=line(a,[b.x,b.y],'nn-edge');});});
    for(var li=0;li<3;li++)layer(li).forEach(function(a){layer(li+1).forEach(function(b){e+=line([a.x,a.y],[b.x,b.y],'nn-edge');});});
    layer(3).forEach(function(a){out.forEach(function(b){e+=line([a.x,a.y],b,'nn-edge');});});
    var seed=7,rnd=function(){seed=(seed*16807)%2147483647;return seed/2147483647;};
    for(var k=0;k<26;k++){var li2=Math.floor(rnd()*4),A=li2===0?ins[Math.floor(rnd()*3)]:(function(){var a=layer(li2-1);var q=a[Math.floor(rnd()*a.length)];return [q.x,q.y];})(),B=li2===3?out[Math.floor(rnd()*2)]:(function(){var b=layer(li2);var q=b[Math.floor(rnd()*b.length)];return [q.x,q.y];})();
      p+=line(A,B,'nn-pulse',(rnd()*1.6).toFixed(2));}
    nodes.forEach(function(n,i){s+='<circle class="nn-node" cx="'+n.x+'" cy="'+n.y+'" r="8" style="animation-delay:'+(n.li*0.3+(i%3)*0.15).toFixed(2)+'s"/>';});
    out.forEach(function(o,i){s+='<circle class="nn-out" cx="'+o[0]+'" cy="'+o[1]+'" r="11" style="animation-delay:'+(1.2+i*0.3)+'s"/>';});
    var bub='',w=[44,30,52,26,40,34,48,28,44,30,52,26];
    for(var b=0;b<12;b++){var y=20+b*25,me=b%3===1,bw=w[b],x=me?62-bw:6;bub+='<rect class="nn-bub'+(me?' me':'')+'" x="'+x+'" y="'+y+'" width="'+bw+'" height="18" rx="9"/><rect class="nn-txt" x="'+(x+8)+'" y="'+(y+7)+'" width="'+(bw-16)+'" height="4" rx="2"/>';}
    var svg='<svg viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><defs><clipPath id="nnClip"><rect x="0" y="40" width="70" height="220" rx="12"/></clipPath></defs>'+
      '<g clip-path="url(#nnClip)"><g class="nn-chat">'+bub+bub.replace(/y="(\d+)"/g,function(m,v){return 'y="'+(+v+300)+'"';})+'</g></g>'+e+p+s+
      '<text class="nn-lbl" x="316" y="88" text-anchor="middle">말이 되나</text><text class="nn-lbl" x="316" y="222" text-anchor="middle">웃긴가</text></svg>';
    /* ① 통계 분석: 칸마다 제 박자로 켜졌다 꺼짐(실제 계산이 아니라 그림) */
    var mob=innerWidth<600,C=mob?12:18,R=mob?12:10,cells='';
    for(var c2=0;c2<C*R;c2++)cells+='<i'+(rnd()<.35?' class="alt"':'')+' style="--t:'+(1.1+rnd()*1.6).toFixed(2)+'s;--d:-'+(rnd()*2.4).toFixed(2)+'s"></i>';
    shell.classList.add('feed-off');
    document.getElementById('nnBox').innerHTML='<div class="card nn" role="status" aria-live="polite"><div class="nn-steps"><span class="on" id="nnS1"><i>1</i>통계 분석 중</span><span id="nnS2"><i>2</i>신경망</span></div>'+
      '<div class="nn-stage"><div class="nn-g"><div class="nn-grid" style="--c:'+C+'">'+cells+'</div></div><div class="nn-n">'+svg+'</div></div>'+
      '<div class="nn-cap"><b id="nnTitle">대화의 통계를 세는 중</b><span id="nnStep">대화를 기기 안에서 정리하고 있어요</span></div></div>';
  }
  /* 두 번째 단계(신경망)로: 장면 판정 단계(3/5)부터, 단 첫 단계도 적어도 1초는 보여 줌 */
  var nnPh2=false,nnPh2At=0,nnT0=performance.now();
  function nnPhase(stageNo){
    if(nnPh2||stageNo<3)return;
    var w=1000-(performance.now()-nnT0);if(w>0){setTimeout(function(){nnPhase(stageNo);},w);return;}
    var card=document.querySelector('#nnBox .card.nn');nnPh2=true;nnPh2At=performance.now();if(!card)return;card.classList.add('ph2');
    var s1=document.getElementById('nnS1'),s2=document.getElementById('nnS2'),t=document.getElementById('nnTitle');
    if(s1){s1.className='done';s1.firstChild.textContent='✓';}if(s2)s2.className='on';if(t)t.textContent='신경망이 대화를 읽는 중';
  }
  var bar=document.getElementById('prog'),stage=document.getElementById('stage'),btn=document.getElementById('go');
  var worker, liveCards=null, rendered=false, finished=false, navigating=false;
  var fail=function(msg){if(worker)worker.terminate();shell.classList.remove('feed-off');document.getElementById('nnBox').replaceChildren();stage.textContent=msg||'심사 오류 · 다시 시도해 주세요';btn.disabled=false;btn.textContent=msg&&msg.includes('다시 올려')?'대화 다시 올리기':'다시 시도';btn.onclick=()=>msg&&msg.includes('다시 올려')?location.assign('index.html'):location.reload();};
  /* 분석이 끝나면: 방 이름 화면(있으면) → 통계 피드 */
  var shown=false;
  function showFeed(){
    document.getElementById('roomScreen').hidden=true;shell.classList.remove('feed-off');
    syncAds();scrollTo(0,0);
  }
  /* 진행 막대는 실제보다 앞서 감 (UX): 실제 단계 + 여유, 시간이 지나면 95%까지 저절로. 끝나면 100% */
  var shownP=0,actualP=0,progT0=performance.now(),progDone=false;
  bar.style.transition='none';
  (function tick(){
    if(progDone)return;
    var t=performance.now()-progT0,target=Math.min(.95,Math.max(actualP+.22,1-Math.exp(-t/700)));
    shownP+=(target-shownP)*.12;bar.style.width=(shownP*100).toFixed(1)+'%';requestAnimationFrame(tick);
  })();
  /* 분석 화면은 적어도 2초 보여 줌 */
  var NN_MIN=2000;
  /* 카드 글꼴을 분석 화면 동안 미리 받아 둠 (피드가 뜬 뒤 글꼴이 바뀌며 흔들리지 않게). 최대 3초 기다림 */
  var fontsDone=!document.fonts,sample='0123456789,.%+–개명자회번분시월일년층장배우리방의 시작말풍선원고웃음사진첩수다왕';
  if(document.fonts)Promise.race([Promise.all(["800 48px 'Noto Sans KR'","700 15px 'Noto Sans KR'","500 14px 'Noto Sans KR'"].map(f=>document.fonts.load(f,sample))),new Promise(r=>setTimeout(r,3000))]).catch(()=>{}).then(()=>{fontsDone=true;ready();});
  function ready(){
    if(!rendered||!finished)return;
    /* 분석 화면은 적어도 2초, 그중 신경망 단계도 적어도 1.5초 */
    var now=performance.now(),wait=Math.max(NN_MIN-(now-progT0),nnPh2?nnPh2At+1500-now:300);
    if(!shown&&(wait>0||!nnPh2)){setTimeout(ready,Math.max(50,wait));return;}
    if(!shown&&!fontsDone)return;
    progDone=true;bar.style.transition='width .35s ease-out';
    bar.style.width='100%';
    stage.textContent='심사 완료 · '+N+'명';
    btn.disabled=false;btn.textContent='다음 · 시상식 →';
    if(!shown){
      shown=true;document.getElementById('nnBox').replaceChildren();
      if(roomCard){
        var rs=document.getElementById('roomScreen');
        var k0=0;document.getElementById('rsName').innerHTML=roomCard.name.split(' ').map(w=>'<b class="rs-w">'+Array.from(w).map(ch=>'<span style="animation-delay:'+((k0++)*0.05).toFixed(2)+'s">'+esc(ch)+'</span>').join('')+'</b>').join(' ');
        document.getElementById('rsName').setAttribute('aria-label',roomCard.name);
        document.getElementById('rsWho').textContent=(roomCard.members||[]).join(' · ');
        document.getElementById('rsTags').innerHTML=(roomCard.tags||[]).map(t=>'<span><small>'+esc(t.label)+'</small>'+esc(String(t.value).split(' · ')[0])+'</span>').join('');
        rs.hidden=false;
        document.getElementById('roomGo').onclick=showFeed;
      }else showFeed();
    }
    btn.onclick=async()=>{
      if(navigating)return;
      navigating=true;btn.disabled=true;
      try{
        if(key==='upload'){const row=await IB.readSession();if(!row.snapshot||row.snapshot.version!==IB_CONFIG.snapshotVersion||!row.snapshot.result)throw Error('저장된 분석 버전이 맞지 않습니다. 대화 파일을 다시 올려 주세요.');}
        await openCertificates();
      }catch(e){navigating=false;fail(e.message);}
    };
  }
  var pool=IB.issuancePool(key,ChatStorage.pool());
  var adConfig=window.IB_CONFIG;
  var monetization=IBStatsMonetization.create(adConfig,pool==='live'&&location.hostname===adConfig.productionHost);
  var data,doneMsg=null;
  try{
    data=await new Promise((resolve,reject)=>{
      IB.withIssuanceDB(pool,db=>new Promise((complete,abort)=>{
        showNN();
        worker=new Worker('assets/js/engine/analysis-worker.js?v=cbec9690');
        worker.onerror=()=>{if(!finished)abort(Error('심사 Worker 오류'));};
        worker.onmessage=async ({data:d})=>{
          try{
            if(d.error)throw Error(d.error);
            if(d.stage){
              if(d.stage===1){monetization.recordStart(session);if(window.ibTrack)ibTrack('analysis_start',{device:matchMedia('(pointer: coarse)').matches?'mobile':'pc'});}
              actualP=d.stage/5;stage.textContent='인증서 심사 중 · '+d.stage+'/5 '+steps[d.stage-1];var ns=document.getElementById('nnStep');if(ns)ns.textContent=d.stage+'/5 · '+steps[d.stage-1];nnPhase(d.stage);
            }
            if((d.cards||d.done)&&d.version!==IB_CONFIG.snapshotVersion)throw Error('분석 프로그램 버전이 맞지 않습니다. 새로고침해 주세요.');
            if(d.cards)liveCards=d.cards;
            if(!d.done)return;nnPhase(5);doneMsg=d;
            if(!d.cached){
              monetization.recordStart(session);if(window.ibTrack)ibTrack('analysis_done',{cards:(liveCards||[]).length});
              if(key==='upload'&&(!d.snapshot||d.snapshot.version!==IB_CONFIG.snapshotVersion||!d.snapshot.result))throw Error('분석 결과를 저장할 수 없습니다. 새로고침해 주세요.');
              if(!IB.saveDB(d.db,pool))throw Error('발급 기록을 저장할 수 없어요.');
              if(key==='upload'&&!(await ChatStorage.complete(session,d.snapshot,{quotes:d.quotes||{},citations:d.citations||{},opening:liveCards?.[0]?.messages||null})))throw Error('분석 세션이 만료되었어요.');
            }
            if(key==='upload'){const row=await IB.readSession();if(!row.snapshot||row.snapshot.version!==IB_CONFIG.snapshotVersion||!row.snapshot.result)throw Error('분석 결과가 저장되지 않았습니다. 대화 파일을 다시 올려 주세요.');}
            worker.terminate();
            resolve(liveCards||[]);
            complete();finished=true;ready();
          }catch(e){abort(e);}
        };
        worker.postMessage({key,session,db});
      })).catch(e=>{reject(e);fail(e.message);});
    });
  }catch(e){fail(e.message);return;}
  var roomCard=data.find(c=>c.kind==='roomName')||null;
  /* 통계 끝: 통계적으로 뽑은 최고의 순간 (Hans 12-22, 예전엔 인증서 페이지의 팩). 발급 번호는 인증서 페이지와 같은 원장 */
  (async function moments(){
    try{
      var R=null,quotes=null,citations=null;
      if(key==='upload'){var row=await IB.readSession();R=row.snapshot&&row.snapshot.result;quotes=row.local&&row.local.quotes;citations=row.local&&row.local.citations;}
      else if(doneMsg&&doneMsg.snapshot){R=doneMsg.snapshot.result;quotes=doneMsg.quotes;citations=doneMsg.citations;}
      if(!R||!window.Engine||!IB.issuedTicket)return;
      var out=await IB.withIssuanceDB(pool,ledger=>{var m=Engine.issueMoments(R,window.TD,ledger);if(!IB.saveDB(ledger,pool))throw Error('발급 기록을 저장할 수 없어요.');return m;});
      if(!out||!out.moments.length)return;
      var person=i=>out.people.find(p=>p.i===i)||null;
      document.getElementById('moGrid').innerHTML=out.moments.map(it=>IB.issuedTicket(it.x,it.name,{R,quotes,citations,person:person(it.i)})).join('');
      document.getElementById('moWhy').textContent=out.few?'대화가 길수록 더 좋은 순간이 나와요':'이 방의 실제 대화에서 찾은 장면이에요';
      document.getElementById('moments').hidden=false;
    }catch(e){console.warn('최고의 순간',e);}
  })();
  data=data.filter(c=>c.kind!=='roomName'); /* 톡방 이름은 따로 첫 화면 (+ 인증서 팩 첫 장) */
  var N=data[0].people,room={name:data[0].room};
  var m2=m=>m>=1000?(m/1000).toFixed(2)+'km':m.toFixed(2)+'m',fmt=n=>Math.round(n).toLocaleString('ko-KR'),pct=n=>Number(n).toFixed(1)+'%',dur=n=>[Math.floor(n/1440)?Math.floor(n/1440)+'일':'',Math.floor(n%1440/60)?Math.floor(n%1440/60)+'시간':'',n%60?n%60+'분':''].filter(Boolean).join(' ')||'0분';
  document.getElementById('brand').innerHTML=IB.mark(34)+'이방뭐야';
  document.getElementById('roomName').textContent=room.name;
  // TODO(design): individual kind-specific visual treatments. Existing card shell/palette retained.
  /* 위젯 색: 색 패널과 어두운 패널을 섞음 (어두운 패널의 그래프는 노랑) */
  var COL=['#EE66A6','#1C1C1C','#1C1C1C','#E8693A','#1C1C1C','#FFE45C','#B8C4FF','#1C1C1C','#5CD6A0','#1C1C1C','#FFEEDB','#1C1C1C']; /* 이방뭐야 파랑은 카드 색에서 뺌(강조가 겹쳐 보여서) → 민트 */
  /* PC 벤토: 넓은 것(2칸) · 긴 것(2줄) */
  var SIZE={peakPeriod:'w2',hours:'w2',continuous:'w2',settlement:'w2',memes:'w2',mood:'w2',styleMatch:'w2',initiative:'w2'}; /* 가로 2칸만 종류로. 높이는 내용으로(조적식) */
  var cards=[];
  function card(n,inner,kind){
    /* 카드는 모두 어두운 바탕 · 카드 색은 테두리(바탕과 사이를 띄운 선). 검정 칸 카드는 옅은 미색 테두리 */
    /* 기본 강조 색은 이방뭐야 파랑(회색 테두리 카드). 색 테두리 카드는 그 색이 '고른 강조 색'으로 카드 곳곳에 쓰임(.cc). 테두리 색에는 파랑이 없음 */
    var i=n%COL.length,dark=true,grey=COL[i]==='#1C1C1C',oc=grey?'rgba(244,241,234,.26)':COL[i],hl=grey?'#4A86FF':COL[i];
    var save='<button class="save" type="button">사진 저장</button>';
    cards.push('<article class="card'+(dark?' dk':'')+(grey?'':' cc')+(SIZE[kind]?' '+SIZE[kind]:'')+'" data-i="'+n+'" data-kind="'+kind+'" style="--paper:#1C1C1C;--ink:#F4F1EA;--oc:'+oc+';--vz:'+hl+';background:#1C1C1C;color:#F4F1EA" aria-roledescription="카드"><div class="cf">'+save+inner+'<button class="flip-btn" type="button" data-flip="'+n+'" aria-expanded="false">상세보기</button></div></article>');
  }
  var mins=m=>m<1?'1분 안':m<60?Math.round(m)+'분':(Math.floor(m/60)+'시간'+(Math.round(m%60)?' '+Math.round(m%60)+'분':'')),one2=n=>(Math.round(n*10)/10).toLocaleString('ko-KR');
  var title=v=>'<div class="k">'+esc(v)+'</div>',big=v=>'<div class="big">'+esc(v)+'</div>',p=v=>'<p>'+esc(v)+'</p>';
  // Private excerpts only when explicitly revealed. Never included in saved cards.

  const V=IB.viz,bars=rows=>V.bars(rows);
  function render(c){
    switch(c.kind){
      case 'opening':if(c.messages)c.messages=c.messages.filter((m,k,A)=>!k||!(m.who===A[k-1].who&&m.at===A[k-1].at&&m.text===A[k-1].text&&m.media===A[k-1].media)); /* 예전에 저장한 첫 메시지의 중복도 거름 */
        return title('우리 방의 시작')+big('D+'+fmt(c.dplus))+p('최초 확인 기록 '+c.day+' · '+c.asOf+' 기준')+
        (c.messages&&c.messages.length&&IB.chat?'<div class="op-chat">'+IB.chat(c.messages,{compact:true,noDays:true})+'</div>':p('첫 메시지 · '+(c.firstName||'')+(c.firstType==='text'?'':' · '+(c.firstType==='photo'?'미디어':'이모티콘'))));
      case 'peakPeriod':return c.period==='month'?title('우리 방의 최다 활동월')+big(c.label)+p(fmt(c.chars)+'자 · 전체 글자 수의 '+pct(c.share)):title('우리 방의 최다 활동일')+'<div class="big big-date">'+esc(c.label)+'</div>'+p((c.weekday?c.weekday+'요일 · ':'')+fmt(c.chars)+'자 · 전체 글자 수의 '+pct(c.share))+(c.monthLabel?p('가장 활발한 달은 '+c.monthLabel+' ('+fmt(c.monthChars)+'자)'):'');
      case 'total':return title('우리 방의 말풍선')+big(fmt(c.total)+'개')+p('한 줄씩 위로 쌓으면 약 '+m2(c.total*0.0091))+p(c.people+'명이 보낸 2026년 메시지 전체');
      case 'roomName':return title('우리 방의 이름')+'<div class="big rn-name">'+esc(c.name)+'</div>'+p(c.people+'명이 만든 2026년의 방')+((c.traits||[]).filter(t=>t.times>=1&&t.name!==c.name.split(' ')[0]&&c.name.indexOf(t.name)<0).slice(0,3).map(t=>'<p class="rn-alt">'+esc(t.name)+' <b>×'+t.times+'</b></p>').join(''))+(c.tags.length?'<div class="rn-tags">'+c.tags.map(t=>'<span><small>'+esc(t.label)+'</small>'+esc(t.value)+'</span>').join('<i aria-hidden="true"></i>')+'</div>':'');
      case 'chars':return title('우리 방의 원고')+big(m2(c.meters||c.total*0.0053))+p(fmt(c.total)+'자를 한 줄로 이은 길이');
      case 'laugh':return title('우리 방의 웃음 길이')+big(c.meters.toFixed(1)+'m')+p('ㅋ '+fmt(c.total)+'개');
      case 'photos':return title('우리 방의 사진첩')+big(fmt(c.total)+'장');
      case 'talker':return title('우리 방의 수다왕')+big(c.top[0].name)+p(fmt(c.top[0].chars)+'자 · '+pct(c.top[0].share))+bars(c.top.slice(0,12).map(x=>({name:x.name,label:fmt(x.chars)+'자 · '+pct(x.share),share:x.share/(c.top[0].share||1)*100})))+(c.top.length>12?p('외 '+(c.top.length-12)+'명'):'');
      case 'hours':{if(!c.week)return title('우리 방의 시간대별 메시지')+big(String(c.peakHour).padStart(2,'0')+'시');
        const pk=c.peak||{weekday:0,hour:c.peakHour,count:0},W=['일','월','화','수','목','금','토'];
        return title('우리 방의 요일 × 시간')+'<div class="big big-date">'+W[pk.weekday]+'요일 '+pk.hour+'시</div>'+V.heat(c.week,{peak:[pk.weekday,pk.hour]})+p('가장 뜨거운 시간 · '+fmt(pk.count)+'개');}
      case 'burst':return title('우리 방이 터진 10분')+big(fmt(c.count)+'개')+p(c.label+'부터 10분 이내');
      case 'drip':return title('우리 방의 올해 드립')+big(c.count+'명')+p(c.name+'의 메시지 · '+c.label)+(c.messages&&c.messages.length&&IB.chat?'<div class="op-chat dr-chat">'+IB.chat(c.messages,{compact:true,noDays:true})+'</div>':'');
      case 'photoDay':return title('우리 방의 사진이 가장 많았던 날')+big(fmt(c.total)+'장')+p(c.label+' · 전체 사진의 '+pct(c.share));
      case 'percentile':return title('우리 방의 대화량 순위')+big(pct(c.topPercent));
      case 'continuous':return title('우리 방의 최장 대화')+'<div class="big big-duration">'+esc(dur(c.minutes))+'</div>'+p(c.startLabel)+p(fmt(c.count)+'개 메시지 · '+c.memberCount+'명');
      case 'word':return title('우리 방의 단골 단어')+(c.word?big('“'+c.word+'”')+p(fmt(c.count)+'회'):big(fmt(c.count)+'회'))+(c.words&&c.words.length?'<ol class="rec">'+c.words.slice(0,6).map(w=>'<li><b>'+esc(w.word)+'</b><span>'+esc(w.name)+'의 단골</span><em>'+fmt(w.count)+'회</em></li>').join('')+'</ol>':'');
      case 'replySpeed':{const ps=c.people,slow=Math.max(...ps.map(x=>x.median))||1;return title('우리 방의 답장 속도 중앙값')+big(ps[0].name)+p('답장까지 보통 '+mins(ps[0].median))+bars(ps.slice(0,12).map(x=>({name:x.name,label:mins(x.median),share:Math.max(6,100*(slow-x.median+1)/(slow+1))})));}
      case 'personRank':return title('우리 방 사람들의 대화량 순위')+big(c.people[0].name)+p('상위 '+c.people[0].topPercent+'% · 하루 평균 '+one2(c.people[0].perDay)+'개')+bars(c.people.slice(0,12).map(x=>({name:x.name,label:'상위 '+x.topPercent+'%',share:Math.max(4,100-x.topPercent)})))+'<p class="est">보통 단톡방 이용자 기준 추정</p>';
      case 'initiative':{const ps=c.people,mx=Math.max(1,...ps.map(x=>Math.max(x.opens,x.closes)));return title('우리 방의 대화 주도권')+big(ps[0].name)+p('대화를 가장 많이 여는 사람 · '+fmt(ps[0].opens)+'번')+
        V.duo(['여는','끝내는','답장 받음'],ps.slice(0,8).map(x=>({name:x.name,a:fmt(x.opens),sa:x.opens/mx*100,b:fmt(x.closes),sb:x.closes/mx*100,c:x.answered+'%'})),{label:'사람마다 대화를 연 횟수 · 끝낸 횟수'});}
      case 'milestone':{const nx=c.next,top=c.top,man=v=>{const m=v/10000;return (m>=100?Math.round(m):Math.round(m*10)/10).toLocaleString('ko-KR')+'만 자';};
        /* 책 순위표: 책들(짧은 것부터) 사이에 우리 방이 끼어 들어감. 넘은 책은 ✓, 훨씬 긴 책은 막대를 물결로 자름 */
        const rows=c.books.map(b=>({name:b.name,v:b.chars,label:man(b.chars),done:b.done}));rows.splice(rows.filter(r=>r.v<=c.total).length,0,{name:'우리 방',v:c.total,label:man(c.total),us:true});
        return title('우리 방의 원고 분량')+(top?'<div class="big big-date">'+esc(top.name)+' '+top.times+'권</div>':big(man(c.total)))+
        p(nx?nx.name+'까지 '+Math.max(0,Math.round((100-nx.progress)*10)/10)+'% 남음'+(c.eta?' · 이 속도면 '+c.eta.y+'년 '+c.eta.mo+'월':''):'준비한 책을 모두 넘었어요')+
        V.ladder(rows,{label:'책 분량 사이 우리 방 글자 수'})+'<p class="est">공백 뺀 글자 수 · 책 분량은 추정</p>';}
      case 'memes':{const M=c.memes,ch=c.chart;
        /* 유행어마다 주별 사용 횟수 선. 가장 큰 유행어는 굵게, 전성기에 이름 */
        const svg=ch&&M[0].weekly?V.line(M.map((m,k)=>({name:m.word,v:m.weekly,on:!k})),{min:0,h:150,tags:'peak',x:ch.ticks.map(t=>({i:t.i,label:t.label})),label:'유행어별 주간 사용 횟수'}):'';
        return title('우리 방의 유행어')+big('\u201c'+M[0].word+'\u201d')+p('처음 쓴 사람 '+M[0].starter+' · '+M[0].users+'명이 '+fmt(M[0].count)+'번')+(M[0].variants&&M[0].variants.length?p('같은 말: '+M[0].variants.join(' · ')):'')+svg+
          '<div class="mm">'+M.map(m=>'<div class="mm-r"><b><i aria-hidden="true"></i>'+esc(m.word)+'</b><span>'+m.born.mo+'/'+m.born.da+' 탄생 · '+m.peak+'월 전성기 · '+m.last.mo+'/'+m.last.da+' 마지막 · '+m.users+'명 '+fmt(m.count)+'번</span></div>').join('')+'</div>';}
      case 'styleMatch':{const pr=c.pairs[0],Q=c.unit==='quarter',L=Q?['1분기','2분기','3분기','4분기']:['1','2','3','4','5','6','7','8','9','10','11','12'],hot=new Set([pr.a,pr.b]);
        const mp=c.map&&c.map.people.length?V.map(c.map.people.map(q=>({name:q.name,pts:q.pts,on:hot.has(q.name)})),{label:'사람마다 기간별 말투 위치'}):'';
        return title('우리 방의 말투 유사도')+big(pr.a+' · '+pr.b)+p('지금 말투가 '+pr.last+'% 닮았어요'+(pr.rise>=5?' · 처음 '+pr.first+'%':''))+(c.rising&&!(hot.has(c.rising.a)&&hot.has(c.rising.b))?p('가장 많이 닮아진 짝 · '+c.rising.a+' · '+c.rising.b+' '+c.rising.first+'% → '+c.rising.last+'%'):'')+mp+
          /* 굵은 두 사람이 닮은 정도: 기간마다 퍼센트 */
          '<div class="smt">'+esc(pr.a)+' · '+esc(pr.b)+' 닮은 정도</div>'+V.cols(pr.series.map((v,k)=>({label:L[k],v,text:v==null?'–':v,title:L[k]+(Q?'':'월')+' '+(v==null?'–':v+'%')})),{values:true,max:100,h:52,label:'기간마다 닮은 정도'})+
          '<p class="est">글자 2개 묶음 '+(c.map?c.map.features:250)+'가지의 쓰는 빈도로 비교(버로스 델타) · 지도는 '+(Q?'분기':'달')+'마다 말투 위치</p>';}
      case 'mood':{const ln=c.line,mx=Math.max(...ln.filter(v=>v!=null).map(Math.abs),.5);
        return title('우리 방의 기분 그래프')+'<div class="big big-date">'+c.best+'월이 가장 즐거웠어요</div>'+V.line([{name:'기분',v:ln,on:true}],{min:-mx,max:mx,zero:0,area:true,h:132,side:['😊','😢'],marks:[{i:c.worst-1,cls:'lo'}],focus:{i:c.best-1,top:'최고',value:c.best+'월',bottom:'😊'},x:[1,3,5,7,9,11].map(m=>({i:m-1,label:m+'월'})),label:'달마다 기분'})+p(c.worst+'월이 가장 힘들었어요'+(c.why?' · '+c.why:''));}
      case 'meetups':{const mx=Math.max(1,...c.byMonth);return title('우리 방의 만남')+big('약 '+fmt(c.count)+'번')+V.cols(c.byMonth.map((v,i)=>({label:i+1,v,title:(i+1)+'월 '+v+'번'})),{units:true,h:Math.max(30,mx*15),label:'달마다 만난 횟수'})+(c.longestGap?p('가장 오래 못 만난 기간 '+fmt(c.longestGap)+'일'):'')+'<p class="est">평소보다 아주 긴 낮 공백으로 추정</p>';}
      case 'shortLong':return title('우리 방의 단답과 장문')+big(pct(c.short)+' / '+pct(c.long));
      case 'longest':return title('우리 방의 가장 긴 말풍선')+big(fmt(c.v)+'자')+p(c.name+' · '+c.label);
      case 'echo':return title('우리 방의 메아리')+big(c.count+'연속')+p(c.members+'명이 같은 말을 보냈어요 · '+c.label);
      case 'silence':return title('우리 방의 가장 길었던 침묵')+'<div class="big big-duration">'+esc(dur(c.minutes))+'</div>'+p((c.startLabel||'')+' ~ '+(c.endLabel||c.label));
      case 'settlement':return title('우리 방의 정산')+'<div class="big"><span class="big-label">뿌링클 순살</span>'+esc(fmt(c.units)+'개')+'</div>'+p('정산 추정액 '+fmt(c.amount)+'원');
      case 'english':return title('우리 방의 영어왕')+big(c.name)+p(fmt(c.letters)+'개 영문자 · '+pct(c.share));
      case 'tagged':return title('우리 방의 연예인')+big(c.name)+p(fmt(c.count)+'회');
      default:return '';
    }
  }
  // Explain every card from its measured, locally stored aggregate data.
  function statDetail(c){
    let heading='',rows=[],method='';
    const item=(a,b)=>rows.push([a,b]),one=n=>(Math.round(n*10)/10).toLocaleString('ko-KR',{maximumFractionDigits:1});
    switch(c.kind){
      case 'opening':heading='우리 방의 시작';item('최초 확인일',c.day);item('집계 기준일',c.asOf);item('경과 일수','D+'+fmt(c.dplus));item('첫 메시지 발신자',c.firstName||'기록 없음');item('첫 메시지 유형',({text:'텍스트',photo:'사진',emoticon:'이모티콘'})[c.firstType]||'미디어');method='최초 확인 날짜부터 기준일까지의 달력 날짜 차이입니다. 방 개설일은 확인할 수 없으며 초대 안내는 첫 실제 메시지에서 제외합니다.';break;
      case 'peakPeriod':heading=c.period==='month'?'우리 방의 최다 활동월':'우리 방의 최다 활동일';item('최고 기록',c.label+(c.weekday?' ('+c.weekday+')':''));item('글자 수',fmt(c.chars)+'자');item('전체 글자 수',fmt(c.totalChars)+'자');item('점유율',pct(c.share));if(c.monthLabel)item('가장 활발한 달',c.monthLabel+' · '+fmt(c.monthChars)+'자');method='공백을 제외한 텍스트의 글자 수를 날짜별로 합산해 가장 많은 날을 고릅니다. 달별 합계는 함께 보여 줍니다.';break;
      case 'total':heading='우리 방의 말풍선';item('메시지 수',fmt(c.total)+'개');item('참여자',fmt(c.people)+'명');item('쌓은 높이',(c.total*0.0091).toFixed(2)+'m');item('아파트 높이',fmt(Math.max(1,Math.round(c.total*0.0091/3)))+'층');method='말풍선 한 개를 한 줄(35px, 약 0.91cm)로 가정합니다. 아파트 층당 3m 기준입니다. 2026년 실제 발신 메시지(텍스트, 사진 등 미디어, 이모티콘)를 포함하고 시스템 메시지는 제외합니다.';break;
      case 'roomName':heading='우리 방의 이름';item('이름',c.name);c.traits.forEach(t=>item(t.name,t.value+' · ×'+t.times));method='예전 인증서 기준을 방 전체로 모아, 기준의 몇 배(×)인지가 가장 큰 말투 하나와 주제 하나를 이어 붙였습니다.';break;
      case 'chars':{const m=c.meters||c.total*0.0053;heading='우리 방의 원고';item('글자 수',fmt(c.total)+'자');item('한 줄 길이',m2(m));item('400m 트랙',one(m/400)+'바퀴');method='공백을 제외한 글자를 한 줄로 이은 길이를 추정합니다(한 글자 5.3mm). 운동장 한 바퀴는 400m 기준입니다.';break;}
      case 'laugh':heading='우리 방의 웃음 길이';item('ㅋ 개수',fmt(c.total));item('추정 길이',c.meters.toFixed(3)+'m');method='ㅋ 한 글자를 4.5mm로 가정하여 개수에 곱합니다. 실제 길이를 측정한 값은 아닙니다.';break;
      case 'photos':heading='우리 방의 사진첩';item('확인된 사진',fmt(c.total)+'장');method='내보내기 파일에서 사진 수를 확인할 수 있는 기록만 집계합니다. 일반 파일·동영상·종류 미확인 미디어는 제외합니다.';break;
      case 'talker':heading='우리 방의 수다왕';c.top.forEach((x,i)=>item((i+1)+'위 · '+x.name,fmt(x.chars)+'자 · '+pct(x.share)+' · '+fmt(x.messages)+'개 메시지'));method='공백을 제외한 글자 수 순위입니다. 메시지 수는 참고값입니다.';break;
      case 'hours':heading='우리 방의 요일 × 시간';if(c.week)['일','월','화','수','목','금','토'].forEach((w,k)=>{const row=c.week[k],top=row.indexOf(Math.max(...row));item(w+'요일',fmt(row.reduce((a,b)=>a+b,0))+'개 · 최다 '+top+'시');});c.hours.forEach((v,i)=>item(String(i).padStart(2,'0')+'시',fmt(v)+'개'));method='메시지 기록 시각을 요일과 시(hour)로 나누어 7 × 24칸에 합산합니다. 진한 칸일수록 메시지가 많습니다.';break;
      case 'replySpeed':heading='우리 방의 답장 속도 중앙값';c.people.forEach(x=>item(x.name,mins(x.median)+' · 답장 '+fmt(x.n)+'번'));method='다른 사람의 메시지 뒤 6시간 안에 보낸 첫 메시지까지 걸린 시간의 중앙값입니다. 빠른 순입니다.';break;
      case 'personRank':heading='우리 방 사람들의 대화량 순위';c.people.forEach(x=>item(x.name,'상위 '+x.topPercent+'% · 하루 '+one(x.perDay)+'개'));item('집계 기간',fmt(c.days)+'일');method='사람마다 하루 평균 메시지 수를, 보통 단톡방 이용자의 하루 메시지 수 분포(추정: 중앙값 하루 '+c.assumedMedian+'개)와 비교한 값입니다. 실제 이용자 표본이 아닌 추정치입니다.';break;
      case 'initiative':heading='우리 방의 대화 주도권';c.people.forEach(x=>item(x.name,'여는 '+fmt(x.opens)+' · 끝내는 '+fmt(x.closes)+' · 답장 받음 '+x.answered+'%'));item('대화 수',fmt(c.conversations)+'번');method='2시간 넘게 끊기면 새 대화로 봅니다. 3개 미만이거나 혼자 말한 대화는 뺍니다. 답장 받음은 내 메시지 뒤 5분 안에 다른 사람이 말한 비율입니다.';break;
      case 'milestone':heading='우리 방의 원고 분량';item('지금까지',fmt(c.total)+'자');item('최근 하루 평균',fmt(c.pace)+'자');c.books.forEach(b=>item(b.name,fmt(b.chars)+'자'+(b.done?' · 넘음':'')));method='공백을 뺀 글자 수입니다. 속도는 최근 90일 하루 평균이고, 책 분량은 쪽수와 쪽당 글자 수로 어림한 추정치입니다.';break;
      case 'memes':heading='우리 방의 유행어';c.memes.forEach(m=>item(m.word+(m.variants&&m.variants.length?' ('+m.variants.join(' · ')+')':''),m.starter+' 처음 · '+m.born.mo+'/'+m.born.da+' 탄생 · '+m.peak+'월 전성기 · '+m.last.mo+'/'+m.last.da+' 마지막 · '+m.users+'명 '+fmt(m.count)+'번'));method='대화 중간에 생겨 두 명 이상이 여러 날 돌려 쓴 짧은 말입니다. 여러 낱말은 조사를 떼고 묶고(분위기가 좋아 · 분위기는 좋아), 첫 글자 줄임말(분좋)도 같은 말로 셉니다. 누구나 쓰는 말과 한 해 내내 고르게 쓰는 말은 뺍니다.';break;
      case 'styleMatch':heading='우리 방의 말투 유사도';c.pairs.forEach(x=>item(x.a+' · '+x.b,x.first+'% → '+x.last+'%'));method='방에서 자주 나온 글자 2개 묶음 '+(c.map?c.map.features:250)+'가지를 사람 · '+(c.unit==='quarter'?'분기':'달')+'마다 세어 z점수로 바꾸고, 두 사람의 평균 차이를 거리로 씁니다(버로스 델타). 같은 사람의 다른 시기만큼 가까우면 100%, 가장 먼 짝들이 0%. 지도 · 3D는 그 거리를 펼친 그림(다차원 척도법)입니다.';break;
      case 'mood':heading='우리 방의 기분 그래프';c.line.forEach((v,i)=>{if(v!=null)item((i+1)+'월',(v>0?'+':'')+v);});method='주마다 웃음 · 좋은 말은 더하고 ㅠㅠ · 불평은 빼서(평소와 비교한 점수) 3주씩 고른 뒤 달마다 평균했습니다. 재미로 보는 그래프입니다.';break;
      case 'meetups':heading='우리 방의 만남';item('추정 만남',fmt(c.count)+'번');c.byMonth.forEach((v,i)=>{if(v)item((i+1)+'월',v+'번');});if(c.longestGap)item('가장 오래 못 만난 기간',fmt(c.longestGap)+'일');if(c.typical)item('평소 낮 공백',mins(c.typical));if(c.cut)item('만남으로 보는 공백',mins(c.cut)+' 이상 (약속 · 도착 말이 있으면 '+mins(c.cutWords)+' 이상)');method='낮(9–19시)에 대화가 끊긴 시간을 이 방의 평소와 비교해, 아주 긴 공백이 있었던 날을 만난 날로 봅니다. 공백 직전 3시간 안에 약속 · 도착 말(만나자 · 어디야 · 도착 …)이 있으면 조금 짧아도 셉니다. 추정치입니다.';break;
      case 'burst':heading='우리 방이 터진 10분';item('시작',c.label);item('메시지 수',fmt(c.count)+'개');method='첫 메시지 시점부터 10분 미만의 이동 구간에서 메시지가 가장 많았던 기록입니다.';break;
      case 'drip':heading='우리 방의 올해 드립';item('발신자',c.name);item('시각',c.label);item('웃음 반응 인원',c.count+'명 / '+N+'명');method='직후 2분 및 10개 메시지 이내에 ㅋㅋ로 반응한 서로 다른 참여자 수를 추정합니다. 실제 답장 연결을 보장하지 않습니다.';break;
      case 'photoDay':heading='우리 방의 사진이 가장 많았던 날';item('날짜',c.label);item('사진',fmt(c.total)+'장');item('전체 사진 비중',pct(c.share));method='날짜별 확인된 사진 수가 가장 높은 날입니다.';break;
      case 'percentile':heading='우리 방의 대화량 순위';item('상위 비율',pct(c.topPercent));item('비교 표본',fmt(c.sampleSize)+'개 방');method='비교 표본 중 이 방 이상의 메시지 수를 기록한 방의 비율입니다.';break;
      case 'continuous':heading='우리 방의 최장 대화';item('예상 배터리 소모','약 '+Math.round(c.minutes/6)+'%p');item('시작 시각',c.startLabel);item('종료 시각',c.endLabel);item('실제 경과 시간',dur(c.minutes)+' ('+fmt(c.minutes)+'분)');item('메시지 수',fmt(c.count)+'개');item('분당 평균',one(c.count/Math.max(1,c.minutes))+'개');item('참여자 수',fmt(c.memberCount)+'명');item('최대 메시지 간격',c.maxGap+'분');method='메시지 간격이 10분 이하이며, 60분 이상 이어지고 메시지가 20개 이상인 구간을 비교합니다. 배터리는 화면을 켜 둔 채 1시간에 10%p로 가정합니다.';break;
      case 'word':heading='우리 방의 단골 단어';if(c.word)item('단어',c.word);item('출현 횟수',fmt(c.count)+'회');(c.words||[]).forEach(w=>item(w.name+'의 단골',w.word+' · '+fmt(w.count)+'회'));item('집계 기간',fmt(c.days||1)+'일');item('하루 평균',one(c.count/Math.max(1,c.days||1))+'회');method='URL · 참여자 이름 · 누구나 매일 쓰는 말(그래, 진짜, 오늘 …)을 뺀 표기 단위 출현 횟수입니다. 하루 평균은 첫 메시지일부터 마지막 메시지일까지, 메시지가 없는 날도 포함해 계산합니다.';break;
      case 'shortLong':heading='우리 방의 단답과 장문';item('단답 (5자 이하)',pct(c.short));item('중간 (6–59자)',pct(c.middle));item('장문 (60자 이상)',pct(c.long));method='텍스트 메시지의 공백 제외 글자 수로 나눈 비율입니다.';break;
      case 'longest':{const sec=Math.round(c.v/5);heading='우리 방의 가장 긴 말풍선';item('발신자',c.name);item('시각',c.label);item('낭독 시간','약 '+(sec>=60?Math.floor(sec/60)+'분 ':'')+(sec%60)+'초');item('길이',fmt(c.v)+'자');method='공백 제외 150자 이상인 텍스트 메시지 중 가장 긴 기록입니다. 낭독은 1초에 5자로 계산합니다.';break;}
      case 'echo':heading='우리 방의 메아리';item('시작 시각',c.label);item('연속 반복',c.count+'개');item('참여자',c.members+'명');method='동일 본문이 연속된 구간 중 두 명 이상이 참여한 최장 기록입니다. 이모티콘·스티커·이모지만 있는 본문과 초대 안내는 제외합니다.';break;
      case 'silence':heading='우리 방의 가장 길었던 침묵';item('침묵 기간',dur(c.minutes));if(c.startLabel)item('시작',c.startLabel);item('끝',c.endLabel||c.label);item('대화 재개',c.name);item('어벤져스: 엔드게임','약 '+one(c.minutes/181)+'회');method='시간순으로 인접한 두 메시지 사이의 최장 간격입니다. 영화 1회는 181분으로 계산했습니다.';break;
      case 'settlement':heading='우리 방의 정산';item('정산 추정액',fmt(c.amount)+'원');item('집계한 정산 안내',fmt(c.count)+'건');item('뿌링클 순살',fmt(c.units)+'개');method='정산 단어와 금액이 함께 적힌 메시지를 합산합니다. 인당 금액은 방 인원수를 곱하고, 같은 사람이 하루 안에 반복한 같은 금액은 한 번 셉니다. 치킨은 1마리 '+fmt(c.unitPrice)+'원 기준이며 실제 송금액·매장 가격과 다를 수 있습니다.';break;
      case 'english':heading='우리 방의 영어왕';item('참여자',c.name);item('영문자',fmt(c.letters)+'개');item('전체 영문자 비중',pct(c.share));method='URL을 제외한 A–Z 영문자의 개수를 합산합니다. 영어 단어 수는 아닙니다.';break;
      case 'tagged':heading='우리 방의 연예인';item('참여자',c.name);item('태그 횟수',fmt(c.count)+'회');method='@이후 이름이 참여자명과 정확히 일치하는 멘션만 집계합니다.';break;
      default:heading='통계';method='집계 가능한 기록입니다.';
    }
    return {heading,rows,method};
  }
  // 인포그래픽은 statviz.js (디자인): 한 줄 설명(lead) 바로 위에 넣음
  const withViz=(c,html)=>{const v=IB.statViz&&!(c.kind==='opening'&&c.messages&&c.messages.length)?IB.statViz(c,{people:N}):'';if(!v)return html;const k=html.lastIndexOf('<p class="lead"');return k<0?html+v:html.slice(0,k)+v+html.slice(k);};
  data.forEach((c,i)=>card(i,withViz(c,render(c)),c.kind));
  // Statistical cards contain aggregate data only. 카드 사이마다 광고 한 칸
  var track = document.getElementById('track'), n = cards.length;
  /* 광고 위치: 모바일은 카드 1–3장마다 들쭉날쭉(방마다 같은 자리), PC는 가로 띠(최대 여섯 장마다) */
  var seedS = 0; for (var q = 0; q < String(room.name).length; q++) seedS = (seedS * 31 + String(room.name).charCodeAt(q)) >>> 0;
  var rnd = function () { seedS = (seedS * 1664525 + 1013904223) >>> 0; return seedS / 4294967296; };
  var mob = {}, gap = 1 + Math.floor(rnd() * 2); for (var at = gap; at < n; at += 1 + Math.floor(rnd() * 3)) mob[at - 1] = 1;
  /* 한 번 볼 때 광고는 적어도 5개 (Hans 결정): 모자라면 고르게 채움. PC 띠는 다섯 개 이상 나오게 간격을 줄임 */
  var AD_MIN = 5, slots = n - 1;
  var target = Math.min(AD_MIN, slots);
  for (var f = 1; Object.keys(mob).length < target && f <= target; f++) mob[Math.min(slots - 1, Math.round(f * slots / (target + 1)))] = 1;
  for (var z = 0; Object.keys(mob).length < target && z < slots; z++) mob[z] = 1;
  var pcEvery = slots <= AD_MIN ? 1 : Math.max(1, Math.min(6, Math.floor(slots / AD_MIN)));
  track.innerHTML = cards.map(function (h, i) { var m = mob[i], pc = !((i + 1) % pcEvery); return i < n - 1 && (m || pc) ? h + '<aside class="ad' + (m ? ' ad-m' : '') + (pc ? ' ad-pc' : '') + '" data-placement="stat-card-' + (i + 1) + '" aria-label="통계 카드 ' + (i + 1) + ' 광고" hidden></aside>' : h; }).join('');
  /* 조적식 배치(PC): 카드 · 광고의 실제 높이 + 세로 간격(34px)을 4px 줄로 나눠 그만큼 차지. 글꼴 · 화면 폭 · 애니메이션으로 높이가 바뀌면 다시 셈 */
  (function () {
    var ROW = 4, GAP = 34, mq = window.matchMedia ? matchMedia('(min-width:900px)') : { matches: false };
    var items = function () { return [].slice.call(track.children).filter(function (el) { return el.matches('.card,.ad'); }); };
    var fit = function (el) { if (!mq.matches) { el.style.gridRowEnd = ''; return; } var h = el.offsetHeight; if (!h) return; var n = 'span ' + Math.max(1, Math.ceil((h + GAP) / ROW)); if (el.style.gridRowEnd !== n) el.style.gridRowEnd = n; };
    if (typeof ResizeObserver === 'undefined') return;
    var ro = new ResizeObserver(function (es) { es.forEach(function (e) { fit(e.target); }); });
    items().forEach(function (el) { ro.observe(el); });
    var all = function () { items().forEach(fit); };
    if (mq.addEventListener) mq.addEventListener('change', all);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
  })();
  track.removeAttribute('aria-busy');
  var cardEls = [].slice.call(track.querySelectorAll('.card'));
  document.getElementById('count').textContent = n + '개 통계';
  /* 상세보기 그래프: 카드보다 자세한 통계 그림(카드에 이미 있는 숫자만) */
  function detailViz(c){
    const sec=(h,body,note)=>body?'<section class="dw-sec"><h4>'+esc(h)+'</h4>'+body+(note?'<p class="dw-note">'+esc(note)+'</p>':'')+'</section>':'';
    const one=n=>(Math.round(n*10)/10).toLocaleString('ko-KR',{maximumFractionDigits:1}),W7=['일','월','화','수','목','금','토'];
    switch(c.kind){
      case 'styleMatch':{
        const ppl=c.map?c.map.people:[],pr=c.pairs[0],hot=new Set([pr.a,pr.b]),names=ppl.length?ppl.map(q=>q.name):[...new Set(c.pairs.flatMap(x=>[x.a,x.b]))];
        const find=(a,b)=>c.pairs.find(x=>(x.a===a&&x.b===b)||(x.a===b&&x.b===a));
        const sm=c.pairs.slice(0,6).map(x=>'<div class="dw-sm"><div class="dw-smh"><b>'+esc(x.a+' · '+x.b)+'</b><em>'+x.first+'% → '+x.last+'%</em></div>'+V.line([{name:'',v:x.series,on:true}],{min:0,max:100,h:46,area:true})+'</div>').join('');
        return (ppl.some(q=>q.pts3&&q.pts3.some(Boolean))?sec('3D 말투 공간',V.space3d(ppl.map(q=>({name:q.name,on:hot.has(q.name),pts3:q.pts3})),{a:'○ 처음 → ● 지금',b:'가까울수록 말투가 닮음'}),'점 하나 = 한 사람의 한 시기. 세 축은 말투 차이를 가장 넓게 펼치는 방향이라 축마다 따로 뜻은 없어요'):'')
          +sec('지금 닮은 정도 · 모든 짝',V.matrix(names,(i,j)=>{const f=find(names[i],names[j]);return f?f.last:null;},{a:'마지막 세 기간 평균',b:'진할수록 닮음'}))
          +sec('짝별 변화',sm?'<div class="dw-sms">'+sm+'</div>':'');}
      case 'hours':{if(!c.week)return '';const pk=c.peak||{};const byH=Array.from({length:24},(_,h)=>c.week.reduce((a,r)=>a+r[h],0)),byW=c.week.map(r=>r.reduce((a,b)=>a+b,0)),mw=Math.max(...byW)||1;
        return sec('요일 × 시간',V.heat(c.week,{peak:[pk.weekday,pk.hour]}))+sec('시간대별',V.cols(byH.map((v,h)=>({label:h%3?'':h+'시',v,on:h===pk.hour,title:h+'시 · '+fmt(v)+'개'})),{dense:true,h:70}))
          +sec('요일별',V.bars(W7.map((w,k)=>({name:w+'요일',label:fmt(byW[k])+'개',share:byW[k]/mw*100,on:byW[k]===mw}))));}
      case 'memes':{const t=c.chart?c.chart.ticks.map(x=>({i:x.i,label:x.label})).filter((x,k)=>k%2===0):[];return sec('유행어마다 주별 사용',c.memes.filter(m=>m.weekly).map(m=>'<div class="dw-sm"><div class="dw-smh"><b>'+esc('\u201c'+m.word+'\u201d')+'</b><em>'+m.users+'명 · '+fmt(m.count)+'번</em></div>'+V.line([{name:m.word,v:m.weekly,on:true}],{min:0,h:52,area:true,x:t})+'</div>').join(''));}
      case 'mood':{const ln=c.line,mx=Math.max(...ln.filter(v=>v!=null).map(Math.abs),.5);return sec('달마다 기분 점수',V.line([{name:'기분',v:ln,on:true}],{min:-mx,max:mx,zero:0,area:true,h:150,side:['😊','😢'],marks:[{i:c.worst-1,cls:'lo'}],focus:{i:c.best-1,top:'최고',value:c.best+'월',bottom:'😊'},x:ln.map((_,i)=>({i,label:(i+1)+''}))}),'0 = 이 방의 평소 기분');}
      case 'peakPeriod':return (c.around?sec('그날 앞뒤 4주',V.cols(c.around.map(r=>({label:r.label,v:r.chars,on:r.on,title:(r.date||r.label)+' · '+fmt(r.chars)+'자'})),{dense:true,h:80})):'')+(c.monthlyChars?sec('달마다 글자 수',V.cols(c.monthlyChars.map((v,i)=>({label:String(i+1),v,on:c.label===(i+1)+'월'||(c.label&&c.label.indexOf(' '+(i+1)+'.')>0),title:(i+1)+'월 · '+fmt(v)+'자'})),{h:80})):'');
      case 'meetups':return sec('달마다 만남',V.cols(c.byMonth.map((v,i)=>({label:i+1,v,title:(i+1)+'월 '+v+'번'})),{units:true,h:Math.max(36,Math.max(1,...c.byMonth)*15)}));
      case 'talker':{const mm=Math.max(...c.top.map(x=>x.messages))||1;return sec('글자 수',V.bars(c.top.map(x=>({name:x.name,label:fmt(x.chars)+'자 · '+one(x.share)+'%',share:x.share/c.top[0].share*100}))))+sec('메시지 수',V.bars(c.top.map(x=>({name:x.name,label:fmt(x.messages)+'개',share:x.messages/mm*100,on:x.messages===mm}))));}
      case 'replySpeed':{const mn=Math.min(...c.people.map(x=>x.median))||1;return sec('답장까지 걸린 시간(중앙값) · 짧을수록 길게',V.bars(c.people.map(x=>({name:x.name,label:mins(x.median)+' · '+fmt(x.n)+'번',share:mn/Math.max(mn,x.median)*100}))));}
      case 'personRank':return sec('보통 단톡방 사용자와 비교',V.bars(c.people.map(x=>({name:x.name,label:'상위 '+x.topPercent+'% · 하루 '+one(x.perDay)+'개',share:100-x.topPercent}))),'막대가 길수록 상위');
      case 'initiative':{const mx=Math.max(1,...c.people.map(x=>Math.max(x.opens,x.closes)));return sec('여는 · 끝내는 대화',V.duo(['여는','끝내는','답장 받음'],c.people.map(x=>({name:x.name,a:fmt(x.opens),sa:x.opens/mx*100,b:fmt(x.closes),sb:x.closes/mx*100,c:x.answered+'%'}))));}
      default:{const v=IB.statViz?IB.statViz(c,{people:N}):'';return v?sec('그림으로 보기',v):'';}
    }
  }
  /* 계산 방법: 문장 · '…해 / …한 뒤' 마디로 나눠 위에서 아래로 쌓은 단계 그림 (작동 방식 페이지처럼) */
  function methodSteps(t){
    var out=[];String(t).replace(/\s+/g,' ').trim().split(/(?<=[다요]\.|\.)\s+(?=[가-힣A-Za-z0-9@(])/).forEach(function(x){
      var ps=x.split(/(?<=(?:해|하여|하고|한 뒤|고른 뒤|모아|나누어|비교해|정렬한|뺀)) (?=\S)/),buf='';
      ps.forEach(function(q,k){buf+=(buf?' ':'')+q;if(Array.from(buf).length>=10||k===ps.length-1){out.push(buf);buf='';}});
      if(buf)out.push(buf);
    });
    if(out.length>5)out=out.slice(0,4).concat([out.slice(4).join(' ')]);
    return '<section class="dw-sec mth"><h4>계산 방법</h4><ol class="mth-l">'+out.map(function(x,k){return '<li class="mth-'+(k%3+1)+'"><span class="mth-n">'+String(k+1).padStart(2,'0')+'</span><p>'+esc(x)+'</p></li>';}).join('')+'</ol></section>';
  }
  function back(item){var d=statDetail(item);return '<div class="bk">상세보기</div><h3>'+esc(d.heading)+'</h3>'+detailViz(item)+'<section class="dw-sec"><h4>숫자로 보기</h4><div class="rows">'+d.rows.map(function(r){return '<div class="row"><span>'+esc(r[0])+'</span><i></i><b>'+esc(r[1])+'</b></div>';}).join('')+'</div></section>'+(d.method?methodSteps(d.method):'');}
  /* 상세보기 패널: 하나를 만들어 두고 카드마다 내용 · 강조 색만 바꿔 씀. Esc · 바탕 누르기 · ✕로 닫고, 연 버튼으로 초점을 돌려줌 */
  var dw=document.createElement('div');dw.className='dw';dw.hidden=true;dw.innerHTML='<div class="dw-bg" data-close></div><aside class="dw-p" role="dialog" aria-modal="true" aria-label="상세보기"><button class="dw-x" type="button" data-close aria-label="닫기">✕</button><div class="dw-c dv"></div></aside>';document.body.appendChild(dw);
  var dwFrom=null,dwT=0;
  function openDetail(card,btn){clearTimeout(dwT);dwFrom=btn;var it=data[+card.dataset.i];var dc=dw.querySelector('.dw-c');dc.classList.remove('in');dc.innerHTML=back(it);dc.scrollTop=0;dw.querySelector('.dw-p').style.setProperty('--vz',card.style.getPropertyValue('--vz')||'#4A86FF');dw.hidden=false;document.documentElement.style.overflow='hidden';if(btn)btn.setAttribute('aria-expanded','true');requestAnimationFrame(function(){requestAnimationFrame(function(){dw.classList.add('open');dc.scrollTop=0;dc.classList.add('in');if(IB.viz&&IB.viz.mount)IB.viz.mount(dc);});});dw.querySelector('.dw-x').focus({preventScroll:true});}
  function closeDetail(){if(dw.hidden)return;dw.classList.remove('open');document.documentElement.style.overflow='';if(dwFrom){dwFrom.setAttribute('aria-expanded','false');dwFrom.focus({preventScroll:true});}dwT=setTimeout(function(){dw.hidden=true;},matchMedia('(prefers-reduced-motion: reduce)').matches?0:380);}
  dw.addEventListener('click',function(e){if(e.target.closest('[data-close]'))closeDetail();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!dw.hidden)closeDetail();});
  track.addEventListener('click',function(e){var fb=e.target.closest('[data-flip]');if(fb){openDetail(fb.closest('.card'),fb);return;}var sv=e.target.closest('.save');
    /* 카드 아무 곳이나 누르면 상세보기(버튼 · 링크 · 입력, 글자를 끌어 고른 경우는 빼고) */
    if(!sv){var cd=e.target.closest('.card[data-kind]');if(cd&&!e.target.closest('button,a,input,select,textarea,label,summary')&&!(getSelection&&String(getSelection()).length)){var b2=cd.querySelector('[data-flip]');if(b2)openDetail(cd,b2);}return;}var card=e.target.closest('.card');
    // 사진 저장: 카드 앞면을 PNG로 (capture.js). 기울기·뒷면은 빼고 저장
    sv.disabled=true;var t0=sv.textContent;sv.textContent='저장 중…';
    IB.snap(card,{width:340,pad:30,bg:'#141414',filename:'ibangmwoya-stat-'+(+card.dataset.i+1),title:'이방뭐야 통계'}).then(function(r){if(r==='saved')IB.toast('사진을 저장했어요');}).catch(function(){IB.toast('이 브라우저에서는 사진 저장이 안 돼요. 화면을 캡처해 주세요.');}).then(function(){sv.disabled=false;sv.textContent=t0;});
  });
  adSlots=[].slice.call(track.querySelectorAll('.ad'));
  adPlacements=monetization.placements(adSlots,bottomAd);
  /* 광고가 안 붙는 곳(테스트 주소 등)에서는 자리만 보여 줌 */
  adSlots.forEach((el,i)=>{if(!adPlacements.cards[i]){el.classList.add('ad-ph');el.innerHTML='<span>광고</span>';adPlacements.cards[i]=true;}});
  if(!adPlacements.bottom){bottomAd.classList.add('ad-ph');bottomAd.innerHTML='<span>광고</span>';adPlacements.bottom=true;}
  /* 등장 애니메이션: 화면에 들어온 카드에 .in, 큰 숫자는 0부터 올라감 */
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(el){
    var node=null,walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    while(walk.nextNode()){if(/\d/.test(walk.currentNode.nodeValue)){node=walk.currentNode;break;}}
    if(!node)return;
    var full=node.nodeValue,m=/(\d[\d,]*)(\.\d+)?/.exec(full);if(!m)return;
    var target=parseFloat((m[1]+(m[2]||'')).replace(/,/g,'')),dec=m[2]?m[2].length-1:0,comma=m[1].indexOf(',')>=0||target>=1000,t0=null,D=1100;
    if(!(target>0))return;
    var show=function(v){var s=dec?v.toFixed(dec):String(Math.round(v));if(comma){var p=s.split('.');p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');s=p.join('.');}node.nodeValue=full.slice(0,m.index)+s+full.slice(m.index+m[0].length);};
    var step=function(t){if(t0==null)t0=t;var k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);show(target*e);if(k<1)requestAnimationFrame(step);else node.nodeValue=full;};
    /* 0부터 올라가는 동안 줄 수 · 높이가 바뀌어 카드가 흔들리지 않게, 최종 크기를 먼저 고정 */
    el.style.minHeight=el.offsetHeight+'px';
    show(0);requestAnimationFrame(step);
  }
  function reveal(card){
    if(card.classList.contains('in'))return;
    card.classList.add('in');
    if(!still)card.querySelectorAll('.cf .big').forEach(countUp);
    if(card===cardEls[n-1]&&window.ibTrack)ibTrack('stats_finished');
  }
  if(still||!window.IntersectionObserver)cardEls.forEach(reveal);
  else{var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){io.unobserve(e.target);reveal(e.target);}});},{threshold:0,rootMargin:'0px 0px 12% 0px'});cardEls.forEach(function(c){io.observe(c);});} /* 화면에 닿기 조금 전에 등장: 목록이 끝난 것처럼 보이지 않게 */

  rendered=true;ready();

})();

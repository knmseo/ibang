(async function () {
  var esc = IB.esc, key = IB.room();
  /* 공유 링크로 들어옴 (Hans 12-22): 분석 없이 링크에 든 통계 카드를 그대로 보여 주고, '다음'은 팩(시상식 · 칭호) 화면으로 */
  var sharedHash = IB.isShortHash && IB.isShortHash(location.hash) ? await IB.resolveShortLink(location.hash).catch(function () { return ''; }) : location.hash;
  var shared = IB.isStatsHash && IB.isStatsHash(sharedHash) ? await IB.readStatsLink(sharedHash) : null;
  /* 깨진 공유 링크 (점검 R-01): 주소 # 뒤에 뭔가 있는데 통계로 풀리지 않으면(잘림 · 한 글자 바뀜 · 없는 코드) 샘플 방을 대신 보여 주지 않고 안내만.
     페이지 안 이동(#main 같은 실제 id)은 공유 링크가 아님 */
  var hashId = location.hash.slice(1), hashIsAnchor = false;
  try { hashIsAnchor = !!hashId && !!document.getElementById(decodeURIComponent(hashId)); } catch (e) {}
  if (hashId && !hashIsAnchor && !(shared && shared.cards.length)) {
    var errShell = document.querySelector('.shell'), errBox = document.createElement('section');
    errBox.className = 'lk-err'; errBox.setAttribute('role', 'alert');
    errBox.innerHTML = '<h1>' + IB.t('링크가 잘렸거나 잘못됐어요') + '</h1><p>' + IB.t('보낸 사람에게 링크를 다시 받아 주세요.') + '</p><a class="lk-go" href="./">' + IB.t('이방뭐야 구경하기') + ' →</a>';
    document.getElementById('stage').textContent = '';
    errShell.classList.remove('feed-off'); errShell.classList.add('link-err'); errShell.appendChild(errBox);
    document.title = IB.t('링크를 열 수 없어요') + ' · ' + IB.t('이방뭐야');
    return;
  }
  let session=key==='upload'?IB.sessionId():null;
  // Each placement has one opportunity. Publisher settings control live requests.
  var bottomAd=document.getElementById('bottomAd'),shell=document.querySelector('.shell');
  var adSlots=[],adPlacements={cards:[],bottom:false};
  var adAhead=null;
  /* 광고 칸 (점검 S-01): 광고가 없으면 자리도 없음.
     · 광고를 붙이지 않는 화면(샘플 방 · 공유받은 통계)은 칸을 아예 만들지 않은 것처럼 숨김
     · 광고를 요청한 칸은 답을 기다리는 동안만 자리를 잡고, 못 채웠으면(unfilled · 빈 틀 · 5초 무응답 · 광고 스크립트 차단) 접음. 늦게 채워지면 다시 폄
     · 자리 확인용: 운영 주소가 아닌 곳과 ?ads=preview 에서는 예전처럼 점선 '광고' 상자를 모두 보임 (Hans 12-17 요청) */
  var adPreview=!IB.isProductionSite()||/[?&]ads=preview(&|$)/.test(location.search);
  shell.classList.toggle('ads-preview',adPreview);
  function syncAds(){
    const visible=rendered&&finished;
    adSlots.forEach((el,i)=>{el.hidden=!(visible&&adPlacements.cards[i]);});
    bottomAd.hidden=!(visible&&adPlacements.bottom);
    if(adAhead)adAhead();
  }
  addEventListener('pageshow',function(){document.documentElement.classList.remove('leaving');});
  async function openCertificates(){
    if(shared){var ph=await shared.packHash;if(ph){location.href='certificate.html#'+ph;return;}throw Error('이 링크에는 시상식이 없어요');}
    document.documentElement.classList.add('leaving');location.href='certs.html?room='+key; /* 넘어가는 동안 불러오기 표시 */
  }
  /* 스냅숏(Engine.snapshot)은 원문이 든 칸(대화 · 단어 · 반복 문장)을 빼고 저장함. 이 기기 안 기록(local)에만 따로 두고,
     돌아와서 다시 열 때 붙임 (올해의 드립 · 메아리 · 단골 단어가 사라지던 문제, Hans 12-22) */
  function privateText(cs){var o={};(cs||[]).forEach(function(c){var t={},any=false;['excerpt','word','words','lines','messages'].forEach(function(k){if(c&&c[k]!=null){t[k]=c[k];any=true;}});if(any)o[c.kind]=t;});return o;}
  var steps=['대화 정리','숫자 세기','방 이름 짓기','칭호 · 시상식 고르기','통계 준비'];
  /* 분석 중: 왼쪽 대화 말풍선이 위로 흘러 신경망(층 4 · 6 · 6 · 4)을 지나 오른쪽 두 판정(말이 되나 · 웃긴가)으로. 실제 계산이 아니라 그림 */
  function showNN(){
    if(skipLoad){shell.classList.add('feed-off');return;}
    if(document.getElementById('nnStop'))return; /* 파일 정리부터 이미 떠 있으면 그대로 */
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
    /* ② 계산: 겹친 동심원이 서로 다른 속도 · 방향으로 돎, 바깥일수록 옅은 파랑 (Hans 12-23). 실제 계산이 아니라 그림 */
    var calc='<svg class="nn-rings" viewBox="0 0 300 300" aria-hidden="true">',RG=[[34,.95,10,(function(){var C=2*Math.PI*34,g=16,w=[.5+Math.random(),.5+Math.random(),.5+Math.random()],t=w[0]+w[1]+w[2];return w.map(function(x){return (x/t*(C-3*g)).toFixed(1)+' '+g;}).join(' ');})(),1.6], /* 가운데 원: 길이가 제각각인 세 토막 (Hans 12-23) */[58,.75,9,'64 22',2.4],[82,.58,8,'110 40',3.4],[106,.42,7,'40 26',4.6],[130,.26,6,'220 90',6.2]];
    RG.forEach(function(g,i){calc+='<circle class="nn-ring'+(i%2?' rev':'')+'" cx="150" cy="150" r="'+g[0]+'" stroke-opacity="'+g[1]+'" stroke-width="'+g[2]+'" stroke-dasharray="'+g[3]+'" style="--t:'+g[4]+'s"/>';});
    calc+='</svg>';
    shell.classList.add('feed-off');
    document.getElementById('nnBox').innerHTML='<div class="card nn" role="status" aria-live="polite"><div class="nn-steps"><span class="on" id="nnS1"><i>1</i>통계 분석</span><span id="nnSc"><i>2</i>계산</span><span id="nnS2"><i>3</i>신경망</span></div>'+
      '<div class="nn-stage"><div class="nn-g"><div class="nn-grid" style="--c:'+C+'">'+cells+'</div></div><div class="nn-c">'+calc+'</div><div class="nn-n">'+svg+'</div></div>'+
      '<div class="nn-cap"><b id="nnTitle">대화의 통계를 세는 중</b><span id="nnStep">대화를 기기 안에서 정리하고 있어요</span></div>'+
      '<button class="nn-stop" id="nnStop" type="button">그만두기</button></div>';
    /* 그만두기: 정리 · 분석을 멈추고, 이 탭에 넣어 둔 대화를 지운 뒤 첫 화면으로 */
    document.getElementById('nnStop').onclick=async function(){this.disabled=true;stopped=true;try{if(worker)worker.terminate();}catch(e){}try{await IB.clearSession();}catch(e){}location.assign('./');};
  }
  /* 두 번째 단계(신경망)로: 장면 판정 단계(3/5)부터, 단 첫 단계도 적어도 1초는 보여 줌 */
  /* 단계: ① 통계(적어도 1초) → ② 계산(적어도 1초) → ③ 신경망(적어도 2초). 전체 적어도 4초 (Hans 12-23).
     실제 분석이 앞서 가도 화면은 이 박자대로, 실제 분석이 늦으면 ②는 분석 2단계부터 · ③은 3단계부터 */
  var nnPh2=false,nnPh2At=0,nnPhc=false,nnPhcAt=0,nnT0=performance.now(),nnStage=0;
  function nnPhase(stageNo){
    if(stageNo)nnStage=Math.max(nnStage,stageNo);
    var now=performance.now(),card=document.querySelector('#nnBox .card.nn');
    if(!nnPhc){
      if(nnStage<2)return;
      var w=1000-(now-nnT0);if(w>0){setTimeout(nnPhase,w);return;}
      nnPhc=true;nnPhcAt=now;
      if(card){card.classList.add('phc');var a1=document.getElementById('nnS1'),ac=document.getElementById('nnSc'),at=document.getElementById('nnTitle'),an=document.getElementById('nnStep');
        if(a1){a1.className='done';a1.firstChild.textContent='✓';}if(ac)ac.className='on';if(at)at.textContent='기록을 계산하는 중';if(an)an.textContent='센 숫자로 비율 · 순위 · 기록을 맞춰 보고 있어요';}
    }
    if(nnPh2||nnStage<3)return;
    var w2=1000-(now-nnPhcAt);if(w2>0){setTimeout(nnPhase,w2);return;}
    nnPh2=true;nnPh2At=now;if(!card)return;card.classList.remove('phc');card.classList.add('ph2');
    var sc=document.getElementById('nnSc'),s2=document.getElementById('nnS2'),t=document.getElementById('nnTitle');
    if(sc){sc.className='done';sc.firstChild.textContent='✓';}if(s2)s2.className='on';if(t)t.textContent='신경망이 대화를 읽는 중';var ns=document.getElementById('nnStep');if(ns)ns.textContent='말이 되는지 · 웃긴지 하나씩 보고 있어요';
  }
  var bar=document.getElementById('prog'),stage=document.getElementById('stage'),btn=document.getElementById('go');
  var worker, liveCards=null, rendered=false, finished=false, navigating=false;
  var fail=function(msg){if(worker)worker.terminate();shell.classList.remove('feed-off');document.getElementById('nnBox').replaceChildren();stage.textContent=msg||'분석 오류 · 다시 시도해 주세요';btn.disabled=false;btn.textContent=msg&&msg.includes('다시 올려')?'대화 다시 올리기':'다시 시도';btn.onclick=()=>msg&&msg.includes('다시 올려')?location.assign('index.html'):location.reload();};
  /* 분석이 끝나면: 방 이름 화면(있으면) → 통계 피드 */
  var shown=false;
  /* 보던 자리 되살리기 (점검 S-06): 이 탭에서 이미 끝까지 본 방이면 새로 고치거나 약관을 보고 와도 분석 화면 · 방 이름 화면을 건너뛰고 보던 카드로 */
  var seenKey=function(){return 'ibang-seen:'+key+':'+(session||'')+':'+(shared?location.hash.slice(0,48):'');};
  var seen=null;try{seen=JSON.parse(sessionStorage.getItem(seenKey())||'null');}catch(e){}
  /* 흐름 (Hans 12-23): 방 이름 → 칭호 · 시상식(certs.html) → 세부 수치(여기, ?feed=1). 공유받은 화면은 예전처럼 방 이름 → 통계 → 팩 */
  var feedMode=/[?&]feed=1(&|$)/.test(location.search),pgWant=/[?&]pg=2(&|$)/.test(location.search)?2:1;if(feedMode&&!seen)seen={x:0,y:0};
  /* 다시 연 방 (Hans 12-24): 이미 분석한 방은 분석 화면만 건너뛰고 흐름은 그대로 (방 이름 → 칭호 → 시상식 → 세부 수치).
     스크롤 · 쪽 되살리기는 흐름 안에서 돌아온 세부 수치(?feed=1)에서만 */
  if(!feedMode)seen=null;
  var doneKey='ibang-done:'+key+':'+(session||'')+':'+(shared?location.hash.slice(0,48):''),skipLoad=!!seen;
  try{if(localStorage.getItem(doneKey))skipLoad=true;}catch(e){}
  function markDone(){try{localStorage.setItem(doneKey,'1');}catch(e){}}
  /* 방 이름 화면에서 칭호로 넘어갈 때: 돌아오면(feed=1) 분석 화면 · 방 이름 화면을 건너뜀 */
  function saveSeenLater(){try{sessionStorage.setItem(seenKey(),JSON.stringify({x:0,y:0}));}catch(e){}}
  function saveSeen(){try{var t=document.getElementById('track');sessionStorage.setItem(seenKey(),JSON.stringify({x:t&&t.classList.contains('story')?t.scrollLeft:0,y:scrollY,pg:t&&+t.dataset.pg||1}));}catch(e){}}
  /* 단계 막대 (Hans 12-24): 내 방에서만. 방 이름(0) · 통계(3) */
  var flowNav=null;
  /* 통계에서는 3(우리 방 전체) · 4(세부 수치)를 이 페이지 안에서: PC는 쪽 바꾸기, 모바일은 그 장으로 넘김 (Hans 12-24) */
  var pgSet=null,toChapter=null,feedOn=false,feedPop=null,shareStatsFn=null,adRoomShow=null;
  function flowAt(k){if(shared||!IB.flowBar)return;if(!flowNav){flowNav=IB.flowBar(k,key,{noRoom:!roomCard,go:function(s){if(s===0&&!feedOn)return true;if(feedOn&&s>=3){if(matchMedia('(max-width:899px)').matches){if(toChapter)toChapter(s-3);}else if(pgSet)pgSet(s-2,true);return true;}return false;}});var b=document.querySelector('.shell>.bar');b.parentNode.insertBefore(flowNav,b.nextSibling);}else flowNav.set(k);}
  function showFeed(){
    feedOn=true;setTimeout(function(){if(feedPop)feedPop();},900);var mob=matchMedia('(max-width:899px)').matches,tr0=document.getElementById('track');flowAt(!mob&&tr0&&tr0.dataset.pg==='2'?4:3);
    if(mob){if(pgWant===2&&toChapter)setTimeout(function(){toChapter(1);},250);setTimeout(function(){if(tr0)tr0.dispatchEvent(new Event('scroll'));},60);}
    document.getElementById('roomScreen').hidden=true;shell.classList.remove('feed-off');
    syncAds();
    var t=document.getElementById('track'),at=seen;
    if(at){requestAnimationFrame(function(){requestAnimationFrame(function(){if(t&&t.classList.contains('story')&&at.x)t.scrollLeft=at.x;scrollTo(0,at.y||0);});});}else scrollTo(0,0);
    saveSeen();var st0=0;
    addEventListener('scroll',function(){clearTimeout(st0);st0=setTimeout(saveSeen,250);},{passive:true});
    if(t)t.addEventListener('scroll',function(){clearTimeout(st0);st0=setTimeout(saveSeen,250);},{passive:true});
    addEventListener('pagehide',saveSeen);
  }
  /* 진행 막대는 실제보다 앞서 감 (UX): 실제 단계 + 여유, 시간이 지나면 95%까지 저절로. 끝나면 100% */
  var shownP=0,actualP=0,progT0=performance.now(),progDone=false;
  bar.style.transition='none';
  (function tick(){
    if(progDone)return;
    var t=performance.now()-progT0,target=Math.min(.95,Math.max(actualP+.22,1-Math.exp(-t/700)));
    shownP+=(target-shownP)*.12;bar.style.transform='scaleX('+shownP.toFixed(3)+')';requestAnimationFrame(tick); /* 너비 대신 transform: 레이아웃 없이 */
  })();
  /* 분석 화면은 적어도 2초 보여 줌 */
  var NN_MIN=4000;
  /* 이미 본 방(칭호에서 돌아옴 · 새로 고침): 분석 화면은 한 번만. 다시 계산하는 동안은 빈 화면으로 기다림 */
  if(skipLoad){NN_MIN=0;nnPh2=true;nnPhc=true;document.documentElement.classList.add('quick');document.getElementById('nnBox').innerHTML='<div class="pg-ld" role="status" aria-label="불러오는 중"><i></i></div>';shell.classList.add('feed-off');} /* 다시 연 방: 빈 화면 대신 작은 불러오기 표시 (Hans 12-24) */
  /* 카드 글꼴을 분석 화면 동안 미리 받아 둠 (피드가 뜬 뒤 글꼴이 바뀌며 흔들리지 않게). 최대 3초 기다림 */
  var fontsDone=!document.fonts,sample='0123456789,.%+–개명자회번분시월일년층장배우리방의 시작말풍선원고웃음사진첩수다왕';
  if(document.fonts)Promise.race([Promise.all(["800 48px 'Noto Sans KR'","700 15px 'Noto Sans KR'","500 14px 'Noto Sans KR'"].map(f=>document.fonts.load(f,sample))),new Promise(r=>setTimeout(r,3000))]).catch(()=>{}).then(()=>{fontsDone=true;ready();});
  function ready(){
    if(!rendered||!finished)return;
    /* 분석 화면은 적어도 2초, 그중 신경망 단계도 적어도 1.5초 */
    var now=performance.now(),wait=Math.max(NN_MIN-(now-nnT0),nnPh2?nnPh2At+2000-now:300);
    if(!shown&&(wait>0||!nnPh2)){setTimeout(ready,Math.max(50,wait));return;}
    if(!shown&&!fontsDone)return;
    progDone=true;bar.style.transition='transform .35s ease-out';
    bar.style.transform='none';
    stage.textContent=shared?'친구가 보낸 방':'분석 완료 · '+N+'명';
    /* 공유받은 화면 (점검 R-04): 머리줄에 '친구가 보낸 방'과 '나도 해보기', 통계 머리에도 한 줄 */
    if(shared&&!document.getElementById('shTry')){
      var tr=document.createElement('a');tr.id='shTry';tr.className='sh-try';tr.href='index.html?go=upload';tr.textContent='나도 해보기';stage.after(tr);
      var fh=document.getElementById('feedHead');if(fh){var np=document.createElement('p');np.className='sh-note';np.innerHTML='친구가 보낸 방이에요 · <a href="index.html?go=upload">내 대화로도 만들기</a>';fh.appendChild(np);}
      document.title='친구가 보낸 방 · 이방뭐야';
    }
    btn.disabled=false;btn.textContent='칭호 다시 보기 →';
    if(!shown){
      shown=true;markDone();document.getElementById('nnBox').replaceChildren();if(adLoad)adLoad.hidden=true;
      if(roomCard&&!feedMode){
        var rs=document.getElementById('roomScreen');
        if(IB.learnRoom)IB.learnRoom(roomCard);var rsN=IB.lang==='ja'&&roomCard.name_ja||roomCard.name;document.getElementById('rsName').setAttribute('data-no-i18n','');
        var k0=0;document.getElementById('rsName').innerHTML=rsN.split(' ').map(w=>'<b class="rs-w">'+Array.from(w).map(ch=>'<span style="animation-delay:'+((k0++)*0.05).toFixed(2)+'s">'+esc(ch)+'</span>').join('')+'</b>').join(' ');
        document.getElementById('rsName').setAttribute('aria-label',rsN);
        document.getElementById('rsWho').textContent=(roomCard.members||[]).join(' · ');
        document.getElementById('rsTags').innerHTML=(roomCard.tags||[]).map(t=>'<span><small>'+esc(t.label)+'</small>'+esc(String(t.value).split(' · ')[0])+'</span>').join('');
        rs.hidden=false;flowAt(0);
        if(adRoomShow)adRoomShow(); /* 방 이름 아래 광고는 이 화면에서 바로 */
        var rg=document.getElementById('roomGo');if(!shared&&!feedMode){rg.textContent='우리 방 칭호 보기 →';rg.onclick=function(){saveSeenLater();openCertificates();};}
        /* 공유받은 방도 내 방과 같은 순서 (Hans 12-24): 방 이름 → 칭호(팩) → 세부 수치. 팩이 없는 예전 링크는 바로 통계 */
        else if(shared&&!feedMode){shared.packHash.then(function(ph){if(!ph){rg.onclick=showFeed;return;}rg.textContent='우리 방 칭호 보기 →';rg.onclick=function(){try{sessionStorage.setItem('ibang-shared-stats',location.pathname+'?feed=1'+location.hash);}catch(e){}openCertificates();};});rg.onclick=showFeed;}
        else rg.onclick=showFeed;
      }else if(!shared&&!feedMode){openCertificates();return;}else showFeed();
    }
    /* 모바일 내 방: 아래 가운데 '공유하기' (Hans 12-24). 칭호로 돌아가기는 위 단계 막대로. PC는 그대로 '칭호 다시 보기' */
    var mqM=matchMedia('(max-width:899px)'),label0=btn.textContent;
    var setLabel=function(){var on=!shared&&mqM.matches;btn.classList.toggle('go-share',on);btn.textContent=on?'공유하기':label0;};
    setLabel();if(mqM.addEventListener)mqM.addEventListener('change',setLabel);
    var shareStats=shareStatsFn=function(){
      /* 기기 안에만 있는 한 줄(인용 든 줄)은 빼고 통계만 링크로 */
      /* 받는 사람도 방 이름 화면부터 (Hans 12-24): 방 이름 카드를 넣고, 칭호 화면에서 만들어 둔 링크(칭호 팩 포함)가 있으면 그것을 씀 */
      var cs=(roomCard?[roomCard]:[]).concat(data.filter(function(c){return c.kind!=='roomRank';})).map(function(c){var o=Object.assign({},c);if(o.quip&&o.quip.local)delete o.quip;return o;});
      btn.disabled=true;
      var cached=null;try{cached=sessionStorage.getItem('ibang-sharelink:'+key);}catch(e){}
      (cached?Promise.resolve(cached):IB.statsLink(cs,roomCard?roomCard.name:'')).then(function(long){return IB.shortFor(long);}).then(function(url){return IB.shareLink(url,(roomCard?roomCard.name+' · ':'')+'이방뭐야 통계');})
        .then(function(r){if(r==='copied')IB.toast('링크를 복사했어요');}).catch(function(e){if(e&&e.name==='AbortError')return;IB.toast(IB.shareFailText(e));}).then(function(){btn.disabled=false;});
    };
    btn.onclick=async()=>{
      if(btn.classList.contains('go-share')){shareStats();return;}
      if(navigating)return;
      navigating=true;btn.disabled=true;
      try{
        if(key==='upload'&&!shared){const row=await IB.readSession();if(!row.snapshot||row.snapshot.version!==IB_CONFIG.snapshotVersion||!row.snapshot.result)throw Error('저장된 분석 버전이 맞지 않습니다. 대화 파일을 다시 올려 주세요.');}
        await openCertificates();
      }catch(e){navigating=false;fail(e.message);}
    };
  }
  var stopped=false;
  /* 올린 파일이 아직 정리 전이면(첫 화면에서 바로 넘어옴) 여기서 정리: 분석 화면을 띄운 채로 */
  function parseUpload(row){
    return new Promise((resolve,reject)=>{
      worker=new Worker('assets/js/parse/parse-worker.js?v=c1351c17');
      worker.onerror=()=>reject(Error('파일 분석 중 오류가 발생했습니다. 대화를 다시 올려 주세요.'));
      worker.onmessage=({data:d})=>{
        worker.terminate();
        if(d.threads){location.replace('index.html?pick=1');resolve(null);return;} /* 방이 여러 개: 첫 화면에서 고름 */
        if(d.error){if(window.ibTrack)ibTrack('upload_error',{app:'auto'});reject(Error(d.error+' 대화를 다시 올려 주세요.'));return;}
        resolve(d.chat);
      };
      worker.postMessage({files:row.files,paths:row.paths||[],chooseInstagram:true,format:'auto',order:'auto'});
    });
  }
  if(key==='upload'&&!shared){
    var upRow=null;try{upRow=await IB.readSession();}catch(e){}
    if(upRow&&upRow.files&&!upRow.raw&&!upRow.snapshot){
      try{
        showNN();
        var upChat=await parseUpload(upRow);if(!upChat||stopped)return;
        try{await IB.storeChat(upChat);}catch(e){throw Error('대화를 저장할 수 없습니다. 브라우저의 사이트 저장 공간 및 개인정보 보호 설정을 확인해 주세요. 대화를 다시 올려 주세요.');}
        session=IB.sessionId();
      }catch(e){if(!stopped)fail(e.message);return;}
    }
  }
  var pool=IB.issuancePool(key,ChatStorage.pool());
  var adConfig=window.IB_CONFIG;
  var monetization=IBStatsMonetization.create(adConfig,pool==='live'&&location.hostname===adConfig.productionHost);
  /* 광고 칸 지켜보기 (운영 화면): 채워진 게 보일 때까지 기다림(data-ad-pending), 못 채우면 접음(data-ad-empty). onFill: 채워졌을 때 (닫을 수 있는 광고 창) */
  var adFill={};
  function adEmpty(el,empty){delete el.dataset.adPending;if(!empty&&el.id&&adFill[el.id])adFill[el.id]();if((el.dataset.adEmpty==='true')===empty)return;if(empty)el.dataset.adEmpty='true';else delete el.dataset.adEmpty;var tr=document.getElementById('track');if(tr)tr.dispatchEvent(new Event('scroll'));}
  function adCheck(el){
    if(el.dataset.adFailed==='true'){adEmpty(el,true);return;}
    var ins=el.querySelector('ins');if(!ins)return;var st=ins.getAttribute('data-ad-status');
    if(st==='unfilled')adEmpty(el,true);
    else if(st==='filled'){if(el._adSeen)return;el._adSeen=true;setTimeout(function(){var f=ins.querySelector('iframe');adEmpty(el,!(f&&f.offsetHeight>0));},600);} /* 승인 전처럼 채웠다는데 틀이 빈 경우 */
    else if(!el._adWait)el._adWait=setTimeout(function(){if(!ins.getAttribute('data-ad-status'))adEmpty(el,true);},5000);
  }
  var adWatch=typeof MutationObserver!=='undefined'?new MutationObserver(function(ms){var seen=[];ms.forEach(function(m){var el=m.target.closest&&m.target.closest('.ad');if(el&&seen.indexOf(el)<0){seen.push(el);adCheck(el);}});}):null;
  function watchAds(list){if(adPreview||!adWatch)return;list.forEach(function(el){if(!el)return;el.dataset.adPending='true';adWatch.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['data-ad-status','data-ad-failed']});});}
  /* 분석 화면 아래 광고 (Hans 12-24) */
  var adLoad=document.getElementById('adLoad');
  if(adLoad&&!shared){var plL=monetization.placements([adLoad],null);if(adPreview){adLoad.hidden=false;adLoad.classList.add('ad-ph');adLoad.innerHTML='<span>광고</span>';}else if(plL.cards[0]){adLoad.hidden=false;watchAds([adLoad]);}}
  var data,doneMsg=null;
  try{
    if(shared){
      if(!shared.cards.length)throw Error('링크가 손상됐어요');
      data=shared.cards;finished=true;nnPh2=true;nnPhc=true;NN_MIN=0;
    }else data=await new Promise((resolve,reject)=>{
      IB.withIssuanceDB(pool,db=>new Promise((complete,abort)=>{
        showNN();
        worker=new Worker('assets/js/engine/analysis-worker.js?v=b1a39d40');
        worker.onerror=()=>{if(!finished)abort(Error('심사 Worker 오류'));};
        worker.onmessage=async ({data:d})=>{
          try{
            if(d.error)throw Error(d.error);
            if(d.stage){
              if(d.stage===1){monetization.recordStart(session);if(window.ibTrack)ibTrack('analysis_start',{device:matchMedia('(pointer: coarse)').matches?'mobile':'pc'});}
              actualP=d.stage/5;nnPhase(d.stage); /* 단계 번호(1/5 …)는 보이지 않음 (Hans 12-23) */
            }
            if((d.cards||d.done)&&d.version!==IB_CONFIG.snapshotVersion)throw Error('분석 프로그램 버전이 맞지 않습니다. 새로고침해 주세요.');
            if(d.cards)liveCards=d.cards;
            if(!d.done)return;nnPhase(5);doneMsg=d;
            if(d.quips&&liveCards)for(var qi in d.quips)if(liveCards[qi])liveCards[qi].quip=d.quips[qi]; /* 통계 카드 한 줄(stat-quips.js) */
            if(!d.cached){
              monetization.recordStart(session);if(window.ibTrack)ibTrack('analysis_done',{cards:(liveCards||[]).length,size:(function(){var t=(liveCards||[]).find(function(c){return c.kind==='total'||c.kind==='opening'}),n=t&&(Array.isArray(t.people)?t.people.length:Number(t.people));return !n?'':n<=2?'2':n<=5?'3-5':n<=10?'6-10':n<=30?'11-30':'31plus';})()});
              if(key==='upload'&&(!d.snapshot||d.snapshot.version!==IB_CONFIG.snapshotVersion||!d.snapshot.result))throw Error('분석 결과를 저장할 수 없습니다. 새로고침해 주세요.');
              if(!IB.saveDB(d.db,pool))throw Error('발급 기록을 저장할 수 없어요.');
              if(key==='upload'&&!(await ChatStorage.complete(session,d.snapshot,{quotes:d.quotes||{},citations:d.citations||{},opening:liveCards?.[0]?.messages||null,quips:d.localQuips||{},text:privateText(liveCards)})))throw Error('분석 세션이 만료되었어요.');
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
  data=data.filter(c=>c.kind!=='roomName'); /* 톡방 이름은 따로 첫 화면 (+ 인증서 팩 첫 장) */
  /* 사진이 가장 많았던 날 · 가장 긴 말풍선은 뺌, 우리 방의 순위(만든 분포)는 글자 수 카드에서 만들어 넣음 (Hans 12-23) */
  data=data.filter(c=>c.kind!=='photoDay'&&c.kind!=='longest');
  (function(){var ch=data.find(c=>c.kind==='chars');if(ch&&!data.some(c=>c.kind==='roomRank')){var at=data.findIndex(c=>c.kind==='personRank');data.push(IB.roomRankFrom(ch.total));}})();
  /* 이야기 순서: 장으로 묶음 (Hans 12-22). 장 안에서는 원래 순서. 목록에 없는 카드는 마지막 장 */
  /* 순서: 방 전체 이야기 → 순간 → 사람 → 구체적인 숫자 (Hans 12-23) */
  var CH=[
    {t:'우리 방 전체',d:'언제 시작했고, 누가 이끌고, 어떤 기분으로 만났고, 무슨 일이 있었나',k:['opening','initiative','mood','hours','meetups','roomRank','peakPeriod','continuous','burst','silence','drip','word','memes']},
    {t:'세부 수치',d:'누가 제일 많이 말했고, 어떻게 대화했고, 1년 동안 무엇이 쌓였나',k:['talker','personRank','english','tagged','replySpeed','styleMatch','total','chars','laugh','milestone','photos','settlement']}
  ]; /* 모바일도 PC와 같은 순서 (Hans 12-24): 방 전체 이야기 → 세부 수치. 종류별 장은 없앰 */
  var chapterOf=k=>{for(var i=0;i<CH.length;i++)if(CH[i].k.indexOf(k)>=0)return i;return CH.length-1;},posOf=k=>{var c=CH[chapterOf(k)];var j=c?c.k.indexOf(k):-1;return j<0?99:j;};
  if(data[0]&&data[0].kind==='opening'){var head=data[0];data=[head].concat(data.slice(1).map((c,i)=>[c,i]).sort((a,b)=>chapterOf(a[0].kind)-chapterOf(b[0].kind)||posOf(a[0].kind)-posOf(b[0].kind)||a[1]-b[1]).map(x=>x[0]));}
  else data=data.map((c,i)=>[c,i]).sort((a,b)=>chapterOf(a[0].kind)-chapterOf(b[0].kind)||posOf(a[0].kind)-posOf(b[0].kind)||a[1]-b[1]).map(x=>x[0]);
  var N=data[0].people,room={name:data[0].room};
  var SC=IB.statCards,{m2,fmt,pct,dur,mins,one2}=SC.fmt,V=IB.viz;
  document.getElementById('brand').innerHTML=IB.mark(34)+'이방뭐야';
  document.getElementById('roomName').textContent=room.name;
  // TODO(design): individual kind-specific visual treatments. Existing card shell/palette retained.
  /* 위젯 색: 색 패널과 어두운 패널을 섞음 (어두운 패널의 그래프는 노랑) */
  function statDetail(c){
    let heading='',rows=[],method='';
    const item=(a,b)=>rows.push([a,b]),one=n=>(Math.round(n*10)/10).toLocaleString('ko-KR',{maximumFractionDigits:1});
    switch(c.kind){
      case 'opening':heading='우리 방, 언제부터?';item('최초 확인일',c.day);item('집계 기준일',c.asOf);item('경과 일수','D+'+fmt(c.dplus));item('첫 메시지 발신자',c.firstName||'기록 없음');item('첫 메시지 유형',({text:'텍스트',photo:'사진',emoticon:'이모티콘'})[c.firstType]||'미디어');method='최초 확인 날짜부터 기준일까지의 달력 날짜 차이입니다. 방 개설일은 확인할 수 없으며 초대 안내는 첫 실제 메시지에서 제외합니다.';break;
      case 'peakPeriod':heading=c.period==='month'?'제일 시끄러웠던 달':'제일 시끄러웠던 날';item('최고 기록',c.label+(c.weekday?' ('+c.weekday+')':''));item('글자 수',fmt(c.chars)+'자');item('전체 글자 수',fmt(c.totalChars)+'자');item('점유율',pct(c.share));if(c.monthLabel)item('가장 활발한 달',c.monthLabel+' · '+fmt(c.monthChars)+'자');method='공백을 제외한 텍스트의 글자 수를 날짜별로 합산해 가장 많은 날을 고릅니다. 달별 합계는 함께 보여 줍니다.';break;
      case 'total':heading='1년 동안 보낸 메시지';item('메시지 수',fmt(c.total)+'개');item('참여자',fmt(c.people)+'명');item('쌓은 높이',(c.total*0.0091).toFixed(2)+'m');item('아파트 높이',fmt(Math.max(1,Math.round(c.total*0.0091/3)))+'층');method='말풍선 한 개를 한 줄(35px, 약 0.91cm)로 가정합니다. 아파트 층당 3m 기준입니다. 2026년 실제 발신 메시지(텍스트, 사진 등 미디어, 이모티콘)를 포함하고 시스템 메시지는 제외합니다.';break;
      case 'roomName':heading='우리 방의 이름';item('이름',c.name);c.traits.forEach(t=>item(t.name,t.value+' · ×'+t.times));method='사람마다 칭호를 짓는 기준을 방 전체로 모아, 기준의 몇 배(×)인지가 가장 큰 말투 하나와 주제 하나를 이어 붙였습니다.';break;
      case 'chars':{const m=c.total*0.01;heading='1년 동안 쓴 글자';item('글자 수',fmt(c.total)+'자');item('한 줄 길이',m2(m));item('400m 트랙',one(m/400)+'바퀴');method='공백을 제외한 글자를 한 줄로 이은 길이입니다(한 글자 10mm). 운동장 한 바퀴는 400m 기준입니다.';break;}
      case 'laugh':heading='1년 동안 친 ㅋ';item('ㅋ 개수',fmt(c.total));method='모든 메시지의 ㅋ 글자를 세어 한 줄로 이은 길이로 바꿉니다. 기준점은 버스(12m) · 수영장(50m) · 63빌딩(249m)입니다. 실제 길이를 잰 값은 아닙니다.';break;
      case 'photos':heading='올린 사진';item('확인된 사진',fmt(c.total)+'장');method='내보내기 파일에서 사진 수를 확인할 수 있는 기록만 집계합니다. 일반 파일·동영상·종류 미확인 미디어는 제외합니다.';break;
      case 'talker':heading='제일 말 많은 사람';c.top.forEach((x,i)=>item((i+1)+'위 · '+x.name,fmt(x.chars)+'자 · '+pct(x.share)+' · '+fmt(x.messages)+'개 메시지'));method='공백을 제외한 글자 수 순위입니다. 메시지 수는 참고값입니다.';break;
      case 'hours':heading=c.daily?'1년 동안 날마다':'우리가 떠드는 요일 · 시간';if(c.week)['일','월','화','수','목','금','토'].forEach((w,k)=>{const row=c.week[k],top=row.indexOf(Math.max(...row));item(w+'요일',fmt(row.reduce((a,b)=>a+b,0))+'개 · 최다 '+top+'시');});c.hours.forEach((v,i)=>item(String(i).padStart(2,'0')+'시',fmt(v)+'개'));method=c.daily?'날짜마다 메시지 수를 세어 한 해의 칸(하루 한 칸, 한 주에 일–토 일곱 칸)에 칠합니다. 진한 칸일수록 메시지가 많습니다.':'메시지 기록 시각을 요일과 시(hour)로 나누어 7 × 24칸에 합산합니다. 진한 칸일수록 메시지가 많습니다.';break;
      case 'replySpeed':heading='답장 빠른 순서';c.people.forEach(x=>item(x.name,mins(x.median)+' · 답장 '+fmt(x.n)+'번'));method='다른 사람의 메시지 뒤 6시간 안에 보낸 첫 메시지까지 걸린 시간의 평균입니다. 빠른 순입니다.';break;
      case 'personRank':heading='다른 단톡방 사람들과 비교하면';c.people.forEach(x=>item(x.name,'상위 '+x.topPercent+'% · 하루 '+one(x.perDay)+'개'));item('집계 기간',fmt(c.days)+'일');method='사람마다 하루 평균 메시지 수를, 보통 단톡방 이용자의 하루 메시지 수 분포(추정: 중앙값 하루 '+c.assumedMedian+'개)와 비교한 값입니다. 실제 이용자 표본이 아닌 추정치입니다.';break;
      case 'initiative':heading='대화를 먼저 거는 사람';c.people.forEach(x=>item(x.name,'여는 '+fmt(x.opens)+' · 끝내는 '+fmt(x.closes)+' · 답장 받음 '+x.answered+'%'));item('대화 수',fmt(c.conversations)+'번');method='2시간 넘게 끊기면 새 대화로 보고, 3개 미만이거나 혼자 말한 대화는 뺍니다. 사람마다 연 대화 수에 답장 받은 비율을 곱해 받아 준 대화만 셉니다. 답장 받은 비율은 대화를 적게 연 사람일수록 방 평균 쪽으로 당겨(베이즈 보정, 가상 대화 8번) 우연을 줄입니다. 끝낸 대화는 0.35배로 더하고, 방 전체가 100이 되게 나눈 값이 주도권 지수입니다. 답장 받음은 내 메시지 뒤 5분 안에 다른 사람이 말한 비율입니다.';break;
      case 'milestone':heading='책으로 치면 몇 권?';item('지금까지',fmt(c.total)+'자');item('최근 하루 평균',fmt(c.pace)+'자');c.books.forEach(b=>item(b.name,fmt(b.chars)+'자'+(b.done?' · 넘음':'')));method='공백을 뺀 글자 수입니다. 속도는 최근 90일 하루 평균이고, 책 분량은 쪽수와 쪽당 글자 수로 어림한 추정치입니다.';break;
      case 'memes':heading='우리끼리 유행어';c.memes.forEach(m=>item(m.word+(m.variants&&m.variants.length?' ('+m.variants.join(' · ')+')':''),m.starter+' 처음 · '+m.born.mo+'/'+m.born.da+' 탄생 · '+m.peak+'월 전성기 · '+m.last.mo+'/'+m.last.da+' 마지막 · '+m.users+'명 '+fmt(m.count)+'번'));method='대화 중간에 생겨 두 명 이상이 여러 날 돌려 쓴 짧은 말입니다. 여러 낱말은 조사를 떼고 묶고(분위기가 좋아 · 분위기는 좋아), 첫 글자 줄임말(분좋)도 같은 말로 셉니다. 누구나 쓰는 말과 한 해 내내 고르게 쓰는 말은 뺍니다.';break;
      case 'styleMatch':heading='말투가 닮은 두 사람';c.pairs.forEach(x=>item(x.a+' · '+x.b,x.first+'% → '+x.last+'%'));method='방에서 자주 나온 글자 2개 묶음 '+(c.map?c.map.features:250)+'가지를 사람 · '+(c.unit==='quarter'?'분기':'달')+'마다 세어 z점수로 바꾸고, 두 사람의 평균 차이를 거리로 씁니다(버로스 델타). 같은 사람의 다른 시기만큼 가까우면 100%, 가장 먼 짝들이 0%. 지도 · 3D는 그 거리를 펼친 그림(다차원 척도법)입니다.';break;
      case 'mood':heading='달마다 우리 기분';c.line.forEach((v,i)=>{if(v!=null)item((i+1)+'월',(v>0?'+':'')+v);});method='주마다 웃음 · 좋은 말은 더하고 ㅠㅠ · 불평은 빼서(평소와 비교한 점수) 3주씩 고른 뒤 달마다 평균했습니다. 재미로 보는 그래프입니다.';break;
      case 'meetups':heading='우리가 만난 횟수';item('추정 만남',fmt(c.count)+'번');c.byMonth.forEach((v,i)=>{if(v)item((i+1)+'월',v+'번');});if(c.longestGap)item('가장 오래 못 만난 기간',fmt(c.longestGap)+'일');if(c.typical)item('평소 낮 공백',mins(c.typical));if(c.cut)item('만남으로 보는 공백',mins(c.cut)+' 이상 (약속 · 도착 말이 있으면 '+mins(c.cutWords)+' 이상)');method='낮(9–19시)에 대화가 끊긴 시간을 이 방의 평소와 비교해, 아주 긴 공백이 있었던 날을 만난 날로 봅니다. 공백 직전 3시간 안에 약속 · 도착 말(만나자 · 어디야 · 도착 …)이 있으면 조금 짧아도 셉니다. 추정치입니다.';break;
      case 'burst':heading='채팅이 폭주한 10분';item('시작',c.label);item('메시지 수',fmt(c.count)+'개');method='첫 메시지 시점부터 10분 미만의 이동 구간에서 메시지가 가장 많았던 기록입니다.';break;
      case 'drip':heading='올해 제일 웃겼던 한마디';item('발신자',c.name);item('시각',c.label);item('웃음 반응 인원',c.count+'명 / '+N+'명');method='모든 메시지마다 바로 뒤 2분 · 메시지 10개 안을 반응 창으로 잡습니다. 그 창에서 말한 사람이 아닌 사람이 ㅋㅋ로 반응했는지 보고, 반응한 서로 다른 사람 수가 가장 많은 메시지를 올해 드립으로 고릅니다. 같은 사람의 여러 번 웃음은 한 명으로 셉니다. 따라온 ㅋ는 여기 보이는 인용 중 다른 사람 메시지의 ㅋ 글자 수입니다. 답장 버튼으로 이어진 반응인지는 알 수 없어 시간과 순서로만 추정합니다.';break;
      case 'photoDay':heading='우리 방의 사진이 가장 많았던 날';item('날짜',c.label);item('사진',fmt(c.total)+'장');item('전체 사진 비중',pct(c.share));method='날짜별 확인된 사진 수가 가장 높은 날입니다.';break;
      case 'percentile':heading='다른 방과 비교한 메시지 수';item('상위 비율',pct(c.topPercent));item('비교 표본',fmt(c.sampleSize)+'개 방');method='비교 표본 중 이 방 이상의 메시지 수를 기록한 방의 비율입니다.';break;
      case 'continuous':heading='쉬지 않고 제일 길게 떠든 날';item('예상 배터리 소모','약 '+Math.round(c.minutes/4)+'%p');item('시작 시각',c.startLabel);item('종료 시각',c.endLabel);item('실제 경과 시간',dur(c.minutes)+' ('+fmt(c.minutes)+'분)');item('메시지 수',fmt(c.count)+'개');item('분당 평균',one(c.count/Math.max(1,c.minutes))+'개');item('참여자 수',fmt(c.memberCount)+'명');item('최대 메시지 간격',c.maxGap+'분');method='메시지 간격이 10분 이하이면 한 대화로 잇습니다. 10분 넘게 끊겨도 30분 안이고 맥락이 이어지면 같은 대화로 봅니다. 맥락은 끊기기 전 메시지 15개와 다시 시작한 뒤 10개에 같은 낱말(2글자 이상, 누구나 쓰는 말 · 이름 · 웃음 빼고)이 2개 넘게 겹치거나, 다시 시작한 첫 말이 앞말을 받는 말(응 · 맞아 · 그거 · 아까 · 그래서 …)이면 이어진 것으로 판단합니다. 60분 이상 이어지고 메시지가 20개 이상인 대화 중 가장 긴 것을 고릅니다'+(c.contextJoins?' (이 대화는 맥락으로 '+c.contextJoins+'번 이어 붙임)':'')+'. 배터리는 화면을 켜 둔 채 1시간에 15%p로 가정합니다.';break;
      case 'word':heading='입에 붙은 말';if(c.word)item('단어',c.word);item('출현 횟수',fmt(c.count)+'회');(c.words||[]).forEach(w=>item(w.name+'의 단골',w.word+' · '+fmt(w.count)+'회'));item('집계 기간',fmt(c.days||1)+'일');item('하루 평균',one(c.count/Math.max(1,c.days||1))+'회');method='URL · 참여자 이름 · 누구나 매일 쓰는 말(그래, 진짜, 오늘 …)을 뺀 표기 단위 출현 횟수입니다. 하루 평균은 첫 메시지일부터 마지막 메시지일까지, 메시지가 없는 날도 포함해 계산합니다.';break;
      case 'longest':{const sec=Math.round(c.v/5);heading='우리 방의 가장 긴 말풍선';item('발신자',c.name);item('시각',c.label);item('낭독 시간','약 '+(sec>=60?Math.floor(sec/60)+'분 ':'')+(sec%60)+'초');item('길이',fmt(c.v)+'자');method='공백 제외 150자 이상인 텍스트 메시지 중 가장 긴 기록입니다. 낭독은 1초에 5자로 계산합니다.';break;}
      case 'silence':heading='아무도 말 안 한 가장 긴 시간';item('침묵 기간',dur(c.minutes));if(c.startLabel)item('시작',c.startLabel);item('끝',c.endLabel||c.label);item('대화 재개',c.name);item('어벤져스: 엔드게임','약 '+one(c.minutes/181)+'회');method='시간순으로 인접한 두 메시지 사이의 최장 간격입니다.';break;
      case 'roomRank':heading='다른 단톡방과 비교하면';item('1년 글자 수',fmt(c.total)+'자');item('상위',pct(c.topPercent));method='우리 방의 1년 글자 수를 만든 분포(단톡방 1년 글자 수가 평균 8만 자 · 표준편차 3.5만 자인 정규분포)에 놓고, 우리 방보다 글자가 많은 방의 비율을 계산합니다. 실제 단톡방 표본이 아니라 재미로 정한 분포입니다.';break;
      case 'settlement':if(c.cur==='円'){heading='1년 동안 정산한 돈';item('정산 추정액',fmt(c.amount)+'円');item('집계한 정산 안내',fmt(c.count)+'건');item('라멘',fmt(c.units)+'그릇');method='정산 단어와 엔 금액이 함께 적힌 메시지를 합산합니다. 인당 금액은 방 인원수를 곱하고, 같은 사람이 하루 안에 반복한 같은 금액은 한 번 셉니다. 라멘은 한 그릇 1,000円 기준입니다.';break;}heading='1년 동안 정산한 돈';item('정산 추정액',fmt(c.amount)+'원');item('집계한 정산 안내',fmt(c.count)+'건');item('뿌링클 순살',fmt(c.units)+'개');method='정산 단어와 금액이 함께 적힌 메시지를 합산합니다. 인당 금액은 방 인원수를 곱하고, 같은 사람이 하루 안에 반복한 같은 금액은 한 번 셉니다. 치킨은 1마리 '+fmt(c.unitPrice)+'원 기준이며 실제 송금액·매장 가격과 다를 수 있습니다.';break;
      case 'english':heading='영어 제일 많이 쓴 사람';item('참여자',c.name);item('영문자',fmt(c.letters)+'개');item('전체 영문자 비중',pct(c.share));method='URL을 제외한 A–Z 영문자의 개수를 합산합니다. 영어 단어 수는 아닙니다.';break;
      case 'tagged':heading='제일 많이 불린 사람';item('참여자',c.name);item('태그 횟수',fmt(c.count)+'회');method='@이후 이름이 참여자명과 정확히 일치하는 멘션만 집계합니다.';break;
      default:heading='통계';method='집계 가능한 기록입니다.';
    }
    return {heading,rows,method};
  }
  // 인포그래픽은 statviz.js (디자인): 한 줄 설명(lead) 바로 위에 넣음
  var cards=data.map((c,i)=>SC.html(c,i,N));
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
  track.innerHTML = cards.join(''); /* 통계 카드 사이 광고는 없앰 (Hans 12-24): 광고는 분석 화면 · 방 이름 · 장 표지 위 · 마지막 장 · 처음 한 번 닫을 수 있는 창 */
  /* 조적식 배치(PC): 카드 · 광고의 실제 높이 + 세로 간격(34px)을 4px 줄로 나눠 그만큼 차지.
     빈틈 없애기 (Hans 12-22/23): 광고도 카드 한 칸이라 칸이 고르게 쌓이고, 카드 아래 남은 틈은 그 카드를 30%까지 늘려 메움(.fill: 한 줄 평이 아래로 붙음).
     글꼴 · 화면 폭 · 애니메이션으로 내용 높이가 바뀌면 처음부터 다시 */
  (function () {
    var ROW = 4, GAP = 34, mq = window.matchMedia ? matchMedia('(min-width:900px)') : { matches: false }, busy = false, raf = 0;
    var items = function () { return [].slice.call(track.children).filter(function (el) { return el.matches('.card,.ad') && el.offsetParent; }); };
    var natural = function (el) { var cf = el.querySelector('.cf'); return cf ? cf.offsetHeight : el.offsetHeight; };
    var rows = function (h) { return Math.max(1, Math.ceil((h + GAP) / ROW)); };
    /* 빈칸 찾기 (Hans 12-24: 상자 안에 빈 곳이 많으면 안 됨): 한 줄에서 키 맞추느라 늘어난 카드가 제 내용보다 많이 크면 늘이지 않고 제 키로 둠 */
    var trim = function () {
      busy = true;
      var cs = items().filter(function (el) { return el.matches('.card'); });
      cs.forEach(function (el) { el.classList.remove('nat-h'); el.classList.add('nat-m'); });
      var nat = cs.map(function (el) { return el.offsetHeight; });
      cs.forEach(function (el) { el.classList.remove('nat-m'); });
      var top = cs.map(function (el) { return Math.round(el.getBoundingClientRect().top); }), rowMax = {};
      cs.forEach(function (el, k) { rowMax[top[k]] = Math.max(rowMax[top[k]] || 0, el.offsetHeight); });
      cs.forEach(function (el, k) { var h = rowMax[top[k]]; if (h - nat[k] > Math.max(120, h * .22)) el.classList.add('nat-h'); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { busy = false; }); });
    };
    var lay = function () {
      raf = 0; if (!mq.matches) return;
      /* 세부 수치 쪽은 묶음마다 한 줄씩 (조적식 안 씀, Hans 12-24) */
      if (track.dataset.pg === '2') { items().forEach(function (el) { el.classList.remove('fill', 'widen'); el.style.minHeight = ''; el.style.gridRowEnd = ''; el.style.gridColumn = ''; }); trim(); return; }
      busy = true;
      var its = items();
      its.forEach(function (el) { el.classList.remove('fill'); el.style.minHeight = ''; if (el.classList.contains('widen')) { el.classList.remove('widen'); el.style.gridColumn = ''; } });
      var nat = its.map(natural);
      its.forEach(function (el, k) { if (nat[k]) el.style.gridRowEnd = 'span ' + rows(nat[k]); });
      /* 칸 경계: 격자 왼쪽 + 칸 폭 */
      var tr = track.getBoundingClientRect(), cs = getComputedStyle(track), cols = cs.gridTemplateColumns.split(' ').map(parseFloat), cg = parseFloat(cs.columnGap) || 0, pl = parseFloat(cs.paddingLeft) || 0;
      var edges = [], x = tr.left + pl; cols.forEach(function (w) { edges.push([x, x + w]); x += w + cg; });
      var colsOf = function (r) { var o = []; edges.forEach(function (e, c) { if (r.left < e[1] - 2 && r.right > e[0] + 2) o.push(c); }); return o; };
      var R, bands, regions = function (fn) {
        R = its.map(function (el) { return el.getBoundingClientRect(); });
        /* 광고 띠(전체 폭)로 구역을 나눔 */
        bands = its.map(function (el, k) { return el.matches('.ad') && colsOf(R[k]).length === cols.length ? R[k].top : null; }).filter(function (v) { return v != null; }).sort(function (a, b) { return a - b; });
        bands.push(Infinity); var from = -Infinity;
        bands.forEach(function (stop) { var ks = []; its.forEach(function (el, k) { if (!el.matches('.ad') && R[k].top >= from - 1 && R[k].top < stop - 1) ks.push(k); }); fn(ks, stop); from = stop; });
      };
      /* 1) 구역에 아무것도 없는 칸이 있으면(맨 끝에 카드 한두 장만 남는 경우) 그 구역 마지막 카드를 빈 칸까지 넓힘 */
      var widened = false;
      regions(function (ks) {
        if (!ks.length) return; var used = {}; ks.forEach(function (k) { colsOf(R[k]).forEach(function (c) { used[c] = 1; }); });
        var empty = cols.length - Object.keys(used).length; if (empty <= 0) return;
        var k = ks[ks.length - 1], el = its[k]; if (el.classList.contains('sq')) return; el.style.gridColumn = 'span ' + Math.min(cols.length, colsOf(R[k]).length + empty); el.classList.add('widen'); widened = true;
      });
      if (widened) its.forEach(function (el, k) { nat[k] = natural(el); if (nat[k]) el.style.gridRowEnd = 'span ' + rows(nat[k]); });
      /* 2) 카드 바로 아래 빈틈(같은 칸의 다음 카드 · 맨 아래 선까지)을 그 카드를 늘려 메움 (Hans 12-23).
         한 장이 원래 높이의 30% 넘게 늘어나 속이 텅 비면 안 되므로 30%까지만. 광고 칸은 늘리지 않음 */
      regions(function () {});
      var bottomAll = Math.max.apply(null, R.map(function (r) { return r.bottom; })), CC = its.map(function (el, k) { return colsOf(R[k]); });
      its.forEach(function (el, k) {
        if (el.matches('.ad') || el.classList.contains('sq')) return; var r = R[k], below = Infinity;
        its.forEach(function (o, m) { if (m === k || R[m].top < r.bottom - 2) return; if (CC[m].some(function (c) { return CC[k].indexOf(c) >= 0; })) below = Math.min(below, R[m].top - GAP); });
        if (below === Infinity) below = bottomAll;
        /* 여러 칸 카드는 그 칸들 중 가장 가까운 아래까지만 */
        var gap = below - r.bottom; if (gap < 6) return;
        var h = nat[k] + Math.min(gap, nat[k] * .3, 56); /* 속이 비지 않게 56px까지만 (Hans 12-24) */ el.style.minHeight = h + 'px'; el.style.gridRowEnd = 'span ' + rows(h); el.classList.add('fill');
      });
      requestAnimationFrame(function () { requestAnimationFrame(function () { busy = false; }); });
    };
    var later = function () { if (!busy && !raf) raf = requestAnimationFrame(lay); };
    if (typeof ResizeObserver === 'undefined') { lay(); return; }
    /* 카드는 내용(.cf) 크기만 지켜봄: 늘려 채운 카드 높이에는 반응하지 않게 */
    var ro = new ResizeObserver(later);
    [].slice.call(track.children).forEach(function (el) { var cf = el.querySelector && el.querySelector('.cf'); ro.observe(cf || el); });
    ro.observe(track);
    if (mq.addEventListener) mq.addEventListener('change', function () { if (!mq.matches) items().forEach(function (el) { el.classList.remove('fill'); el.style.minHeight = ''; el.style.gridRowEnd = ''; }); later(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  })();
  /* 모바일: 이야기처럼 한 장씩 (Hans 12-22, 다른 연말 결산들처럼). 장(시작 → 수다 → 사람들 → 리듬)마다 제목 장 · 카드들 · 요약 한 장(숫자 바둑판, 누르면 그 카드로).
     옆으로 넘기면 한 장씩 멈춤. 위의 진행 막대는 장마다 한 칸. PC에서는 제목 · 요약 장을 숨기고 격자 그대로 */
  (function () {
    var mq = window.matchMedia ? matchMedia('(max-width:899px)') : { matches: false };
    var e = esc, prog = document.createElement('div'); prog.className = 'st-prog'; prog.setAttribute('aria-hidden', 'true');
    prog.innerHTML = CH.map(function (ch) { return '<span><i></i></span>'; }).join('');
    track.parentNode.insertBefore(prog, track);
    CH.forEach(function (ch, ci) {
      var cs = [].slice.call(track.querySelectorAll(':scope>.card[data-kind]')).filter(function (c) { return chapterOf(c.dataset.kind) === ci; });
      if (!cs.length) return;
      var intro = document.createElement('section'); intro.className = 'ch-in'; intro.dataset.ch = ci;
      intro.innerHTML = '<aside class="ad ad-slot ad-ch" aria-label="광고" hidden></aside><div class="ch-card"><small>' + (ci + 1) + ' / ' + CH.length + '</small><h3>' + e(ch.t) + '</h3><p>' + e(ch.d) + '</p><span class="ch-n">' + cs.length + '장<button type="button" class="ch-next" data-step="1" aria-label="다음 카드">→</button></span></div>'; /* 장 표지는 화면 가운데 작은 카드 (Hans 12-24) */
      track.insertBefore(intro, cs[0]);
      var sum = document.createElement('section'); sum.className = 'ch-sum'; sum.dataset.ch = ci;
      sum.innerHTML = '<h3>' + e(ch.t) + ' 한눈에</h3><div class="ch-g">' + cs.map(function (c) {
        var k = c.querySelector('.k'), b = c.querySelector('.big'); if (b) { b = b.cloneNode(true); [].forEach.call(b.querySelectorAll('.big-label'), function (x) { x.remove(); }); }
        return '<div class="ch-t" style="--vz:' + e(c.style.getPropertyValue('--vz')) + '"><small>' + e(k ? k.textContent.replace(/^우리 방의\s+/, '') : '') + '</small><b>' + e(b ? b.textContent : '') + '</b></div>'; /* 눌러서 그 카드로 가지 않음 (Hans 12-24) */
      }).join('') + '</div>';
      var last = cs[cs.length - 1], after = last.nextElementSibling; while (after && after.classList.contains('ad')) after = after.nextElementSibling;
      track.insertBefore(sum, after);
    });
    /* 마지막 장 (Hans 12-24): 위에 방 이름, 가운데 공유하기, 아래 광고 */
    (function () {
      var rn = roomCard && roomCard.name || (room && room.name) || '우리 방', end = document.createElement('section'); end.className = 'ch-end'; end.dataset.ch = CH.length - 1;
      end.innerHTML = '<div class="end-in"><a class="end-logo" href="./" aria-label="이방뭐야 홈">' + IB.mark(30) + '<span>이방뭐야</span></a><p class="end-k">2026 우리 방</p><h3 class="end-n">' + e(rn) + '</h3><p class="end-s">올해 우리 방 통계를 친구들과 나눠 보세요</p><button type="button" class="end-share">공유하기</button></div><aside class="ad ad-slot ad-end" aria-label="광고" hidden></aside>';
      track.appendChild(end);
      /* 통계 화면 왼쪽 아래 이방뭐야 로고 → 홈 (Hans 12-24) */
      if (!document.querySelector('.st-home')) { var hm = document.createElement('a'); hm.className = 'st-home'; hm.href = './'; hm.setAttribute('aria-label', '이방뭐야 홈'); hm.innerHTML = IB.mark(22) + '<span>이방뭐야</span>'; document.body.appendChild(hm); }
      end.querySelector('.end-share').addEventListener('click', function () { if (shareStatsFn) shareStatsFn(); else { var g = document.getElementById('go'); if (g) g.click(); } });
    })();
    /* 모바일: '상세보기 →' 대신 한 줄 평 위에 위아래로 까딱이는 아래 화살표 (Hans 12-24). 누르거나 위로 쓸어 올리면 상세보기가 아래에서 밀고 올라옴 */
    [].forEach.call(track.querySelectorAll(':scope>.card[data-kind]'), function (c) {
      var q = c.querySelector('.cf>.qp'), cf = c.querySelector('.cf'); if (!cf || cf.querySelector('.dn-btn')) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'dn-btn'; b.setAttribute('data-flip', ''); b.setAttribute('aria-label', '상세보기');
      b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      cf.insertBefore(b, q || null);
    });
    /* 모바일 손짓 (Hans 12-24): 위로 쓸기 = 상세보기 열기(세로로 분명히 움직였을 때만: 세로가 가로의 두 배 이상 · 70px 이상 · 0.7초 안),
       옆으로 쓸기 = 넘기기(브라우저 스크롤), 화면 왼쪽 · 오른쪽 30%를 톡 = 이전 · 다음, 가운데는 상세보기 버튼(버튼보다 조금 넓은 자리)만 */
    var sw0 = null;
    track.style.touchAction = 'pan-x';
    track.addEventListener('touchstart', function (e) { if (!mq.matches || e.touches.length !== 1) return; sw0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), sl: track.scrollLeft }; }, { passive: true });
    track.addEventListener('touchend', function (e) {
      if (!sw0 || !mq.matches) return; var t = e.changedTouches[0], dx = t.clientX - sw0.x, dy = t.clientY - sw0.y, quick = Date.now() - sw0.t < 700, moved = Math.abs(track.scrollLeft - sw0.sl); sw0 = null;
      if (quick && dy < -70 && Math.abs(dy) > 2 * Math.abs(dx) && moved < 30) { var c = e.target.closest('.card[data-kind]'), b = c && c.querySelector('[data-flip]'); if (b) b.click(); }
    }, { passive: true });
    track.addEventListener('click', function (e) {
      if (!mq.matches || e.target.closest('button,a,input,select,textarea,label,summary,[data-flip]')) return;
      if (getSelection && String(getSelection()).length) return;
      var x = e.clientX, w = innerWidth;
      if (x < w * .3) { e.stopImmediatePropagation(); step(-1); } else if (x > w * .7) { e.stopImmediatePropagation(); step(1); } else e.stopImmediatePropagation();
    }, true);
    /* 넘기기 버튼 (점검 S-05): 장 표지의 화살표는 진짜 버튼, 마우스 화면에서는 양옆에 이전 · 다음 */
    var step = function (d) {
      var kids = [].slice.call(track.children).filter(function (x) { return x.offsetParent; }), mid = track.scrollLeft + track.clientWidth / 2, at = 0;
      kids.forEach(function (x, k) { if (x.offsetLeft <= mid) at = k; });
      var t = kids[Math.max(0, Math.min(kids.length - 1, at + d))]; if (t) track.scrollTo({ left: t.offsetLeft - (track.clientWidth - t.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    var nav = document.createElement('div'); nav.className = 'st-nav';
    nav.innerHTML = '<button type="button" class="st-prev" data-step="-1" aria-label="이전 카드">←</button><button type="button" class="st-nx" data-step="1" aria-label="다음 카드">→</button>';
    track.parentNode.insertBefore(nav, track);
    nav.addEventListener('click', function (ev) { var b = ev.target.closest('[data-step]'); if (b) step(+b.dataset.step); });
    track.addEventListener('click', function (ev) { var b = ev.target.closest('.ch-next'); if (b) { ev.stopPropagation(); step(1); } }, true);
    var raf = 0, sync = function () {
      raf = 0; if (!mq.matches) return;
      var mid = track.scrollLeft + track.clientWidth / 2, kids = [].slice.call(track.children).filter(function (x) { return x.offsetParent; }), cur = -1, inCh = 0, at = 0;
      kids.forEach(function (x) { var c = x.dataset.ch != null ? +x.dataset.ch : x.dataset.kind ? chapterOf(x.dataset.kind) : null; if (c != null && x.offsetLeft <= mid) cur = c; });
      /* 이 장 안에서 몇 번째인지 */
      var mine = kids.filter(function (x) { var c = x.dataset.ch != null ? +x.dataset.ch : x.dataset.kind ? chapterOf(x.dataset.kind) : null; return c === cur; });
      mine.forEach(function (x, k) { if (x.offsetLeft <= mid) at = k + 1; }); inCh = mine.length || 1;
      [].forEach.call(prog.children, function (sp, k) { sp.firstChild.style.transform = 'scaleX(' + (k < cur ? 1 : k > cur ? 0 : at / inCh) + ')'; });
      /* 진행은 위 단계 막대 하나로 (Hans 12-24: 막대 두 개를 합침) */
      if (flowNav && cur >= 0) { flowNav.set(3 + cur); flowNav.fill(3 + cur, at / inCh); }
      /* 지금 장의 색을 화면 전체 배경으로 */
      var here = null; kids.forEach(function (x) { if (x.offsetLeft <= mid) here = x; });
      document.documentElement.classList.toggle('st-end', !!(here && here.classList.contains('ch-end'))); /* 마지막 장에서는 떠 있는 공유하기를 숨김(가운데에 있으니) */
      var col = here && here.style.getPropertyValue('--vz'); document.documentElement.style.setProperty('--st-c', col && col.trim() ? col.trim() : '#4A86FF');
      /* 지금 장 표시(들어오는 움직임용) · 저절로 넘기기 기준 */
      kids.forEach(function (x) { x.classList.toggle('st-cur', x === here); });
      apAt = { cur: cur, at: at, n: inCh }; if (here !== ap.el) { ap.el = here; ap.ms = 0; }
    };
    /* 모바일 저절로 넘기기 (Hans 12-24): 카드 6.5초 · 장 표지 3초 · 한눈에 6.5초, 마지막 장에서 멈춤.
       위 단계 막대가 시간만큼 차오름. 누르고 있는 동안 · 상세보기 · 닫을 수 있는 광고 · 다른 탭일 땐 멈춤. 손으로 넘기면 그 장부터 다시 셈 */
    var ap = { el: null, ms: 0, last: 0, hold: false }, apAt = { cur: -1, at: 1, n: 1 };
    var apDur = function (el) { if (!el || el.classList.contains('ch-end')) return 0; return el.classList.contains('ch-in') ? 2100 : 4500; }; /* 30% 빠르게 (Hans 12-25) */
    var apLoop = function (now) {
      requestAnimationFrame(apLoop);
      var dt = ap.last ? Math.min(100, now - ap.last) : 0; ap.last = now;
      if (!mq.matches || !feedOn || !ap.el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var r = document.documentElement, pop = document.getElementById('adPop');
      if (ap.hold || document.hidden || r.classList.contains('dw-up') || (pop && pop.classList.contains('on')) || shell.classList.contains('feed-off')) return;
      var d = apDur(ap.el); if (!d) return;
      ap.ms += dt; var f = Math.min(1, ap.ms / d);
      if (flowNav && apAt.cur >= 0) flowNav.fill(3 + apAt.cur, Math.max(0, apAt.at - 1 + f) / apAt.n);
      if (f >= 1) { ap.ms = 0; step(1); }
    };
    requestAnimationFrame(apLoop);
    track.addEventListener('touchstart', function () { ap.hold = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (t) { track.addEventListener(t, function () { ap.hold = false; }, { passive: true }); });
    track.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
    /* 모바일은 세로로 넘치지 않게 (Hans 12-24): 카드 칸은 화면 높이에 맞추고, 넘치는 카드는 대화 인용을 뒤에서부터 줄이고(3줄까지) 그래도 넘치면 조금 작게 */
    /* 줄인 그림 안의 글자를 되돌려 키움: 글을 직접 품은 가장 바깥 요소에만 zoom, SVG 글자는 font-size로 */
    var kzOn = function (g, sc) {
      var k = 1 / sc;
      [].forEach.call(g.querySelectorAll('*'), function (e) {
        if (e.closest('[data-kz]')) return;
        var own = [].some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); });
        if (!own) return;
        if (e instanceof SVGElement) { if (e.tagName.toLowerCase() === 'text' || e.closest('text')) { var t = e.closest('text') || e; if (t.hasAttribute('data-kz')) return; t.setAttribute('data-kz', t.style.fontSize || ''); t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * k).toFixed(2) + 'px'; } return; }
        e.setAttribute('data-kz', e.style.zoom || ''); e.style.zoom = k.toFixed(4);
      });
    };
    var kzOff = function (g) { [].forEach.call(g.querySelectorAll('[data-kz]'), function (e) { var v = e.getAttribute('data-kz'); if (e instanceof SVGElement) e.style.fontSize = v; else e.style.zoom = v; e.removeAttribute('data-kz'); }); };
    var fitStory = function () {
      document.documentElement.classList.toggle('st-on', mq.matches);
      var cs = [].slice.call(track.querySelectorAll(':scope>.card[data-kind]'));
      cs.forEach(function (c) { var cf = c.querySelector('.cf'); if (cf) { cf.style.zoom = ''; cf.style.transform = ''; cf.style.height = ''; cf.style.flex = ''; [].forEach.call(cf.children, function (g) { kzOff(g); if (g.style.transform) { g.style.transform = ''; g.style.width = ''; g.style.marginBottom = ''; g.style.transformOrigin = ''; } }); } [].forEach.call(c.querySelectorAll('.op-chat .ibc>*'), function (x) { x.classList.remove('qh'); }); });
      [].forEach.call(track.querySelectorAll(':scope>.ch-sum .ch-g'), function (g) { g.style.zoom = ''; });
      if (!mq.matches) { track.style.removeProperty('--st-top'); return; }
      /* 장 요약(한눈에)도 칸 안에: 넘치면 바둑판을 작게 */
      [].forEach.call(track.querySelectorAll(':scope>.ch-sum'), function (sm) { var g = sm.querySelector('.ch-g'); if (!g) return; for (var z = 1, n = 0; n < 6 && sm.scrollHeight > sm.clientHeight + 1 && z > .55; n++) { z = Math.max(.55, z * sm.clientHeight / sm.scrollHeight * .98); g.style.zoom = z.toFixed(3); } });
      track.style.setProperty('--st-top', Math.round(track.getBoundingClientRect().top + scrollY) + 'px');
      /* 넘치는 장은 통째로 작게(자르지 않음, Hans 12-24: 글이 잘림). 줄인 만큼 폭은 그대로 두고 가운데에 — 폭이 바뀌면 그림이 다시 커지므로 */
      cs.forEach(function (c) {
        var cf = c.querySelector('.cf'); if (!cf) return;
        var rows = [].slice.call(c.querySelectorAll('.op-chat .ibc>*')); while (rows.length > 5) rows.pop().classList.add('qh'); /* 대화 인용은 다섯 줄까지 */
        cf.style.flex = 'none'; cf.style.height = 'auto';
        var h = cf.scrollHeight, avail = c.clientHeight;
        if (h <= avail + 1) { cf.style.flex = ''; cf.style.height = ''; return; }
        /* 글은 그대로 두고 그림만 먼저 줄임 (Hans 12-24: 제목은 작게 하지 말 것). 그림이 여럿이면 높이에 비례해 나눠 줄임 */
        var G = [].filter.call(cf.children, function (x) { return x.matches('.vz,.op-chat,.rec,.bat'); }), gh = 0;
        G.forEach(function (g) { gh += g.offsetHeight; });
        if (gh > 0) {
          var sg = Math.max(.35, (gh - (h - avail)) / gh);
          /* 그림 안 글자(축 이름 · 단위 · 숫자)는 원래 크기로 되돌림 (Hans 12-24: 그림만 작게, 글은 그대로). 글이 커진 만큼 넘치면 그림을 조금 더 줄여 다시 맞춤 */
          for (var it = 0; it < 4; it++) {
            G.forEach(function (g) { kzOff(g); g.style.transform = ''; g.style.marginBottom = ''; });
            G.forEach(function (g) { var H = g.offsetHeight, mb = parseFloat(getComputedStyle(g).marginBottom) || 0; g.style.transformOrigin = '50% 0'; g.style.transform = 'scale(' + sg.toFixed(4) + ')'; if (g.matches('.vz')) kzOn(g, sg); H = g.offsetHeight; g.style.marginBottom = (mb - (1 - sg) * H) + 'px'; });
            var over = cf.scrollHeight - avail; if (over <= 1 || sg <= .35) break;
            var vh = 0; G.forEach(function (g) { vh += g.offsetHeight * sg; }); sg = Math.max(.35, sg * (vh - over) / vh);
          } /* 폭은 그대로 두고 가운데로 작게 (폭을 바꾸면 그림이 다시 커짐) */
          h = cf.scrollHeight;
          if (h <= avail + 1) { cf.style.flex = ''; cf.style.height = ''; return; }
        }
        var z = avail / h; cf.style.height = h + 'px'; cf.style.transformOrigin = '50% 0'; cf.style.transform = 'scale(' + z.toFixed(4) + ')';
      });
    };
    /* 카드 그림이 화면에 들어오며(.in) 커지기도 하므로, 넘기기가 멈추면 다시 맞춤 (한 번에 계산해 깜빡임 없음) */
    var fitT = 0; track.addEventListener('scroll', function () { clearTimeout(fitT); fitT = setTimeout(function () { if (mq.matches) { SC.fitBig(track); fitStory(); } }, 160); }, { passive: true });
    toChapter = function (c) { var t = track.querySelector(':scope>.ch-in[data-ch="' + c + '"]'); if (t) track.scrollTo({ left: t.offsetLeft - (track.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' }); };
    if (!document.querySelector('.st-glow')) { var gl = document.createElement('i'); gl.className = 'st-glow'; gl.setAttribute('aria-hidden', 'true'); document.body.insertBefore(gl, document.body.firstChild); }
    /* st-on(화면 가득 글자 크기)을 먼저 켠 뒤 큰 숫자를 맞춤 (Hans 12-24: 4,503,000원이 오른쪽에서 잘림) */
    var lay = function () { track.classList.toggle('story', mq.matches); document.documentElement.classList.toggle('st-on', mq.matches); prog.hidden = true; nav.hidden = !mq.matches; if (mq.matches) sync(); SC.fitBig(track); fitStory(); };
    if (mq.addEventListener) mq.addEventListener('change', lay);
    var w0 = -1; if (typeof ResizeObserver !== 'undefined') new ResizeObserver(function () { if (track.clientWidth && track.clientWidth !== w0) { w0 = track.clientWidth; lay(); } }).observe(track); else lay();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { SC.fitBig(track); fitStory(); });
    /* 그림이 늦게 그려져 높이가 바뀌는 카드도 다시 맞춤 */
    setTimeout(fitStory, 700); setTimeout(fitStory, 2000); addEventListener('load', function () { setTimeout(fitStory, 100); });
  })();
  /* 세부 수치(PC 2쪽): 비슷한 통계끼리 묶음마다 제목 한 줄 + 한 줄에 큰 카드 하나(두 칸) · 작은 카드들 (Hans 12-24). 광고는 묶음 사이로 */
  (function () {
    var G = [['누가 제일 많이 말했나', ['talker', 'personRank', 'english', 'tagged']], ['어떻게 대화하나', ['replySpeed', 'styleMatch']], ['1년 동안 쌓인 것', ['total', 'chars', 'laugh']], ['책 · 사진 · 돈', ['milestone', 'photos', 'settlement']]];
    var ads = [], heads = [];
    G.forEach(function (g) {
      var cs = g[1].map(function (k) { return track.querySelector(':scope>.card[data-kind="' + k + '"]'); }).filter(Boolean); if (!cs.length) return;
      var hd = document.createElement('h3'); hd.className = 'pg-grp'; hd.dataset.ch = chapterOf(cs[0].dataset.kind); hd.textContent = g[0];
      cs.forEach(function (c, k) { c.classList.toggle('grp-lead', !k); });
      heads.push(hd); track.insertBefore(hd, cs[0]);
    });
    if (!heads.length) return;
    /* 이 쪽 안의 광고를 묶음 사이(두 번째 묶음부터 앞)로 옮김 */
    var first = heads[0], el = first;
    while ((el = el.nextElementSibling)) if (el.classList.contains('ad')) ads.push(el);
    ads.forEach(function (a, k) { var at = heads[k + 1]; if (at) track.insertBefore(a, at); else a.classList.add('pg2x'); }); /* 남는 광고는 제자리(모바일), PC 2쪽에서만 숨김 */
  })();
  /* PC: 두 쪽으로 나눔 (Hans 12-23). 1쪽 '우리 방 전체'(앞의 두 장) → 2쪽 '세부 수치'(뒤의 두 장). 모바일은 그대로 */
  (function () {
    var mqPc = matchMedia('(min-width:900px)'), PG1 = 1, kids = [].slice.call(track.children), last = 1;
    kids.forEach(function (x) {
      var c = x.dataset.ch != null ? +x.dataset.ch : x.dataset.kind ? chapterOf(x.dataset.kind) : null;
      if (c != null) last = c < PG1 ? 1 : 2;
      x.dataset.pg = c != null ? (c < PG1 ? 1 : 2) : last; /* 광고는 앞 카드의 쪽을 따라감 */
    });
    if (!track.querySelector(':scope>.card[data-pg="2"]') || !track.querySelector(':scope>.card[data-pg="1"]')) return;
    var head = document.getElementById('feedHead'), h1 = head && head.querySelector('h1'), t0 = h1 ? h1.textContent : '';
    var tabs = document.createElement('div'); tabs.className = 'pg-tabs';
    tabs.innerHTML = '<button type="button" data-pg="1">우리 방 전체</button><button type="button" data-pg="2">세부 수치</button>';
    track.parentNode.insertBefore(tabs, track);
    var nx = document.createElement('button'); nx.type = 'button'; nx.className = 'go pg-next'; nx.textContent = '다음 · 세부 수치 →';
    btn.parentNode.insertBefore(nx, btn);
    var set = function (n, top) {
      track.dataset.pg = n; shell.dataset.pg = n;
      [].forEach.call(tabs.children, function (b) { b.setAttribute('aria-current', b.dataset.pg == n ? 'page' : 'false'); });
      if (h1) h1.textContent = mqPc.matches ? (n == 1 ? '우리 방 전체' : '세부 수치') : t0; /* 모바일은 쪽이 없으므로 제목 그대로 */
      try { var v = JSON.parse(sessionStorage.getItem(seenKey()) || '{}'); v.pg = n; sessionStorage.setItem(seenKey(), JSON.stringify(v)); } catch (e) {}
      if (top) scrollTo({ top: 0, behavior: 'auto' });
      if (flowNav && mqPc.matches) { flowNav.set(n + 2); flowNav.fill(n + 2, 1); }
      requestAnimationFrame(function () { SC.fitBig(track); });
    };
    tabs.addEventListener('click', function (e) { var b = e.target.closest('[data-pg]'); if (b && b.dataset.pg != track.dataset.pg) set(+b.dataset.pg, true); });
    nx.addEventListener('click', function () { set(2, true); });
    pgSet = set;
    set(pgWant === 2 || (seen && seen.pg == 2) ? 2 : 1, false);
  })();
  /* PC: 중요한 통계일수록 크게 (Hans 12-23). 점수 대신 정해 둔 무게: xl 두 칸 · 세로로 길게 · 숫자 아주 크게 / l 두 칸 / m 한 칸 / s 숫자만.
     모바일은 건드리지 않음 (클래스는 PC 화면 규칙에서만 쓰임) */
  (function () {
    var WT = {
      opening: 'xl', roomRank: 'xl', talker: 'xl', total: 'xl',
      hours: 'l', mood: 'l', meetups: 'l', initiative: 'l', personRank: 'l', laugh: 'l', replySpeed: 'l',
      peakPeriod: 'm', continuous: 'm', burst: 'm', styleMatch: 'm', chars: 'm', milestone: 'm', memes: 'm', tagged: 'm',
      silence: 's', drip: 'm', english: 's', word: 's', photos: 's', settlement: 's'
    };
    [].forEach.call(track.querySelectorAll(':scope>.card[data-kind]'), function (c) { c.classList.add('wt-' + (WT[c.dataset.kind] || 'm')); if (WT[c.dataset.kind] === 's') c.classList.add('lite'); if (c.dataset.kind === 'styleMatch') c.classList.add('sq'); }); /* 말투 유사도는 늘 큰 정사각형 (Hans 12-24) */
    /* 두 칸 카드는 그림을 제목 오른쪽에, 한 줄 평은 아래 (Hans 12-24: 카드가 덜 길게). 넓게 그려야 읽히는 그림(시간표 · 선 · 쌓기 · 날짜 막대)은 그대로 */
    var SIDE = /^vz-(pie|tm|bars|bell|cols-u|ruler|track|books|tiles|stack)$/;
    [].forEach.call(track.querySelectorAll(':scope>.card[data-kind]'), function (c) {
      var wide = c.dataset.pg === '2' ? c.classList.contains('grp-lead') : /wt-(xl|l)\b/.test(c.className), /* 2쪽은 묶음의 큰 카드만 두 칸 */ vz = [].filter.call(c.querySelector('.cf').children, function (x) { return x.classList.contains('vz') || x.classList.contains('op-chat'); });
      if (!c.classList.contains('sq') && wide && vz.length === 1 && vz[0].classList.contains('vz') && [].some.call(vz[0].classList, function (k) { return SIDE.test(k); })) c.classList.add('side');
    });
    SC.fitBig(track);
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
      case 'hours':{ /* 1년 날짜 칸 하나만 (Hans 12-23). 예전에 저장한 결과(daily 없음)는 요일 × 시간 칸 */
        if(c.daily&&c.daily.length)return sec('1년 동안 날마다',V.yearHeat(c.daily,{year:c.year,unit:'개',a:'칸 하나 = 하루'}));
        if(!c.week)return '';const pk=c.peak||{};return sec('요일 × 시간',V.heat(c.week,{peak:[pk.weekday,pk.hour]}));}
      case 'memes':{const t=c.chart?c.chart.ticks.map(x=>({i:x.i,label:x.label})).filter((x,k)=>k%2===0):[];return sec('유행어마다 주별 사용',c.memes.filter(m=>m.weekly).map(m=>'<div class="dw-sm"><div class="dw-smh"><b>'+esc('\u201c'+m.word+'\u201d')+'</b><em>'+m.users+'명 · '+fmt(m.count)+'번</em></div>'+V.line([{name:m.word,v:m.weekly,on:true}],{min:0,h:52,area:true,x:t})+'</div>').join(''));}
      case 'mood':{const ln=c.line,mx=Math.max(...ln.filter(v=>v!=null).map(Math.abs),.5);return sec('달마다 기분 점수',V.line([{name:'기분',v:ln,on:true}],{min:-mx,max:mx,zero:0,area:true,h:150,side:['😊','😢'],marks:[{i:c.worst-1,cls:'lo'}],focus:{i:c.best-1,top:'최고',value:c.best+'월',bottom:'😊'},x:ln.map((_,i)=>({i,label:(i+1)+''}))}),'0 = 이 방의 평소 기분');}
      case 'peakPeriod':return (c.around?sec('그날 앞뒤 4주',(function(){var pi=c.around.findIndex(r=>r.on),far=Math.max(pi,c.around.length-1-pi)||1;return V.cols(c.around.map((r,i)=>({label:r.label,v:r.chars,on:true,a:pi<0?null:1-.82*Math.abs(i-pi)/far,title:(r.date||r.label)+' · '+fmt(r.chars)+'자'})),{dense:true,h:80});})()):'')+(c.monthlyChars?sec('달마다 글자 수',V.cols(c.monthlyChars.map((v,i)=>({label:String(i+1),v,on:c.label===(i+1)+'월'||(c.label&&c.label.indexOf(' '+(i+1)+'.')>0),title:(i+1)+'월 · '+fmt(v)+'자'})),{h:80})):'');
      case 'meetups':{const mx=Math.max(1,...c.byMonth);return sec('12달 달력',V.monthHeat(c.byMonth,{unit:'번'}),'진할수록 많이 만난 달')+sec('달마다 만남',V.bars(c.byMonth.map((v,i)=>({name:(i+1)+'월',label:v+'번',share:v/mx*100,on:v===mx}))));} /* Hans 12-23 */
      case 'talker':{const mm=Math.max(...c.top.map(x=>x.messages))||1;return sec('글자 수 비율',V.pie(c.top.map(x=>({label:x.name,v:x.chars}))))+sec('글자 수',V.bars(c.top.map(x=>({name:x.name,label:fmt(x.chars)+'자 · '+one(x.share)+'%',share:x.share/c.top[0].share*100}))))+sec('메시지 수',V.bars(c.top.map(x=>({name:x.name,label:fmt(x.messages)+'개',share:x.messages/mm*100,on:x.messages===mm}))));}
      case 'replySpeed':{const av=x=>x.mean!=null?x.mean:x.median,ps=c.people.slice().sort((p,q)=>av(p)-av(q)),mn=av(ps[0])||1;
        /* 사람마다 히스토그램 (Hans 12-23): [1분 안, 1–3분, 3–10분, 10–30분, 30분–1시간, 1시간+] 답장 수 */
        const HL=['<1','1–3','3–10','10–30','30–60','60+'],hs=ps.filter(x=>x.hist&&x.hist.length).map(x=>'<div class="dw-sm"><div class="dw-smh"><b>'+esc(x.name)+'</b><em>평균 '+mins(av(x))+'</em></div>'+V.cols(x.hist.map((v,k)=>({label:HL[k]||'',v,title:(HL[k]||'')+' · '+fmt(v)+'번'})),{h:52})+'</div>').join('');
        return sec('답장까지 걸린 시간(평균) · 짧을수록 길게',V.bars(ps.map(x=>({name:x.name,label:'평균 '+mins(av(x))+' · '+fmt(x.n)+'번',share:mn/Math.max(mn,av(x))*100}))))+(hs?sec('사람마다 답장 시간 분포 (분)','<div class="dw-sms">'+hs+'</div>'):'');}
      case 'roomRank':return sec('단톡방 1년 글자 수 분포',V.bell(c.topPercent,{h:170}),'핀 = 우리 방');
      case 'personRank':return sec('보통 단톡방 사용자와 비교',V.bars(c.people.map(x=>({name:x.name,label:'상위 '+x.topPercent+'% · 하루 '+one(x.perDay)+'개',share:100-x.topPercent}))),'막대가 길수록 상위');
      case 'initiative':{const mx=Math.max(1,...c.people.map(x=>Math.max(x.opens,x.closes))),ix=IB.initiativeIndex(c.people);return sec('주도권 지수 · 100칸',V.waffle(ix.map(x=>({label:x.name,v:x.index,text:one(x.index)}))),'칸이 많을수록 대화를 열고 이끈 몫이 큼')+sec('여는 · 끝내는 대화',V.duo(['여는','끝내는','답장 받음'],c.people.map(x=>({name:x.name,a:fmt(x.opens),sa:x.opens/mx*100,b:fmt(x.closes),sb:x.closes/mx*100,c:x.answered+'%'}))));}
      default:{
        /* 카드 그림 + 카드에 없는 그림 (숫자는 이 방 카드들에 이미 있는 것만) */
        let card=IB.statViz&&!/^(opening|burst)$/.test(c.kind)?IB.statViz(c,{people:N}):'';const sib=k=>data.find(x=>x.kind===k)||{},mx=a=>Math.max(1,...a);
        const month=(arr,unit,on)=>arr&&arr.some(Boolean)?V.cols(arr.map((v,i)=>({label:String(i+1),v,on:on!=null?i===on:v===Math.max(...arr),title:(i+1)+'월 · '+fmt(v)+unit})),{h:90}):'';
        const who=(rows,unit)=>rows&&rows.length?V.bars(rows.map((x,i)=>({name:x.name,label:fmt(x.v)+unit,share:x.v/mx(rows.map(y=>y.v))*100,on:i===0}))):'';
        const ymd=t=>{const m=/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/.exec(t||'');return m?Date.UTC(+m[1],m[2]-1,+m[3]):null;};
        let more='';
        switch(c.kind){
          case 'milestone':{
            const rows=c.books.map(b=>({name:b.name,v:b.chars,label:(b.chars/1e4).toLocaleString('ko-KR',{maximumFractionDigits:1})+'만 자',done:b.done}));rows.splice(rows.filter(r=>r.v<=c.total).length,0,{name:'우리 방',v:c.total,label:(c.total/1e4).toLocaleString('ko-KR',{maximumFractionDigits:1})+'만 자',us:true});
            const t0=ymd(c.asOf||sib('opening').asOf),eta=b=>{if(!(c.pace>0)||!t0)return '';const d=new Date(t0+Math.ceil((b.chars-c.total)/c.pace)*864e5);return d.getUTCFullYear()-new Date(t0).getUTCFullYear()>60?'':d.getUTCFullYear()+'년 '+(d.getUTCMonth()+1)+'월';};
            more=sec('책장',V.books(c.books,c.total,{next:c.next&&c.next.name,h:190}))
              +sec('책마다 얼마나 왔나',V.bars(c.books.map(b=>({name:b.name,label:b.done?'넘음 ✓':one(c.total/b.chars*100)+'%'+(eta(b)?' · '+eta(b):''),share:Math.min(100,c.total/b.chars*100),on:c.next&&b.name===c.next.name}))),c.pace>0?'날짜는 최근 90일 속도(하루 '+fmt(c.pace)+'자)를 그대로 이어 간 예상':'')
              +(c.pace>0?sec('하루 '+fmt(c.pace)+'자는',V.bars([['A4 (약 1,000자)',1000],['원고지 (200자)',200],['카톡 한 화면 (약 300자)',300]].map(([n,u])=>({name:n,label:one(c.pace/u)+'장',share:200/u*100})))):'');
            return more;}
          case 'chars':more=sec('사람마다 글자',who(c.by||(sib('talker').top||[]).map(x=>({name:x.name,v:x.chars})),'자'));break;
          case 'laugh':more=sec('누가 ㅋ를 많이 쳤나',who(c.by,'개'))+sec('달마다 ㅋ',month(c.byMonth,'개'));break;
          case 'total':{const t=sib('talker').top,w=sib('hours').week;more=sec('사람마다 메시지',t?who(t.map(x=>({name:x.name,v:x.messages})),'개'):'');break;}
          case 'opening':{ /* 위에 우리 방의 성장세(달마다 쌓인 글자, 주가처럼), 아래로 긴 인용(30개까지)이 계산 방법까지 (Hans 12-23) */
            const mc=sib('chars').byMonth||sib('peakPeriod').monthlyChars;
            more=(mc?sec('우리 방의 성장세',V.stock(mc,{value:fmt(mc.reduce((a,b)=>a+(b||0),0))+'자',since:'1월 대비',tag:'지금',x:[0,3,6,9,11].map(i=>({i,label:(i+1)+'월'})),h:150})):'')+(c.messages&&c.messages.length&&IB.chat?'<section class="dw-sec dw-quote"><h4>첫 대화</h4><div class="op-chat">'+IB.chat(c.messages,{noDays:true})+'</div></section>':'');break;}
          case 'photos':more=sec('사람마다 사진',who(c.by,'장'));break;
          case 'photoDay':{const pm=sib('photos').byMonth,mo=/\d{4}\.\s*(\d{1,2})\./.exec(c.label||'');more=sec('그달이 한 해에서',month(pm,'장',mo?mo[1]-1:null));break;}
          case 'burst':more=(c.mins?sec('1분마다 메시지',V.line([{name:'메시지',v:c.mins,on:true}],{min:0,area:true,h:120,x:c.mins.map((_,i)=>({i,label:(i+1)+'분'})).filter((_,i)=>i%3===0||i===9)})):'')
              +(c.messages&&c.messages.length&&IB.chat?'<section class="dw-sec dw-quote"><h4>그 10분의 대화</h4><div class="op-chat">'+IB.chat(c.messages,{noDays:true})+'</div></section>':'')+sec('사람마다 메시지',who(c.by,'개'));break;
          case 'drip':{ /* 긴 인용(15개까지) + 메시지마다 따라온 ㅋ 분포, 이 드립이 든 칸을 칠함 (Hans 12-23) */
            const KL=['0','1–2','3–5','6–10','11–20','21+'];
            more=(c.messages&&c.messages.length&&IB.chat?'<section class="dw-sec dw-quote"><h4>드립과 반응</h4><div class="op-chat">'+IB.chat(c.messages,{noDays:true})+'</div></section>':'')
              +(c.kkDist&&c.kkDist.length?(function(){var KB=[1,3,6,11,21,Infinity],bk=KB.findIndex(x=>(c.kk||0)<x),above=c.kkDist.slice(bk).reduce((x,y)=>x+y,0),all=c.kkDist.reduce((x,y)=>x+y,0)||1;
                /* ㅋ가 하나도 안 따라온 메시지(대부분)는 빼고 그림 */
                return sec('메시지마다 따라온 ㅋ',V.cols(c.kkDist.slice(1).map((v,k)=>({label:KL[k+1],v,on:k+1===bk,text:fmt(v),title:'ㅋ '+KL[k+1]+'개 · '+fmt(v)+'개 메시지'})),{values:true,h:90}),'올해 드립은 ㅋ '+fmt(c.kk||0)+'개 · 이만큼 따라온 메시지는 1년 '+fmt(all)+'개 중 '+fmt(above)+'개(상위 '+one(above/all*100)+'%)');})():'');break;}
          case 'percentile':{const pr=sib('personRank').people;if(pr)more=sec('사람마다',V.bars(pr.map(x=>({name:x.name,label:'상위 '+x.topPercent+'%',share:100-x.topPercent}))),'막대가 길수록 상위');break;}
          case 'continuous':if(c.memberCount)more=sec('참여한 사람',c.members&&c.members.length?'<ul class="dw-names">'+c.members.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':V.tiles(c.memberCount,{total:Math.max(N,c.memberCount),a:c.memberCount+'명 참여',b:N+'명 중'}))+(c.maxGap!=null?sec('가장 길게 끊긴 틈',V.meter(c.maxGap/10*100,{a:c.maxGap+'분',b:'10분 넘으면 끝',label:'대화 중 가장 긴 틈'})):'');break;
          case 'word':{const w=c.words||[];more=sec('사람마다 단골 단어',w.length?V.bars(w.map(x=>({name:x.name+' · '+x.word,label:fmt(x.count)+'번',share:x.count/mx(w.map(y=>y.count))*100}))):'');if(c.count&&c.days)more+=sec('얼마나 자주',V.meter(Math.min(100,c.count/c.days*100),{a:'하루 '+one(c.count/c.days)+'번',b:'매일 한 번 = 끝까지',label:'하루 평균'}));break;}
          case 'longest':{const L=c.lenHist;more=sec('사람마다 가장 긴 말풍선',who(c.by,'자'))+(L?sec('말풍선 길이 분포',V.cols(['5자 이하','6–20','21–60','61–200','201자+'].map((l,k)=>({label:l,v:L[k],on:k===(c.v<=5?0:c.v<=20?1:c.v<=60?2:c.v<=200?3:4),title:l+' · '+fmt(L[k])+'개'})),{h:90}),'칠한 칸에 이 말풍선이 들어가요'):'');break;}
          case 'silence':{const tp=c.top||[];card='';more=sec('그림으로 보기',(function(){var mv=(c.minutes||0)/181,u=V.unitFor(mv,12);return V.tiles(mv/u,{glyph:'film',big:true,a:'1칸 = 영화 '+u+'편',b:'어벤져스: 엔드게임 약 '+one(mv)+'편'});})());if(tp.length>1)more+=sec('긴 침묵 순위',V.bars(tp.map((x,i)=>({name:x.label,label:dur(x.minutes),share:x.minutes/tp[0].minutes*100,on:i===0}))));break;}
          case 'settlement':{ /* 달마다 정산 막대 + 정산액이 차오르는 수영장, 벽에 비싼 물건 눈금 (Hans 12-23). 가격은 어림값 */
            const YEN=c.cur==='円',PRY=[['AirPods Pro 3',39800],['Nintendo Switch 2',49980],['PS5 Pro',119980],['iPhone Pro',180000],['MacBook Pro 14',250000],['오키나와 2박 3일 넷이서',320000],['유럽 왕복 항공권 둘이서',400000],['경차 한 대',1500000]];
            const PR0=[['에어팟 프로 3',369000],['닌텐도 스위치 2',648000],['PS5 프로',1098000],['아이폰 18 프로',1550000],['맥북 프로 14',2390000],['제주 3박 4일 넷이서',2800000],['LG 올레드 TV 65',3900000],['유럽 왕복 항공권 둘이서',5000000],['경차 한 대',14000000],['롤렉스 서브마리너',15000000]];
            /* 정산액 바로 위 물건 하나 + 아래로 서로 떨어진 물건 몇 개 */
            const PR=YEN?PRY:PR0,mon=v=>YEN?Math.round(v/1e4).toLocaleString('ko-KR')+'만 円':Math.round(v/1e4).toLocaleString('ko-KR')+'만 원';
            const up=PR.find(p=>p[1]>c.amount)||PR[PR.length-1],cap=Math.max(c.amount,up[1]),pick=[up];PR.filter(p=>p[1]<=c.amount).reverse().forEach(p=>{if(pick.length<5&&pick[pick.length-1][1]-p[1]>=cap*.14)pick.push(p);});
            const mk=pick.reverse().map(p=>({label:p[0],v:p[1],text:mon(p[1])}));
            more=sec('달마다 정산',month(c.byMonth,YEN?'円':'원'))+sec('정산 수영장',V.pool(c.amount,mk,{h:230,value:mon(c.amount),a:'물 = 1년 정산액',b:'눈금 = 물건 값(어림)'}));break;}
          case 'tagged':more=sec('누가 가장 많이 불렸나',who(c.people,'번'));break;
          case 'english':more=sec('영문자 비율',V.pie((c.people||[]).map(x=>({label:x.name,v:x.v}))))+sec('사람마다 영문자',who(c.people,'개'));break;
        }
        return (card?sec('그림으로 보기',card):'')+more;}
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
  function back(item){var d=statDetail(item);return '<div class="bk">상세보기</div><h3>'+esc(d.heading)+'</h3>'+detailViz(item)+(d.method?methodSteps(d.method):'');} /* '숫자로 보기'는 뺌, 계산 방법은 맨 아래에 붙음 (Hans 12-23) */
  /* 상세보기 패널: 하나를 만들어 두고 카드마다 내용 · 강조 색만 바꿔 씀. Esc · 바탕 누르기 · ✕로 닫고, 연 버튼으로 초점을 돌려줌 */
  var dw=document.createElement('div');dw.className='dw';dw.hidden=true;dw.innerHTML='<div class="dw-bg" data-close></div><aside class="dw-p" role="dialog" aria-modal="true" aria-label="상세보기"><button class="dw-x" type="button" data-close aria-label="닫기"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><div class="dw-c dv"></div></aside>';document.body.appendChild(dw);
  var dwFrom=null,dwT=0,dwL=null;
  function openDetail(card,btn){clearTimeout(dwT);dwFrom=btn;var it=data[+card.dataset.i];var dc=dw.querySelector('.dw-c');dc.classList.remove('in');dc.innerHTML=back(it);dc.scrollTop=0;dw.querySelector('.dw-p').style.setProperty('--vz',card.style.getPropertyValue('--vz')||'#4A86FF');dw.hidden=false;document.documentElement.style.overflow='hidden';dwL=IB.layer(dw,closeDetail);if(btn)btn.setAttribute('aria-expanded','true');requestAnimationFrame(function(){requestAnimationFrame(function(){dw.classList.add('open');document.documentElement.classList.add('dw-up');dc.scrollTop=0;dc.classList.add('in');if(IB.viz&&IB.viz.mount)IB.viz.mount(dc);});});dw.querySelector('.dw-x').focus({preventScroll:true});}
  function closeDetail(){if(dw.hidden)return;if(dwL){var l=dwL;dwL=null;l.close();}dw.classList.remove('open');document.documentElement.classList.remove('dw-up');document.documentElement.style.overflow='';if(dwFrom){dwFrom.setAttribute('aria-expanded','false');dwFrom.focus({preventScroll:true});}dwT=setTimeout(function(){dw.hidden=true;},matchMedia('(prefers-reduced-motion: reduce)').matches?0:440);}
  /* 모바일 상세보기 아래로 쓸어 닫기 (Hans 12-24): 내용이 맨 위일 때 아래로 끌면 손가락을 따라 내려가고, 110px 넘게 · 빠르게 내리면 닫힘, 아니면 제자리로 */
  (function(){
    var pn=dw.querySelector('.dw-p'),dc=dw.querySelector('.dw-c'),root=document.documentElement,sh=document.querySelector('.shell'),d0=null,dy=0,live=false;
    var st=function(){return root.classList.contains('st-on');};
    pn.addEventListener('touchstart',function(e){if(!st()||e.touches.length!==1||!dw.classList.contains('open'))return;d0={x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now(),top:dc.scrollTop<=0||!dc.contains(e.target)};dy=0;live=false;},{passive:true});
    pn.addEventListener('touchmove',function(e){if(!d0)return;var x=e.touches[0].clientX-d0.x,y=e.touches[0].clientY-d0.y;
      if(!live){if(Math.abs(x)<8&&Math.abs(y)<8)return;if(d0.top&&y>0&&y>=1.5*Math.abs(x)){live=true;pn.classList.add('drag');root.classList.add('dw-drag');}else{d0=null;return;}}
      e.preventDefault();dy=Math.max(0,y);var h=innerHeight;pn.style.transform='translateY('+dy+'px)';if(sh)sh.style.transform='translateY('+(dy-h)+'px)';},{passive:false});
    var end=function(){if(!d0)return;var fast=dy>50&&Date.now()-d0.t<300,go=live&&(dy>110||fast);d0=null;if(!live)return;live=false;
      pn.classList.remove('drag');root.classList.remove('dw-drag');void pn.offsetWidth;pn.style.transform='';if(sh)sh.style.transform='';if(go)closeDetail();};
    pn.addEventListener('touchend',end,{passive:true});pn.addEventListener('touchcancel',end,{passive:true});
  })();
  dw.addEventListener('click',function(e){if(e.target.closest('[data-close]'))closeDetail();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!dw.hidden)closeDetail();
    /* 상세보기 안에서만 Tab이 돎 (점검 A-01) */
    if(e.key==='Tab'&&!dw.hidden){var f=[].filter.call(dw.querySelectorAll('button,a[href],[tabindex]:not([tabindex="-1"])'),function(x){return !x.disabled&&x.offsetParent!==null;});if(!f.length)return;var a=f[0],z=f[f.length-1];
      if(e.shiftKey&&(document.activeElement===a||!dw.contains(document.activeElement))){z.focus();e.preventDefault();}else if(!e.shiftKey&&(document.activeElement===z||!dw.contains(document.activeElement))){a.focus();e.preventDefault();}}});
  track.addEventListener('click',function(e){var fb=e.target.closest('[data-flip]');if(fb){openDetail(fb.closest('.card'),fb);return;}var sv=e.target.closest('.save');
    /* 카드 아무 곳이나 누르면 상세보기(버튼 · 링크 · 입력, 글자를 끌어 고른 경우는 빼고) */
    if(!sv){var cd=e.target.closest('.card[data-kind]');if(cd&&!e.target.closest('button,a,input,select,textarea,label,summary')&&!(getSelection&&String(getSelection()).length)){var b2=cd.querySelector('[data-flip]');if(b2)openDetail(cd,b2);}return;}var card=e.target.closest('.card');
    // 사진 저장: 카드 앞면을 PNG로 (capture.js). 기울기·뒷면은 빼고 저장
    sv.disabled=true;var t0=sv.textContent;sv.textContent='저장 중…';
    IB.snap(card,{width:340,pad:30,bg:'#141414',filename:'ibangmwoya-stat-'+(+card.dataset.i+1),title:'이방뭐야 통계'}).then(function(r){if(r==='saved')IB.toast('사진을 저장했어요');}).catch(function(){IB.toast('이 브라우저에서는 사진 저장이 안 돼요. 화면을 캡처해 주세요.');}).then(function(){sv.disabled=false;sv.textContent=t0;});
  });
  var adRoom=document.getElementById('adRoom'),adPopSlot=document.getElementById('adPopSlot'),adPop=document.getElementById('adPop');
  adSlots=(shared?[]:[adRoom]).concat([].slice.call(track.querySelectorAll('.ad'))).concat(shared?[]:[adPopSlot]).filter(Boolean);
  adPlacements=monetization.placements(adSlots,bottomAd);
  adRoomShow=function(){var i=adSlots.indexOf(adRoom);if(i>=0&&adPlacements.cards[i])adRoom.hidden=false;};
  /* 우리 방 전체로 들어갈 때 한 번, 닫을 수 있는 광고 창 (Hans 12-24). 운영 화면에서는 광고가 실제로 채워졌을 때만 뜸 */
  var popKey='ibang-adpop:'+key+':'+(session||''),popOpen=function(){if(!adPop||adPop.classList.contains('on'))return;try{if(sessionStorage.getItem(popKey))return;sessionStorage.setItem(popKey,'1');}catch(e){}adPop.classList.add('on');var x=document.getElementById('adPopX');if(x)x.focus({preventScroll:true});};
  adFill.adPopSlot=function(){if(feedOn)popOpen();else adPop._want=true;};
  if(adPop){document.getElementById('adPopX').addEventListener('click',function(){adPop.classList.remove('on');});adPop.addEventListener('click',function(e){if(e.target===adPop)adPop.classList.remove('on');});}
  feedPop=function(){if(!adPop||shared)return;if(adPreview){if(/[?&]ads=preview(&|$)/.test(location.search))popOpen();return;} /* 자리 확인(?ads=preview)에서만 미리 띄움 */else{if(adPop._want)popOpen();if(monetization.request&&adPopSlot&&!adPopSlot.hidden)monetization.request(adPopSlot);}};
  if(adPreview){
    /* 자리 확인용 화면: 광고가 안 붙는 칸도 자리만 보여 줌 */
    adSlots.forEach((el,i)=>{if(!adPlacements.cards[i]){el.classList.add('ad-ph');el.innerHTML='<span>광고</span>';adPlacements.cards[i]=true;}});
    if(!adPlacements.bottom){bottomAd.classList.add('ad-ph');bottomAd.innerHTML='<span>광고</span>';adPlacements.bottom=true;}
  }else if(adWatch){
    watchAds(adSlots.concat(bottomAd));
    /* 모바일(한 장씩 넘기는 통계): 다음 광고 장은 두 장 앞에서 미리 요청 */
    adAhead=function(){if(!track.classList.contains('story')||!monetization.request)return;var edge=track.scrollLeft+track.clientWidth*3;[].forEach.call(track.querySelectorAll('.ad'),function(el){if(!el.hidden&&el.closest('section')&&el.closest('section').offsetLeft<edge)monetization.request(el);});};
    track.addEventListener('scroll',adAhead,{passive:true});adAhead();
    /* 광고 스크립트가 막히면(차단 프로그램 등) 어느 칸도 채워지지 않음: 한꺼번에 접음 */
    document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&/adsbygoogle/.test(t.src||''))adSlots.concat(bottomAd,adLoad).forEach(function(el){if(el)adEmpty(el,true);});},true);
  }
  if(!document.getElementById('roomScreen').hidden)adRoomShow();
  /* 등장 애니메이션: 화면에 들어온 카드에 .in, 큰 숫자는 0부터 올라감 */
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(el){
    var node=null,walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    while(walk.nextNode()){if(/\d/.test(walk.currentNode.nodeValue)){node=walk.currentNode;break;}}
    if(!node)return;
    var full=node.nodeValue,m=/(\d[\d,]*)(\.\d+)?/.exec(full);if(!m)return;
    if(el.classList.contains('big-date')||/\d{4}\.\s*\d/.test(full))return; /* 날짜는 세지 않음 (2,014. 3. 1. 처럼 보이지 않게) */
    var target=parseFloat((m[1]+(m[2]||'')).replace(/,/g,'')),dec=m[2]?m[2].length-1:0,comma=m[1].indexOf(',')>=0,t0=null,D=1100;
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
  /* 스크롤하는 동안 마우스 올림 끄기 (멈추고 150ms 뒤 다시) */
  (function(){var h=document.documentElement,t=0;addEventListener('scroll',function(){if(!t)h.classList.add('scrolling');clearTimeout(t);t=setTimeout(function(){t=0;h.classList.remove('scrolling');},150);},{passive:true});})();
  if(still||!window.IntersectionObserver)cardEls.forEach(reveal);
  else{var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){io.unobserve(e.target);reveal(e.target);}});},{threshold:0,rootMargin:'0px 0px -12% 0px'});cardEls.forEach(function(c){io.observe(c);});} /* 화면에 닿기 조금 전에 등장: 목록이 끝난 것처럼 보이지 않게 */

  rendered=true;ready();

})();

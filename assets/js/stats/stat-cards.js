/* 통계 카드 한 장(앞면)의 HTML. 통계 페이지와 메인 첫 화면이 같이 씀.
   IB.statCards.html(카드 데이터, 순서 번호, 사람 수) · 숫자 모양 함수는 IB.statCards.fmt */
(function () {
  'use strict';
  var IB = window.IB, esc = function (s) { return IB.esc(s); }, N = 0;
  var m2=m=>m>=1000?(m/1000).toFixed(2)+'km':m.toFixed(2)+'m',fmt=n=>Math.round(n).toLocaleString('ko-KR'),pct=n=>Number(n).toFixed(1)+'%',dur=n=>[Math.floor(n/1440)?Math.floor(n/1440)+'일':'',Math.floor(n%1440/60)?Math.floor(n%1440/60)+'시간':'',n%60?n%60+'분':''].filter(Boolean).join(' ')||'0분';
  var COL=['#EE66A6','#1C1C1C','#1C1C1C','#E8693A','#1C1C1C','#FFE45C','#B8C4FF','#1C1C1C','#5CD6A0','#1C1C1C','#FFEEDB','#1C1C1C']; /* 이방뭐야 파랑은 카드 색에서 뺌(강조가 겹쳐 보여서) → 민트 */
  /* PC 벤토: 넓은 것(2칸) · 긴 것(2줄) */
  var SIZE={peakPeriod:'w2',hours:'w2',continuous:'w2',memes:'w2',mood:'w2',styleMatch:'w2',initiative:'w2',total:'tall'}; /* 정산은 한 칸(Hans 12-23). 시작 · 말풍선은 늘 세로로 긴 카드(tall) */ /* 가로 2칸만 종류로. 높이는 내용으로(조적식) */
  function card(n,inner,kind,foot){
    /* 카드는 모두 어두운 바탕 · 카드 색은 테두리(바탕과 사이를 띄운 선). 검정 칸 카드는 옅은 미색 테두리 */
    /* 기본 강조 색은 이방뭐야 파랑(회색 테두리 카드). 색 테두리 카드는 그 색이 '고른 강조 색'으로 카드 곳곳에 쓰임(.cc). 테두리 색에는 파랑이 없음 */
    var i=n%COL.length,dark=true,grey=COL[i]==='#1C1C1C',oc=grey?'rgba(244,241,234,.26)':COL[i],hl=grey?'#4A86FF':COL[i];
    var save=''; /* 사진 저장 버튼은 뺌 (Hans 12-22). 상세보기가 오른쪽 위 */
    return ('<article class="card'+(dark?' dk':'')+(grey?'':' cc')+(SIZE[kind]?' '+SIZE[kind]:'')+'" data-i="'+n+'" data-kind="'+kind+'" style="--paper:#1C1C1C;--ink:#F4F1EA;--oc:'+oc+';--vz:'+hl+';background:#1C1C1C;color:#F4F1EA" aria-roledescription="카드"><div class="cf">'+save+inner+''+(foot!=null?foot:'<button class="flip-btn" type="button" data-flip="'+n+'" aria-expanded="false">상세보기</button>')+'</div></article>');
  }
  /* 비유는 진짜 숫자 아래 작은 강조 글씨로 (Hans 12-24) */
  var meta=t=>'<p class="meta">'+esc(t)+'</p>';
  var mins=m=>m<1?'1분 안':m<60?Math.round(m)+'분':(Math.floor(m/60)+'시간'+(Math.round(m%60)?' '+Math.round(m%60)+'분':'')),one2=n=>(Math.round(n*10)/10).toLocaleString('ko-KR');
  var title=v=>'<div class="k">'+esc(v)+'</div>',big=v=>'<div class="big">'+esc(v)+'</div>',p=v=>'<p>'+esc(v)+'</p>';
  // Private excerpts only when explicitly revealed. Never included in saved cards.

  var V=null,bars=rows=>V.bars(rows);
  /* 따라온 ㅋ: 드립 뒤 다른 사람 메시지의 ㅋ 글자 수 (화면에 받은 인용 안에서만 셈) */
  var kkAfter=c=>c.kk!=null?c.kk:(c.messages||[]).slice(1).filter(m=>m.who!==c.name).reduce((a,m)=>a+((m.text||'').match(/ㅋ/g)||[]).length,0);
  /* 답장 속도: 평균값(예전에 저장한 결과는 중앙값) */
  var avg=x=>x.mean!=null?x.mean:x.median;
  /* 주도권 지수 (Hans 12-23): 연 대화 중 답장을 받은 것(베이즈 보정: 대화를 적게 연 사람은 방 평균 쪽으로) + 끝낸 대화 0.35배를 더해 방 전체 100으로 나눔 */
  IB.initiativeIndex=function(ps){var tO=ps.reduce((a,x)=>a+x.opens,0)||1,avgA=ps.reduce((a,x)=>a+x.answered*x.opens,0)/tO,K=8;
    var sc=ps.map(x=>{var ans=(x.answered*x.opens+avgA*K)/(x.opens+K);return x.opens*ans/100+0.35*x.closes;}),T=sc.reduce((a,b)=>a+b,0)||1;
    return ps.map((x,i)=>({name:x.name,index:sc[i]/T*100,ans:(x.answered*x.opens+avgA*K)/(x.opens+K)})).sort((a,b)=>b.index-a.index);};
  /* 우리 방의 순위 (Hans 12-23, 만든 분포): 단톡방 1년 글자 수가 평균 8만 자 · 표준편차 3.5만 자인 정규분포라고 가정 */
  IB.roomRankFrom=function(total){var mu=80000,sd=35000,z=(total-mu)/sd,erf=x=>{var t=1/(1+.3275911*Math.abs(x)),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x);return x>=0?y:-y;};
    var top=Math.max(.1,Math.min(99.9,(1-.5*(1+erf(z/Math.SQRT2)))*100));return {kind:'roomRank',total:total,topPercent:Math.round(top*10)/10,mu:mu,sd:sd,z:z};};
  function render(c){
    switch(c.kind){
      case 'opening':if(c.messages)c.messages=c.messages.filter((m,k,A)=>!k||!(m.who===A[k-1].who&&m.at===A[k-1].at&&m.text===A[k-1].text&&m.media===A[k-1].media)); /* 예전에 저장한 첫 메시지의 중복도 거름 */
        return title('우리 방, 언제부터?')+big('D+'+fmt(c.dplus))+p('최초 확인 기록 '+c.day+' · '+c.asOf+' 기준')+
        (c.firstName?p('첫 메시지 · '+c.firstName):''); /* 인용은 상세보기에서만 (Hans 12-24) */
      case 'peakPeriod':return c.period==='month'?title('제일 시끄러웠던 달')+big(c.label)+p(fmt(c.chars)+'자 · 전체 글자 수의 '+pct(c.share)):title('제일 시끄러웠던 날')+'<div class="big big-date">'+esc(c.label)+'</div>'+p((c.weekday?c.weekday+'요일 · ':'')+fmt(c.chars)+'자 · 전체 글자 수의 '+pct(c.share))+(c.monthLabel?p('가장 활발한 달은 '+c.monthLabel+' ('+fmt(c.monthChars)+'자)'):'');
      case 'total':return title('1년 동안 보낸 메시지')+big(fmt(c.total)+'개')+meta('한 줄씩 위로 쌓으면 약 '+m2(c.total*0.0091))+p(c.people+'명이 보낸 2026년 메시지 전체');
      case 'roomName':return title('우리 방의 이름')+'<div class="big rn-name">'+esc(c.name)+'</div>'+p(c.people+'명이 만든 2026년의 방')+((c.traits||[]).filter(t=>t.times>=1&&t.name!==c.name.split(' ')[0]&&c.name.indexOf(t.name)<0).slice(0,3).map(t=>'<p class="rn-alt">'+esc(t.name)+' <b>×'+t.times+'</b></p>').join(''))+(c.tags.length?'<div class="rn-tags">'+c.tags.map(t=>'<span><small>'+esc(t.label)+'</small>'+esc(t.value)+'</span>').join('<i aria-hidden="true"></i>')+'</div>':'');
      case 'chars':return title('1년 동안 쓴 글자')+big(fmt(c.total)+'자')+meta('한 줄로 이으면 '+m2(c.total*0.01)+' · 운동장 '+one2(c.total*0.01/400)+'바퀴');
      case 'laugh':return title('1년 동안 친 ㅋ')+big(fmt(c.total)+'개')+meta('ㅋ를 한 줄로 이으면 '+(c.total*0.012).toFixed(1)+'m');
      case 'photos':return title('올린 사진')+big(fmt(c.total)+'장');
      case 'talker':return title('제일 말 많은 사람')+big(c.top[0].name)+p(fmt(c.top[0].chars)+'자 · '+pct(c.top[0].share))+V.pie(c.top.map(x=>({label:x.name,v:x.chars})),{label:'사람마다 글자 수 비율'});
      case 'hours':{if(!c.week)return title('우리가 떠드는 시간')+big(String(c.peakHour).padStart(2,'0')+'시');
        const pk=c.peak||{weekday:0,hour:c.peakHour,count:0},W=['일','월','화','수','목','금','토'];
        return title('우리가 떠드는 요일 · 시간')+'<div class="big big-date">'+W[pk.weekday]+'요일 '+pk.hour+'시</div>'+V.heat(c.week,{peak:[pk.weekday,pk.hour]})+p('가장 뜨거운 시간 · '+fmt(pk.count)+'개');}
      case 'burst':return title('채팅이 폭주한 10분')+big(fmt(c.count)+'개')+p(c.label+'부터 10분 이내')+(c.messages&&c.messages.length&&IB.chat?'<div class="op-chat bu-chat">'+IB.chat(c.messages.slice(0,4),{compact:true,noDays:true})+'</div>':'');
      case 'drip':return title('올해 제일 웃겼던 한마디')+'<div class="big"><span class="big-label">따라온 ㅋ</span>'+fmt(kkAfter(c))+'개</div>'+p(c.name+'의 메시지 · '+c.label)+(c.messages&&c.messages.length&&IB.chat?'<div class="op-chat dr-chat">'+IB.chat(c.messages,{compact:true,noDays:true})+'</div>':'');
      case 'photoDay':return title('우리 방의 사진이 가장 많았던 날')+big(fmt(c.total)+'장')+p(c.label+' · 전체 사진의 '+pct(c.share));
      case 'percentile':return title('다른 방과 비교한 메시지 수')+big(pct(c.topPercent));
      case 'continuous':{const bat=Math.round(c.minutes/60*15);return title('쉬지 않고 제일 길게 떠든 날')+'<div class="big big-duration">'+esc(dur(c.minutes))+'</div>'+p(c.startLabel)+p(fmt(c.count)+'개 메시지 · '+c.memberCount+'명')+'<div class="bat" role="img" aria-label="배터리 약 '+bat+'%p 소모"><span class="bat-b"><i style="--v:'+Math.max(0,100-Math.min(100,bat))+'%"></i></span><b>배터리 약 '+fmt(bat)+'%p 소모</b></div>';}
      case 'word':return title('입에 붙은 말')+(c.word?big('“'+c.word+'”')+p(fmt(c.count)+'회'):big(fmt(c.count)+'회'))+(c.words&&c.words.length?'<ol class="rec rec-b">'+c.words.slice(0,6).map((w,_,A)=>{const mx=Math.max(...A.slice(0,6).map(x=>x.count))||1;return '<li style="--v:'+Math.max(3,Math.round(w.count/mx*100))+'%"><b>'+esc(w.word)+'</b><span>'+esc(w.name)+'의 단골</span><em>'+fmt(w.count)+'회</em><i class="rb" aria-hidden="true"></i></li>';}).join('')+'</ol>' /* 사람마다 단골 단어 + 횟수 막대 */:'');
      case 'replySpeed':{const ps=c.people.slice().sort((a,b)=>avg(a)-avg(b)),slow=Math.max(...ps.map(avg))||1;return title('답장 빠른 순서')+big(ps[0].name)+p('답장까지 평균 '+mins(avg(ps[0])))+bars(ps.map(x=>({name:x.name,label:'평균 '+mins(avg(x)),share:Math.max(6,100*(slow-avg(x)+1)/(slow+1))})));}
      case 'personRank':return title('다른 단톡방 사람들과 비교하면')+big(c.people[0].name)+p('상위 '+c.people[0].topPercent+'% · 하루 평균 '+one2(c.people[0].perDay)+'개')+bars(c.people.map(x=>({name:x.name,label:'상위 '+x.topPercent+'%',share:Math.max(4,100-x.topPercent)})));
      case 'initiative':{const ps=c.people,mx=Math.max(1,...ps.map(x=>Math.max(x.opens,x.closes)));return title('대화를 먼저 거는 사람')+big(ps[0].name)+p('대화를 가장 많이 여는 사람 · '+fmt(ps[0].opens)+'번')+
        V.treemap(ps.map(x=>({label:x.name,v:x.opens})),{label:'대화를 연 횟수 점유율'});} /* 점유율 트리맵 (Hans 12-24). 끝낸 횟수 · 답장은 상세보기 */
      case 'milestone':{const nx=c.next,top=c.top,man=v=>{const m=v/10000;return (m>=100?Math.round(m):Math.round(m*10)/10).toLocaleString('ko-KR')+'만 자';};
        /* 책 순위표: 책들(짧은 것부터) 사이에 우리 방이 끼어 들어감. 넘은 책은 ✓, 훨씬 긴 책은 막대를 물결로 자름 */
        const rows=c.books.map(b=>({name:b.name,v:b.chars,label:man(b.chars),done:b.done}));rows.splice(rows.filter(r=>r.v<=c.total).length,0,{name:'우리 방',v:c.total,label:man(c.total),us:true});
        return title('책으로 치면 몇 권?')+big(man(c.total))+(top?meta(top.name+' '+top.times+'권 분량'):'')+
        p(nx?nx.name+'까지 '+Math.max(0,Math.round((100-nx.progress)*10)/10)+'% 남음'+(c.eta?' · 이 속도면 '+c.eta.y+'년 '+c.eta.mo+'월':''):'준비한 책을 모두 넘었어요')+
        V.books(c.books.slice(0,Math.max(3,c.books.filter(b=>b.done).length+2)),c.total,{next:nx&&nx.name,h:132,label:'책 분량과 우리 방 글자 수'});} /* 책장: 넘은 책은 꽉 차고, 다음 책은 차오르는 중 (Hans 12-23: 순위표보다 바로 읽히게) */
      case 'memes':{const M=c.memes,ch=c.chart;
        /* 유행어마다 주별 사용 횟수 선. 가장 큰 유행어는 굵게, 전성기에 이름 */
        const svg=ch&&M[0].weekly?V.line(M.map((m,k)=>({name:m.word,v:m.weekly,on:!k})),{min:0,h:150,tags:'peak',x:ch.ticks.map(t=>({i:t.i,label:t.label})),label:'유행어별 주간 사용 횟수'}):'';
        return title('우리끼리 유행어')+big('\u201c'+M[0].word+'\u201d')+p('처음 쓴 사람 '+M[0].starter+' · '+M[0].users+'명이 '+fmt(M[0].count)+'번')+(M[0].variants&&M[0].variants.length?p('같은 말: '+M[0].variants.join(' · ')):'')+svg+
          '<div class="mm">'+M.map(m=>'<div class="mm-r"><b><i aria-hidden="true"></i>'+esc(m.word)+'</b><span>'+m.born.mo+'/'+m.born.da+' 탄생 · '+m.peak+'월 전성기 · '+m.last.mo+'/'+m.last.da+' 마지막 · '+m.users+'명 '+fmt(m.count)+'번</span></div>').join('')+'</div>';}
      case 'styleMatch':{const pr=c.pairs[0],Q=c.unit==='quarter',L=Q?['1분기','2분기','3분기','4분기']:['1','2','3','4','5','6','7','8','9','10','11','12'],hot=new Set([pr.a,pr.b]);
        const mp=c.map&&c.map.people.length?V.map(c.map.people.map(q=>({name:q.name,pts:q.pts,on:hot.has(q.name)})),{label:'사람마다 기간별 말투 위치'}):'';
        return title('말투가 닮은 두 사람')+big(pr.a+' · '+pr.b)+p('지금 말투가 '+pr.last+'% 닮았어요'+(pr.rise>=5?' · 처음 '+pr.first+'%':''))+(c.rising&&!(hot.has(c.rising.a)&&hot.has(c.rising.b))?p('가장 많이 닮아진 짝 · '+c.rising.a+' · '+c.rising.b+' '+c.rising.first+'% → '+c.rising.last+'%'):'')+mp;} /* 기간마다 닮은 정도 막대는 카드에서 뺌(상세보기에만, Hans 12-24) */
      case 'mood':{const ln=c.line,mx=Math.max(...ln.filter(v=>v!=null).map(Math.abs),.5);
        return title('달마다 우리 기분')+'<div class="big big-date">'+c.best+'월이 가장 즐거웠어요</div>'+V.line([{name:'기분',v:ln,on:true}],{min:-mx,max:mx,zero:0,area:true,h:132,side:['😊','😢'],marks:[{i:c.worst-1,cls:'lo'}],focus:{i:c.best-1,top:'최고',value:c.best+'월',bottom:'😊'},x:[1,3,5,7,9,11].map(m=>({i:m-1,label:m+'월'})),label:'달마다 기분'})+p(c.worst+'월이 가장 힘들었어요'+(c.why?' · '+c.why:''));}
      case 'meetups':{const mx=Math.max(1,...c.byMonth);return title('우리가 만난 횟수')+big('약 '+fmt(c.count)+'번')+V.cols(c.byMonth.map((v,i)=>({label:i+1,v,title:(i+1)+'월 '+v+'번'})),{units:true,h:Math.max(30,mx*15),label:'달마다 만난 횟수'})+(c.longestGap?p('가장 오래 못 만난 기간 '+fmt(c.longestGap)+'일'):'');}
      case 'longest':return title('우리 방의 가장 긴 말풍선')+big(fmt(c.v)+'자')+p(c.name+' · '+c.label);
      /* 맨 위는 '어벤져스: 엔드게임 몇 편', 정확한 시간은 작게 (Hans 12-22) */
      case 'silence':{const mv=Math.round((c.minutes||0)/181*10)/10;return title('아무도 말 안 한 가장 긴 시간')+'<div class="big big-duration">'+esc(dur(c.minutes))+'</div>'+meta('어벤져스: 엔드게임 약 '+mv.toLocaleString('ko-KR')+'편')+'<p class="est">'+esc((c.startLabel||'')+' ~ '+(c.endLabel||c.label))+'</p>';}
      case 'settlement':return c.cur==='円'?title('1년 동안 정산한 돈')+big(fmt(c.amount)+'円')+meta('라멘 '+fmt(c.units)+'그릇'):title('1년 동안 정산한 돈')+big(fmt(c.amount)+'원')+meta('뿌링클 순살 '+fmt(c.units)+'개');
      case 'english':return title('영어 제일 많이 쓴 사람')+big(c.name)+p(fmt(c.letters)+'개 영문자 · '+pct(c.share))+V.pie((c.people&&c.people.length?c.people:[{name:c.name,v:c.letters}]).map(x=>({label:x.name,v:x.v})),{label:'사람마다 영문자 비율'});
      case 'roomRank':return title('다른 단톡방과 비교하면')+big('상위 '+c.topPercent+'%')+p('1년 글자 수 '+fmt(c.total)+'자 · 단톡방 100곳 중 '+Math.max(1,Math.round(c.topPercent))+'등쯤')+V.bell(c.topPercent,{h:118});
      case 'tagged':return title('제일 많이 불린 사람')+big(c.name)+p(fmt(c.count)+'회');
      default:return '';
    }
  }
  /* 한 줄 코멘트(stat-quips.js): 주장 한 줄 + 작은 근거 줄. 인용이 든 줄은 사진 저장에서 빠짐 */
  /* 한 줄 평이 없는 카드에도 한 줄 (Hans 12-23: 모든 카드에 한 줄). 이 카드가 가진 숫자만 써서. 인용 낱말이 든 줄은 local(사진 저장에서 빠짐) */
  /* 한 줄 평이 없는 카드의 한 줄 (Hans 12-24): 숫자를 다시 읽지 말고 '아 이거 우리 방 얘기네' 싶게.
     이름 · 관계 · 버릇을 짚는 말로. 같은 카드라도 방마다 다른 문장(이름으로 고름). 인용 낱말이 든 줄은 local(사진 저장에서 빠짐) */
  /* 일본어 화면의 한 줄 (Hans 12-24): 직역 말고 일본어로 새로 씀. 고르는 방식(pk)은 한국어와 같음 */
  function fallbackJA(c){
    const W='日月火水木金土',pk=(list,key)=>{let h=0;key=String(key||'');for(let i=0;i<key.length;i++)h=(h*31+key.charCodeAt(i))>>>0;return list[h%list.length];};
    const by0=x=>x&&x[0]&&x[0].name,avg=p=>p.mean!=null?p.mean:p.median;
    switch(c.kind){
      case 'opening':{const f=c.firstTalk&&c.firstTalk.k,n=c.firstName;const L={greet:'ぎこちないあいさつから始まったトークが、今ではこのとおり。',plan:'予定をひとつ決めるために作ったトークが、ここまで来ました。',study:'課題のために集まったのに、課題より長続きしてます。',work:'仕事の話で始まったのに、今は仕事以外の話ばかり。',
        food:'最初の会話から食べ物の話。このトークは最初からこうでした。',game:'ゲームを一戦やるために集まったトークでした。',travel:'旅行の計画から始まったトーク。で、旅行は行けた？',money:'いきなり割り勘の話から。最初からクリーンなトーク。',alcohol:'「飲もう」のひとことで始まったトーク。',
        link:'リンクひとつから始まったトーク。',photo:'言葉より写真が先だったトーク。',laugh:'初日から笑いっぱなしのトーク。'};
        return L[f]||(n?pk([n+'が口を開いたあの日、まさかこうなるとは誰も思わなかった。','始まりは'+n+'。そこから先は、みんなご存じのとおり。'],n):'今まで誰も抜けなかった。それがこのトークです。');}
      case 'peakPeriod':return pk(['あの日なにがあったか、みんな覚えてるよね？','あの日だけは、みんなやることを後回しにしてた。','あの日トークを見逃した人は、次の日ずっとさかのぼってた。'],c.label);
      case 'burst':{const w=by0(c.by);return w?pk(['あの10分、火をつけたのは'+w+'。',w+'さえ止まっていれば、静かに終わってたはず。'],w):'あの10分、みんなスマホしか見てなかった。';}
      case 'continuous':{const m=c.members&&c.members[0];return m?pk(['あの日いちばんノッてたのは'+m+'。',m+'が寝ていたら、とっくに終わってた会話。'],m):'あの日は誰も先に寝なかった。';}
      case 'meetups':return pk(['会って帰ってきても、トークは止まらない。','顔を合わせたあとも、またしゃべる仲。','会う日は、まずトークが騒がしくなる。'],String(c.count));
      case 'silence':return c.name?pk(['その沈黙を破ったのは'+c.name+'。',c.name+'がいなかったら、もっと長引いてたはず。'],c.name):'みんなどこに行ってたのか、誰も聞かなかった。';
      case 'total':return pk(['このトークに静かな日はなかった。','通知をオフにしてる人、絶対いるはず。'],String(c.total));
      case 'chars':return pk(['誰がいちばん書いたかは、あえて言わないでおきます。','親指がいちばん働いた1年。'],String(c.total));
      case 'milestone':return pk(['このままいけば、このトークで本が1冊出せそう。','たくさん書いたのに、残ったのは「笑」ばかり。'],String(c.total));
      case 'laugh':{const w=by0(c.by);return w?pk(['笑い担当は断然'+w+'。',w+'が笑えば、とりあえずみんなも笑う。'],w):'このトークでは、たいていのことが笑いになる。';}
      case 'photos':return pk(['アルバムの整理は、たぶん誰もしてない。','写真を上げる人は、いつも決まってる。'],String(c.total));
      case 'settlement':return pk(['お金の話になると、急にみんな静かになる。','割り勘はいつも、同じ人の担当だった。'],String(c.amount));
      case 'talker':{const a=c.top&&c.top[0]&&c.top[0].name,b=c.top&&c.top[1]&&c.top[1].name;return a?(b?pk([b+'もかなりしゃべったけど、'+a+'には届かない。',a+'がいないと、このトークは半分静かになる。'],a):a+'がいないと、このトークは静かになる。'):'';}
      case 'personRank':{const a=c.people&&c.people[0]&&c.people[0].name;return a?pk(['トーク慣れした人でも、'+a+'にはかなわない。',a+'に追いつくのは、来年に期待するしかない。'],a):'';}
      case 'roomRank':return pk(['ほかのトークの人が見たらびっくりするはず。','ここまで来たら、静かなトークとはもう言えない。'],String(c.topPercent));
      case 'replySpeed':{const ps=c.people.slice().sort((a,b)=>avg(a)-avg(b)),f=ps[0]&&ps[0].name,z=ps.length>1&&ps[ps.length-1].name;return f?(z?pk(['急ぎの用は'+f+'に、'+z+'には心の余裕を。',f+'が既読スルーしたら、本当に忙しいということ。'],f):f+'の返信は、いつも早い。'):'';}
      case 'initiative':{const x=IB.initiativeIndex(c.people)[0];return x?pk([x.name+'が静かだと、トークも静か。','会話のスタートボタンは、いつも'+x.name+'。'],x.name):'';}
      case 'styleMatch':{const x=c.pairs[0],v=x?x.last||0:0;return !x?'':v>=70?pk([x.a+'と'+x.b+'、一緒にいすぎて話し方まで似てきた。','名前を隠したら、'+x.a+'か'+x.b+'か分からない。'],x.a+x.b):v>=40?pk([x.a+'と'+x.b+'、少しずつ話し方が似てきてる。','まだ見分けはつくけど、だんだん似てきた二人。'],x.a+x.b):pk(['これでもいちばん似てる二人。話し方はみんなバラバラ。',x.a+'と'+x.b+'、似てるのはまだ'+v+'%だけ。'],x.a+x.b);}
      case 'english':return c.name?pk([c.name+'の英語、みんなもう慣れっこ。','このトークの英語担当は'+c.name+'。'],c.name):'';
      case 'tagged':return c.name?pk(['このトークでいちばん忙しい名前、'+c.name+'。','なにかあると、みんなまず'+c.name+'を呼ぶ。'],c.name):'';
      case 'drip':return c.name?pk([c.name+'のこのひとこと、今でも思い出す。','このひとことには、みんな耐えられなかった。'],c.name):'';
      case 'hours':return c.peak?pk([W[c.peak.weekday]+'曜の夜になると、みんなヒマになるらしい。','この時間になると、みんな示し合わせたように集まる。'],String(c.peak.hour)):'';
      case 'mood':return pk([c.best+'月、みんななにかいいことあった？',c.best+'月のわたしたち、今より幸せそうだった。'],String(c.best));
      case 'word':return c.word?{line:pk(['もう「'+c.word+'」を聞くと、このトークを思い出す。','「'+c.word+'」がないと会話が成り立たない。'],c.word),local:true}:'';
      case 'memes':return c.memes&&c.memes[0]?{line:'「'+c.memes[0].word+'」、外で使っても誰にも通じない。',local:true}:'';
      default:return '';
    }
  }
  function fallbackQuip(c){
    if(IB.lang==='ja')return fallbackJA(c);
    const W=['일','월','화','수','목','금','토'],nm=x=>x||'누군가';
    const jo=(w,a,b)=>{const t=String(w||''),ch=t.slice(-1).charCodeAt(0);if(ch<0xAC00||ch>0xD7A3)return w+(/[んンmnlrkpt]$/i.test(t)?a:/[\u3040-\u30ff]$|[aeiouy]$/i.test(t)?b:a+'('+b+')');return w+((ch-0xAC00)%28?a:b);};
    const pk=(list,key)=>{let h=0;key=String(key||'');for(let i=0;i<key.length;i++)h=(h*31+key.charCodeAt(i))>>>0;return list[h%list.length];};
    const by0=x=>x&&x[0]&&x[0].name;
    switch(c.kind){
      case 'opening':{const f=c.firstTalk&&c.firstTalk.k,n=c.firstName;const L={greet:'어색한 인사로 시작한 방, 지금은 이렇게 됐어요.',plan:'약속 하나 잡으려고 만든 방이 여기까지 왔어요.',study:'과제 때문에 모였는데, 과제보다 오래 남았어요.',work:'일 얘기로 시작했는데, 지금은 일 얘기만 빼고 다 해요.',
        food:'첫 대화부터 먹는 얘기. 이 방은 처음부터 이랬어요.',game:'게임 한 판 하려고 모인 방이었어요.',travel:'여행 계획으로 시작한 방. 여행은 갔나요?',money:'시작부터 정산 얘기. 처음부터 투명한 방.',alcohol:'한잔하자는 말로 시작된 방.',
        link:'링크 하나로 시작된 방.',photo:'말보다 사진이 먼저였던 방.',laugh:'첫날부터 ㅋㅋ로 시작한 방.'};
        return L[f]||(n?pk([jo(n,'이','가')+' 말을 꺼낸 그날, 아무도 이렇게 될 줄 몰랐어요.','시작은 '+n+'. 그 뒤로는 다들 아는 대로예요.'],n):'그동안 나간 사람은 없었어요. 그게 이 방이에요.');}
      case 'peakPeriod':return pk(['그날 무슨 일 있었는지 다들 기억하죠?','그날만큼은 다들 할 일을 미뤘어요.','그날 단톡 안 본 사람은 다음 날 한참 올려 봤어요.'],c.label);
      case 'burst':{const w=by0(c.by);return w?pk(['그 10분, 불을 지핀 건 '+w+'.',w+'만 멈췄어도 조용히 끝났을 거예요.'],w):'그 10분은 다들 폰만 봤어요.';}
      case 'continuous':{const m=c.members&&c.members[0];return m?pk(['그날 제일 신났던 건 '+m+'.',jo(m,'이','가')+' 자러 갔으면 진작 끝났을 대화.'],m):'그날은 아무도 먼저 자러 가지 않았어요.';}
      case 'meetups':return pk(['만나고 와서도 단톡은 쉬지 않았어요.','얼굴 보고 와서 또 떠드는 사이.','만나는 날이면 단톡이 먼저 시끄러워져요.'],String(c.count));
      case 'silence':return c.name?pk(['그 침묵을 깬 건 '+c.name+'.',jo(c.name,'이','가')+' 아니었으면 더 길어졌을 거예요.'],c.name):'다들 어디 갔었는지는 아무도 안 물어봤어요.';
      case 'total':return pk(['이 방은 하루도 조용할 틈이 없었어요.','알림 꺼 둔 사람, 분명 있을 거예요.'],String(c.total));
      case 'chars':return pk(['누가 제일 많이 썼는지는 굳이 말 안 할게요.','엄지손가락이 제일 고생한 한 해.'],String(c.total));
      case 'milestone':return pk(['이대로면 우리 방이 책 한 권 내겠어요.','쓴 건 많은데 남은 건 ㅋㅋㅋ뿐.'],String(c.total));
      case 'laugh':{const w=by0(c.by);return w?pk(['ㅋ 담당은 단연 '+w+'.',jo(w,'이','가')+' 웃으면 일단 다 같이 웃어요.'],w):'이 방에선 웬만하면 다 웃겨요.';}
      case 'photos':return pk(['앨범 정리는 아무도 안 했겠죠.','사진은 올리는 사람만 올려요.'],String(c.total));
      case 'settlement':return pk(['돈 얘기만 나오면 갑자기 다들 조용해져요.','정산은 늘 한 사람 몫이었어요.'],String(c.amount));
      case 'talker':{const a=c.top&&c.top[0]&&c.top[0].name,b=c.top&&c.top[1]&&c.top[1].name;return a?(b?pk([b+'도 많이 했는데, '+a+'에겐 못 미쳐요.',jo(a,'이','가')+' 없으면 이 방은 반쯤 조용해져요.'],a):jo(a,'이','가')+' 없으면 이 방은 조용해져요.'):'';}
      case 'personRank':{const a=c.people&&c.people[0]&&c.people[0].name;return a?pk(['단톡 좀 한다는 사람도 '+a+'만큼은 못 따라가요.',a+' 따라잡으려면 다들 내년을 기약해야 해요.'],a):'';}
      case 'roomRank':return pk(['다른 방 사람들이 보면 놀랄 거예요.','이 정도면 어디 가서 조용한 방이라고는 못 해요.'],String(c.topPercent));
      case 'replySpeed':{const ps=c.people.slice().sort((a,b)=>avg(a)-avg(b)),f=ps[0]&&ps[0].name,z=ps.length>1&&ps[ps.length-1].name;return f?(z?pk(['급한 일은 '+f+'에게, '+z+'에게는 마음의 여유를.',jo(f,'이','가')+' 읽씹하면 진짜 바쁜 거예요.'],f):jo(f,'이','가')+' 답장은 늘 빨라요.'):'';}
      case 'initiative':{const x=IB.initiativeIndex(c.people)[0];return x?pk([jo(x.name,'이','가')+' 조용하면 방도 조용해요.','대화 시작 버튼은 늘 '+x.name+'.'],x.name):'';}
      case 'styleMatch':{const x=c.pairs[0],v=x?x.last||0:0; /* 한 줄은 닮은 정도에 맞게 (Hans 12-25: 12%인데 '이름 가리면 몰라요'가 나옴) */return !x?'':v>=70?pk([x.a+' · '+x.b+', 붙어 있더니 말투까지 닮았어요.','이름 가리면 '+x.a+'인지 '+x.b+'인지 몰라요.'],x.a+x.b):v>=40?pk([x.a+' · '+x.b+', 조금씩 말투가 닮아 가는 중이에요.','아직은 구분되지만, 슬슬 닮아 가는 두 사람.'],x.a+x.b):pk(['이래 봬도 이 방에서 제일 닮은 둘. 말투는 다들 제각각이에요.',x.a+' · '+x.b+', 닮은 건 아직 '+v+'%뿐이에요.'],x.a+x.b);}
      case 'english':return c.name?pk([c.name+'의 영어, 다들 그러려니 해요.','이 방 영어는 '+c.name+' 담당.'],c.name):'';
      case 'tagged':return c.name?pk(['이 방에서 제일 바쁜 이름, '+c.name+'.','뭐만 하면 다들 '+c.name+'부터 찾아요.'],c.name):'';
      case 'drip':return c.name?pk([c.name+'의 이 한마디, 아직도 생각나요.','이 말에는 다들 참지 못했어요.'],c.name):'';
      case 'hours':return c.peak?pk([W[c.peak.weekday]+'요일 밤만 되면 다들 할 일이 없나 봐요.','이 시간엔 다들 약속이라도 한 것 같아요.'],String(c.peak.hour)):'';
      case 'mood':return pk([c.best+'월엔 다들 무슨 좋은 일이 있었던 걸까요?',c.best+'월의 우리, 지금보다 행복했어요.'],String(c.best));
      case 'word':return c.word?{line:pk(['이제 “'+c.word+'” 들으면 이 방 생각나요.','“'+c.word+'” 없으면 대화가 안 돼요.'],c.word),local:true}:'';
      case 'memes':return c.memes&&c.memes[0]?{line:'“'+c.memes[0].word+'”, 밖에서 쓰면 아무도 못 알아들어요.',local:true}:'';
      default:return '';
    }
  }
  /* 엔진 한 줄이 방 전체 얘기라 이 카드와 따로 노는 카드는 카드에 맞춘 한 줄을 먼저 (Hans 12-24) */
  var OWN={opening:1,drip:1,personRank:1,talker:1,replySpeed:1,styleMatch:1};
  function qOf(c){if(IB.lang==='ja'){var jq=c.quip&&c.quip.ja&&c.quip.ja.line?{line:c.quip.ja.line,local:c.quip.local}:null;if(jq&&!OWN[c.kind])return jq;var jf;try{jf=fallbackJA(c);}catch(e){jf='';}if(!jf&&jq)return jq;return !jf?null:typeof jf==='string'?{line:jf}:jf;}
    if(c.quip&&c.quip.line&&!OWN[c.kind])return c.quip;var f;try{f=fallbackQuip(c);}catch(e){f='';}if(!f&&c.quip&&c.quip.line)return c.quip;return !f?null:typeof f==='string'?{line:f}:f;}
  function quip(q){if(!q||!q.line)return '';return '<p class="lead qp"'+(q.local?' data-snap-hide':'')+'>'+esc(q.line)+'</p>';} /* 근거 숫자(q.ev)는 안 보임 (Hans 12-22) */
  // Explain every card from its measured, locally stored aggregate data.
  const withViz=(c,html)=>{const v=IB.statViz?IB.statViz(c,{people:N,chat:!!(c.messages&&c.messages.length)}):'';if(!v)return html;const k=html.lastIndexOf('<p class="lead"');return k<0?html+v:html.slice(0,k)+v+html.slice(k);};
  IB.statCards = {
    html: function (c, n, people) { N = people; V = IB.viz;
      /* 시작 카드: 한 줄 평 바로 아래에 인용이 붙고, 인용이 카드 끝까지 채움 (Hans 12-23) */
      if (c.kind === 'opening') { var h = withViz(c, render(c)), k = h.indexOf('<div class="op-chat">'); if (k >= 0) { var ch = h.slice(k), v = ch.indexOf('<div class="vz '), vz = ''; h = h.slice(0, k); if (v >= 0) { vz = ch.slice(v); ch = ch.slice(0, v); } return card(n, h + vz + quip(qOf(c)) + ch, c.kind); } }
      return card(n, withViz(c, render(c)) + quip(qOf(c)), c.kind); },
    /* 같은 상자 모양에 다른 내용(최고의 순간). foot = 오른쪽 아래 버튼 자리 */
    box: function (n, inner, kind, foot) { return card(n, inner, kind, foot); },
    /* 큰 숫자 · 제목 글자 크기를 칸에 맞춤 (Hans 12-22): CSS 크기에서 시작해 두 줄(최고의 순간 제목은 세 줄) 안에,
       단어가 가로로 넘치지 않게 줄임. 단어 중간에서는 안 끊음(keep-all). 칸 폭이 바뀌면 다시 부름 */
    fitBig: function (root) {
      /* 트리맵 칸: 이름이 칸보다 크면 글씨를 줄이고, 그래도 넘치면 글씨 없이 (Hans 12-24: 이름 잘림) */
      [].forEach.call((root || document).querySelectorAll('.vz-tm-c'), function (cl) {
        if (!cl.offsetParent) return; cl.classList.remove('fit-s', 'fit-x');
        var b = cl.querySelector('b'), over = function () { return b && (b.scrollWidth > cl.clientWidth - 8 || cl.scrollHeight > cl.clientHeight + 1); };
        if (over()) cl.classList.add('fit-s'); if (over()) { cl.classList.remove('fit-s'); cl.classList.add('fit-x'); }
      });
      [].forEach.call((root || document).querySelectorAll('.cf .big'), function (el) {
        if (!el.offsetParent && !el.getClientRects().length) return;
        el.style.fontSize = '';
        var max = parseFloat(getComputedStyle(el).fontSize), lines = el.classList.contains('mo-t') ? 3 : 2;
        /* 줄 수는 글자 줄 상자로 셈 (칸 높이는 카드마다 늘어날 수 있어서). 작은 이름표(.big-label)는 빼고 */
        var count = function () {
          var tops = {}, n = 0, w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t, r = document.createRange();
          while ((t = w.nextNode())) { if (t.parentNode.closest('.big-label') || !t.nodeValue.trim()) continue; r.selectNodeContents(t);
            [].forEach.call(r.getClientRects(), function (q) { var k = Math.round(q.top / 4); if (q.width > 1 && !tops[k] && !tops[k - 1] && !tops[k + 1]) { tops[k] = 1; n++; } }); }
          return n;
        };
        var ok = function (fs) { el.style.fontSize = fs + 'px'; return count() <= lines && el.scrollWidth <= el.clientWidth + 1; };
        if (ok(max)) { el.style.fontSize = ''; return; }
        var lo = Math.max(16, Math.round(max * .4)), hi = max;
        while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (ok(mid)) lo = mid; else hi = mid; }
        el.style.fontSize = lo + 'px';
      });
    },
    fmt: { m2: m2, fmt: fmt, pct: pct, dur: dur, mins: mins, one2: one2 }
  };
})();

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
        (c.messages&&c.messages.length&&IB.chat?'<div class="op-chat">'+IB.chat(c.messages.slice(0,5),{compact:true,noDays:true})+'</div>':p('첫 메시지 · '+(c.firstName||'')+(c.firstType==='text'?'':' · '+(c.firstType==='photo'?'미디어':'이모티콘'))));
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
        return title('말투가 닮은 두 사람')+big(pr.a+' · '+pr.b)+p('지금 말투가 '+pr.last+'% 닮았어요'+(pr.rise>=5?' · 처음 '+pr.first+'%':''))+(c.rising&&!(hot.has(c.rising.a)&&hot.has(c.rising.b))?p('가장 많이 닮아진 짝 · '+c.rising.a+' · '+c.rising.b+' '+c.rising.first+'% → '+c.rising.last+'%'):'')+mp+
          /* 굵은 두 사람이 닮은 정도: 기간마다 퍼센트 */
          '<div class="smt">'+esc(pr.a)+' · '+esc(pr.b)+' 닮은 정도</div>'+V.cols(pr.series.map((v,k)=>({label:L[k],v,text:v==null?'–':v,title:L[k]+(Q?'':'월')+' '+(v==null?'–':v+'%')})),{values:true,max:100,h:52,label:'기간마다 닮은 정도'});}
      case 'mood':{const ln=c.line,mx=Math.max(...ln.filter(v=>v!=null).map(Math.abs),.5);
        return title('달마다 우리 기분')+'<div class="big big-date">'+c.best+'월이 가장 즐거웠어요</div>'+V.line([{name:'기분',v:ln,on:true}],{min:-mx,max:mx,zero:0,area:true,h:132,side:['😊','😢'],marks:[{i:c.worst-1,cls:'lo'}],focus:{i:c.best-1,top:'최고',value:c.best+'월',bottom:'😊'},x:[1,3,5,7,9,11].map(m=>({i:m-1,label:m+'월'})),label:'달마다 기분'})+p(c.worst+'월이 가장 힘들었어요'+(c.why?' · '+c.why:''));}
      case 'meetups':{const mx=Math.max(1,...c.byMonth);return title('우리가 만난 횟수')+big('약 '+fmt(c.count)+'번')+V.cols(c.byMonth.map((v,i)=>({label:i+1,v,title:(i+1)+'월 '+v+'번'})),{units:true,h:Math.max(30,mx*15),label:'달마다 만난 횟수'})+(c.longestGap?p('가장 오래 못 만난 기간 '+fmt(c.longestGap)+'일'):'')+'<p class="est">평소보다 아주 긴 낮 공백으로 추정</p>';}
      case 'longest':return title('우리 방의 가장 긴 말풍선')+big(fmt(c.v)+'자')+p(c.name+' · '+c.label);
      /* 맨 위는 '어벤져스: 엔드게임 몇 편', 정확한 시간은 작게 (Hans 12-22) */
      case 'silence':{const mv=Math.round((c.minutes||0)/181*10)/10;return title('아무도 말 안 한 가장 긴 시간')+'<div class="big big-duration">'+esc(dur(c.minutes))+'</div>'+meta('어벤져스: 엔드게임 약 '+mv.toLocaleString('ko-KR')+'편')+'<p class="est">'+esc((c.startLabel||'')+' ~ '+(c.endLabel||c.label))+'</p>';}
      case 'settlement':return title('1년 동안 정산한 돈')+big(fmt(c.amount)+'원')+meta('뿌링클 순살 '+fmt(c.units)+'개')+'<p class="est">대화 속 금액으로 추정</p>';
      case 'english':return title('영어 제일 많이 쓴 사람')+big(c.name)+p(fmt(c.letters)+'개 영문자 · '+pct(c.share))+V.pie((c.people&&c.people.length?c.people:[{name:c.name,v:c.letters}]).map(x=>({label:x.name,v:x.v})),{label:'사람마다 영문자 비율'});
      case 'roomRank':return title('다른 단톡방과 비교하면')+big('상위 '+c.topPercent+'%')+p('1년 글자 수 '+fmt(c.total)+'자 · 단톡방 100곳 중 '+Math.max(1,Math.round(c.topPercent))+'등쯤')+V.bell(c.topPercent,{h:118})+'<p class="est">평균 8만 자 · 표준편차 3.5만 자로 만든 분포 · 실제 표본 아님</p>';
      case 'tagged':return title('제일 많이 불린 사람')+big(c.name)+p(fmt(c.count)+'회');
      default:return '';
    }
  }
  /* 한 줄 코멘트(stat-quips.js): 주장 한 줄 + 작은 근거 줄. 인용이 든 줄은 사진 저장에서 빠짐 */
  /* 한 줄 평이 없는 카드에도 한 줄 (Hans 12-23: 모든 카드에 한 줄). 이 카드가 가진 숫자만 써서. 인용 낱말이 든 줄은 local(사진 저장에서 빠짐) */
  function fallbackQuip(c){
    const W=['일','월','화','수','목','금','토'],nm=x=>x||'누군가';
    switch(c.kind){
      case 'opening':return 'D+'+fmt(c.dplus)+', 하루도 빠짐없이 이어진 우리 방.';
      case 'peakPeriod':return c.label+', 이날 대체 무슨 일이 있었던 걸까요?';
      case 'burst':return '10분 동안 '+fmt(c.count)+'개. 손가락이 쉬지 않았어요.';
      case 'continuous':return dur(c.minutes)+' 동안 아무도 폰을 못 내려놨어요.';
      case 'meetups':return '1년에 '+fmt(c.count)+'번, 생각보다 자주 만났네요.';
      case 'silence':return dur(c.minutes)+' 동안 다들 어디 갔었나요?';
      case 'total':return '말풍선만 쌓아도 아파트 '+fmt(Math.max(1,Math.round(c.total*0.0091/3)))+'층.';
      case 'chars':return '운동장 '+one2(c.total*0.01/400)+'바퀴만큼 썼어요.';
      case 'milestone':return c.top?c.top.name+' '+c.top.times+'권 분량을 채팅으로 썼어요.':'책 한 권이 코앞이에요.';
      case 'laugh':return 'ㅋ만 이어도 '+one2(c.total*0.012)+'m. 웃음이 끊이지 않는 방.';
      case 'photos':return '사진 '+fmt(c.total)+'장, 앨범 하나는 거뜬해요.';
      case 'settlement':return '치킨 '+fmt(c.units)+'마리 값이 오갔어요.';
      case 'talker':return nm(c.top[0]&&c.top[0].name)+'의 지분이 '+pct(c.top[0].share)+'.';
      case 'personRank':return nm(c.people[0]&&c.people[0].name)+', 단톡방 사용자 중 상위 '+c.people[0].topPercent+'%.';
      case 'roomRank':return '단톡방 100곳 중 '+Math.max(1,Math.round(c.topPercent))+'등쯤, 꽤 수다스러운 방이에요.';
      case 'replySpeed':{const x=c.people.slice().sort((a,b)=>avg(a)-avg(b))[0];return x?x.name+'에게 보내면 평균 '+mins(avg(x))+' 안에 답이 와요.':'';}
      case 'initiative':{const x=IB.initiativeIndex(c.people)[0];return x?'대화의 시작 버튼은 '+x.name+'. 주도권 '+one2(x.index)+'%.':'';}
      case 'styleMatch':{const x=c.pairs[0];return x?x.a+' · '+x.b+', 말투가 '+x.last+'% 닮았어요.':'';}
      case 'english':return '영어는 '+nm(c.name)+' 담당.';
      case 'tagged':return nm(c.name)+', 1년에 '+fmt(c.count)+'번 불렸어요.';
      case 'drip':return '한마디에 ㅋ '+fmt(kkAfter(c))+'개가 따라왔어요.';
      case 'hours':return c.peak?'제일 시끄러운 시간은 '+W[c.peak.weekday]+'요일 '+c.peak.hour+'시.':'';
      case 'mood':return c.best+'월이 제일 즐거웠어요.';
      case 'word':return c.word?{line:'“'+c.word+'” '+fmt(c.count)+'번. 입에 붙었네요.',local:true}:'';
      case 'memes':return c.memes&&c.memes[0]?{line:'“'+c.memes[0].word+'”, 올해 우리 방 유행어.',local:true}:'';
      default:return '';
    }
  }
  function qOf(c){if(c.quip&&c.quip.line)return c.quip;var f;try{f=fallbackQuip(c);}catch(e){f='';}return !f?null:typeof f==='string'?{line:f}:f;}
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

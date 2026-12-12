'use strict';

const SpecialCards=(()=>{
  const roomTitles={
    R037:'오래 함께한 방',R063:'끊겨도 다시 이어지는 방',R064:'하루하루 이어진 방',
    R065:'대화가 자라난 방',R071:'웃음을 이어받는 방',R092:'말을 고르게 나누는 방',
    R093:'함께 출석한 방',R094:'첫 대화를 남긴 방',R095:'이야기가 쌓인 방',
    R096:'말풍선 4만 개를 채운 방',R097:'연말에 더 활발해진 방'
  };
  const roomCopy=(id,SPEC)=>id==='R064'?'며칠이고 연속으로 이어진 대화를 표창합니다.':SPEC[id].copy;
  const playful=new Set(['고발서','고발장','질병']);
  const roomExclusive=['R027','R066','R078','R082','R083','R084'];
  const number=n=>Number(n).toLocaleString('ko-KR');
  const measured=e=>e.stats.map(([label,value])=>[label,typeof value==='number'?number(value):String(value)]);
  const byFit=(a,b)=>b.score-a.score||b.margin-a.margin||a.s.id.localeCompare(b.s.id);
  async function digest(value){
    const bytes=new TextEncoder().encode(JSON.stringify(value));
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function proposals(person,includePlayful,claimed=new Set()){
    const assigned=new Map(),traits=new Set();
    // A flexible document can move to another qualified issuer to keep a distinct option available.
    function assign(candidate,visited){
      for(const issuer of candidate.issuers){
        if(visited.has(issuer))continue;
        visited.add(issuer);
        const previous=assigned.get(issuer);
        if(!previous||assign(previous,visited)){assigned.set(issuer,candidate);return true;}
      }
      return false;
    }
    for(const candidate of person.candidates){
      if(traits.has(candidate.trait)||claimed.has(candidate.id)||(!includePlayful&&playful.has(candidate.type)))continue;
      if(assign(candidate,new Set()))traits.add(candidate.trait);
    }
    const documents=person.candidates.flatMap(candidate=>{
      const issuer=candidate.issuers.find(name=>assigned.get(name)===candidate);
      return issuer?[{...candidate,issuer}]:[];
    });
    return documents.length?documents:[person.participation];
  }
  function roomAward(evals,SPEC){
    const eligible=evals.filter(e=>e.pass&&['pair','room'].includes(e.target)&&Object.hasOwn(roomTitles,e.s.id));
    const sorted=eligible.filter(e=>e.s.id!=='R094').sort(byFit);
    const best=sorted[0]||eligible.find(e=>e.s.id==='R094');
    return {id:best.s.id,title:roomTitles[best.s.id],reason:roomCopy(best.s.id,SPEC),evidence:measured(best)};
  }
  function summary(card){
    const n=number;
    const pct=v=>Math.round(v)+'%';
    const views={
      opening:()=>['우리 방의 시작',card.day,card.firstName?`첫 발신자 ${card.firstName}`:'최초 확인일'],
      peakPeriod:()=>['가장 활발했던 때',card.label,`글자 수 ${n(card.chars)}자 · 전체의 ${pct(card.share)}`],
      total:()=>['우리 방의 말풍선',n(card.total)+'개',`대화 참여자 ${n(card.people)}명`],
      chars:()=>['우리 방이 쓴 원고',n(card.total)+'자',`200자 원고지 ${n(card.pages)}장`],
      laugh:()=>['우리 방의 웃음',n(card.total)+'개','대화에 남은 ㅋ의 개수'],
      photos:()=>['우리 방의 사진첩',n(card.total)+'장','기록에서 확인한 사진'],
      talker:()=>['가장 말 많이 한 사람',card.top[0]?.name,`${n(card.top[0]?.chars||0)}자`],
      hours:()=>['가장 활발한 시간대',card.hours.indexOf(Math.max(...card.hours))+'시',`${n(Math.max(...card.hours))}개 메시지`],
      burst:()=>['채팅방이 터진 10분',n(card.count)+'개',card.label],
      drip:()=>['웃음을 부른 사람',card.name,`직후 웃음 반응 추정 ${n(card.count)}명`],
      photoDay:()=>['사진첩이 된 하루',n(card.total)+'장',card.label],
      continuous:()=>['가장 길게 이어진 대화',n(card.minutes)+'분',`${n(card.count)}개 메시지 · ${card.startLabel}`],
      word:()=>['가장 잦은 단어',n(card.count)+'회','같은 표기의 단어를 집계했어요.'],
      shortLong:()=>['단답과 장문',`${pct(card.short)} / ${pct(card.long)}`,'공백 제외 5자 이하 / 60자 이상'],
      longest:()=>['가장 긴 말풍선',n(card.v)+'자',card.name],
      median:()=>['평소 말풍선 길이',n(card.median)+'자','공백 제외 글자 수 중앙값'],
      echo:()=>['채팅방 메아리',n(card.count)+'연속',`${n(card.members)}명이 같은 말을 반복했어요.`],
      domain:()=>['가장 잦은 사이트',n(card.count)+'회','같은 사이트로 이어지는 링크 기준'],
      linker:()=>['링크를 가장 많이 공유한 사람',card.name,`${n(card.count)}개 링크`],
      silence:()=>['가장 긴 대화 공백',card.label,`${card.name}님이 대화를 다시 시작했어요.`],
      english:()=>['영문자를 가장 많이 쓴 사람',card.name,`${n(card.letters)}자`],
      tagged:()=>['가장 자주 언급된 사람',card.name,`참여자명과 같은 @멘션 ${n(card.count)}회`],
      percentile:()=>['대화량 상위',pct(card.topPercent),`비교 대화방 ${n(card.sampleSize)}개`]
    };
    const view=views[card.kind]?.();
    return view&&{label:view[0],value:view[1],detail:view[2]};
  }
  async function analyze(chat,Engine,SPEC,TD,pool){
    // The existing engine receives a scratch ledger. Only the special-card store can issue a serial.
    const result=Engine.run(chat,SPEC,TD,{serials:{},counter:0});
    const name=chat.room.name;
    const id=await digest([pool,name.normalize('NFC'),chat.msgs.slice(0,50).map(m=>[m.a,chat.people[m.a].normalize('NFC'),m.t,m.type,m.text,m.photoCount])]);
    const people=await Promise.all(result.people.filter(p=>p.msgs>0).map(async p=>{
      const ranked=p.evals.filter(e=>e.pass&&!e.roomNote).sort(byFit);
      const candidates=ranked.map(e=>({id:e.s.id,title:e.s.name,type:e.s.type,copy:e.s.copy,
        crit:e.s.crit,evidence:measured(e),issuers:e.s.issuers.split(',').map(s=>s.trim()),trait:Engine.trait(e)}));
      return {key:await digest([id,p.i,p.name.normalize('NFC')]),name:p.name,messages:p.msgs,
        candidates,highlights:[['메시지',number(p.msgs)+'개'],['활동일',p.days+'일']],
        participation:{id:'participation',title:'대화 참여 인증서',type:'인증서',issuer:'단톡방 인사처',
          copy:'이 방의 대화에 참여한 기록을 인증합니다.',crit:'메시지 1개 이상이 기록된 참여자',
          trait:'participation',evidence:[['메시지',number(p.msgs)+'개'],['활동일',p.days+'일']]}};
    }));
    const battle=result.battle?{...result.battle,rounds:result.battle.rounds.map(({show,...r})=>({...r,
      showA:r.a==null?'':show(r.a),showB:r.b==null?'':show(r.b)}))}:null;
    return {id,pool,name,people,battle,stats:Engine.statsCards(chat,result.c).map(summary).filter(Boolean),award:roomAward(result.evals,SPEC)};
  }
  function alternateHighlights(person,issued){
    const distinct=new Set(issued?[issued.trait]:[]);
    return person.candidates.filter(c=>{
      if(playful.has(c.type)||distinct.has(c.trait))return false;
      distinct.add(c.trait);
      return true;
    }).slice(0,3).map(({title,evidence})=>({title,evidence}));
  }
  return {analyze,proposals,alternateHighlights,roomTitles,roomCopy,roomExclusive};
})();

if(typeof module!=='undefined')module.exports=SpecialCards;

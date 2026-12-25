/* 커플 모드 계산 일꾼 (Hans 12-24): 커플 숫자(couple-stats.js) + 기존 통계 카드(Engine.statsCards)를 기기 안에서 계산.
   대화는 이 브라우저 저장소에서만 읽고, 지우거나 바꾸지 않음(24시간 뒤 자동 삭제는 그대로). 엔진 계산은 그대로 불러 씀 */
self.window=self;importScripts('../core/util.js?v=98ae9871','../core/config.js?v=48fa5002','../core/storage.js?v=e44fc4d6','../engine/data.js?v=0a2a6aa6','../engine/quote-model.js?v=a64d3561','../engine/quote-pick.js?v=521e50dc','../engine/phrases.js?v=a10735d6','../engine/awards.js?v=7c5c0c04','../engine/engine-sample.js?v=4c8a54de','../engine/engine-stats.js?v=e1f9176b','../engine/engine-battle.js?v=2af5dca1','../engine/engine.js?v=5bef95c0','couple-stats.js?v=38f41fba');
self.onmessage=async({data})=>{
  try{
    let chat;
    if(data.key==='sample')chat=CoupleStats.sample();
    else{const row=await ChatStorage.read(data.session);if(!row.raw){self.postMessage({error:'noraw'});return;}chat=row.raw;}
    const couple=CoupleStats.compute(chat,{since:data.since||null,now:data.now});
    if(couple.error){self.postMessage({couple});return;}
    self.postMessage({couple}); /* 커플 숫자 먼저: 통계 카드가 실패해도 결과는 보임 */
    let cards=[];
    try{cards=Engine.statsCards(chat,Engine.compute(chat));}catch(e){cards=[];}
    self.postMessage({cards,done:true});
  }catch(e){self.postMessage({error:e&&e.message||'오류'});}
};

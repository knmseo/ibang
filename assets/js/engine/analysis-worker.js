self.window=self;importScripts('../core/util.js?v=98ae9871','../core/config.js?v=c255a936','../core/storage.js?v=616e46ec','data.js?v=0a2a6aa6','awards.js?v=49e69903','engine-sample.js?v=4c8a54de','engine-stats.js?v=ac66d5d6','engine-battle.js?v=2af5dca1','engine.js?v=4ae8f79d','../scenes/scene-seeds.js?v=3fdc7f65','../scenes/scene-selector.js?v=f81b1a5d','../scenes/scene-awards.js?v=8b34e987','../scenes/scene-bank.js?v=38148b93','../scenes/moment-rules.js?v=19b22368','../scenes/moment-model.js?v=5178497e','../scenes/trivia.js?v=1f599bdd','../scenes/one-liner.js?v=cf3c541f','../scenes/issue-report.js?v=5d2e5564','../scenes/gather-text.js?v=119f3e8d','../scenes/issue-text.js?v=2bbf36ad','../scenes/gather.js?v=ef4fb4c1','../scenes/moments.js?v=b33e510b','../stats/stat-quips.js?v=b3dffe85','../scenes/recap.js?v=87535099');

self.onmessage=async({data})=>{
  try{
    let chat;
    if(data.key==='upload'){
      await ChatStorage.prune();
      const row=await ChatStorage.read(data.session);
      if(row.snapshot&&row.snapshot.version!==Engine.SNAPSHOT_VERSION)throw Error('발급 기준이 업데이트되었습니다. 대화 파일을 다시 올려 주세요.');
      if(row.snapshot){
        /* 기기 안에 남긴 첫 메시지를 첫 카드에 다시 붙임 */
        const lq=row.local?.quips||{},cards=row.snapshot.cards.map((c,i)=>{c=i===0&&c.kind==='opening'&&row.local?.opening?{...c,messages:row.local.opening}:c;c=row.local?.text?.[c.kind]?{...c,...row.local.text[c.kind]}:c;return lq[c.kind]?{...c,quip:lq[c.kind]}:c;}); /* 인용이 든 한 줄도 기기 안 기록에서 다시 붙임 */
        self.postMessage({cards,version:Engine.SNAPSHOT_VERSION});self.postMessage({done:true,cached:true,version:Engine.SNAPSHOT_VERSION});return;}
      chat=row.raw;
    }else chat=Engine.gen(Engine.ROOMS[data.key]);
    const deadline=performance.now()+9000;
    self.postMessage({stage:1});
    const computed=Engine.compute(chat),cards=Engine.statsCards(chat,computed);
    self.postMessage({cards,version:Engine.SNAPSHOT_VERSION});
    self.postMessage({stage:2});
    const stage=n=>{if(n>1)self.postMessage({stage:n});};
    const result=Engine.runRecap(chat,TD,data.db,{computed,deadline,stage,withQuotes:true});
    /* 통계 카드 한 줄: 시상식(방장 · 듀오)을 본 뒤에 고름. 공개 줄은 카드에 붙어 스냅숏에 남고, 인용 줄은 quips.local로 기기 안에만 */
    const quips=self.StatQuips?StatQuips.attach(chat,cards,{awards:result.awards,db:data.db,fp:result.fp}):{local:{},all:{}};
    /* 결과(스냅숏)와 인용은 샘플 방도 보냄: 통계 페이지 끝의 '최고의 순간' 카드를 그 자리에서 발급 */
    self.postMessage({done:true,version:Engine.SNAPSHOT_VERSION,db:data.db,snapshot:Engine.snapshot(result,cards),quips:quips.all,localQuips:quips.local,
      ...(result.quotes?{quotes:result.quotes,citations:result.citations}:{})});
  }catch(e){self.postMessage({error:e.message||'심사 오류'});}
};

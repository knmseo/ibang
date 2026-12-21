self.window=self;importScripts('../core/util.js?v=98ae9871','../core/config.js?v=2283d4cb','../core/storage.js?v=616e46ec','data.js?v=0a2a6aa6','awards.js?v=49e69903','engine-sample.js?v=4c8a54de','engine-stats.js?v=d9006171','engine-records.js?v=33963448','engine-battle.js?v=a9fd02b2','engine.js?v=6e294d40','../scenes/scene-seeds.js?v=3fdc7f65','../scenes/scene-selector.js?v=f81b1a5d','../scenes/scene-awards.js?v=8b34e987','../scenes/scene-bank.js?v=38148b93','../scenes/moment-rules.js?v=19b22368','../scenes/moment-model.js?v=5178497e','../scenes/trivia.js?v=1f599bdd','../scenes/one-liner.js?v=cf3c541f','../scenes/issue-report.js?v=5d2e5564','../scenes/gather-text.js?v=119f3e8d','../scenes/issue-text.js?v=2bbf36ad','../scenes/gather.js?v=ef4fb4c1','../scenes/moments.js?v=b33e510b','../scenes/recap.js?v=87535099');

self.onmessage=async({data})=>{
  try{
    let chat;
    if(data.key==='upload'){
      await ChatStorage.prune();
      const row=await ChatStorage.read(data.session);
      if(row.snapshot&&row.snapshot.version!==Engine.SNAPSHOT_VERSION)throw Error('발급 기준이 업데이트되었습니다. 대화 파일을 다시 올려 주세요.');
      if(row.snapshot){
        /* 기기 안에 남긴 첫 메시지를 첫 카드에 다시 붙임 */
        const cards=row.snapshot.cards.map((c,i)=>i===0&&c.kind==='opening'&&row.local?.opening?{...c,messages:row.local.opening}:c);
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
    self.postMessage({done:true,version:Engine.SNAPSHOT_VERSION,db:data.db,...(data.key==='upload'?{snapshot:Engine.snapshot(result,cards)}:{}),
      ...(data.key==='upload'&&result.quotes?{quotes:result.quotes,citations:result.citations}:{})});
  }catch(e){self.postMessage({error:e.message||'심사 오류'});}
};

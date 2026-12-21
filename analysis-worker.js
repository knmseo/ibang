self.window=self;importScripts('util.js?v=98ae9871','config.js?v=2283d4cb','storage.js?v=616e46ec','data.js?v=0a2a6aa6','awards.js?v=eb5824b5','engine-sample.js?v=4c8a54de','engine-stats.js?v=38563343','engine-records.js?v=33963448','engine-battle.js?v=a9fd02b2','engine.js?v=23583310',
  'scene-seeds.js?v=3fdc7f65','scene-selector.js?v=f81b1a5d','scene-awards.js?v=8b34e987','scene-bank.js?v=7e088a2a','moment-rules.js?v=19b22368','moment-model.js?v=5178497e','trivia.js?v=1f599bdd','one-liner.js?v=cf3c541f','issue-report.js?v=5d2e5564','gather-text.js?v=119f3e8d','issue-text.js?v=c7391521','gather.js?v=ef4fb4c1','moments.js?v=b33e510b','recap.js?v=87535099');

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

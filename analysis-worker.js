self.window=self;importScripts('storage.js','data.js','engine.js');
self.onmessage=async({data})=>{
  try{
    let chat;
    if(data.key==='upload'){
      await ChatStorage.prune();
      const row=await ChatStorage.read(data.session);
      if(row.snapshot&&row.snapshot.version!==Engine.SNAPSHOT_VERSION)throw Error('발급 기준이 업데이트되었습니다. 대화 파일을 다시 올려 주세요.');
      if(row.snapshot){self.postMessage({cards:row.snapshot.cards});self.postMessage({done:true,cached:true});return;}
      chat=row.raw;
    }else chat=Engine.gen(Engine.ROOMS[data.key]);
    self.postMessage({stage:1});
    const computed=Engine.compute(chat),cards=Engine.statsCards(chat,computed);
    self.postMessage({cards});
    const result=Engine.run(chat,SPEC,TD,data.db,{computed,stage:n=>{if(n>1)self.postMessage({stage:n});}});
    self.postMessage({done:true,db:data.db,...(data.key==='upload'?{snapshot:Engine.snapshot(result,cards)}:{})});
  }catch(e){self.postMessage({error:e.message||'심사 오류'});}
};

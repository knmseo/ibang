self.window=self;importScripts('../core/util.js?v=98ae9871','../core/config.js?v=48fa5002','../core/storage.js?v=e44fc4d6','data.js?v=0a2a6aa6','quote-model.js?v=a64d3561','quote-pick.js?v=a55d6814','phrases.js?v=6fcc9e7b','awards.js?v=1a13abd8','engine-sample.js?v=4c8a54de','engine-stats.js?v=a2adf81d','engine-battle.js?v=2af5dca1','engine.js?v=05d4a108','../stats/stat-quips.js?v=20f8b0d6');

self.onmessage=async({data})=>{
  try{
    /* 배포 직후 브라우저가 새 주소로 옛 engine.js를 받아 둔 경우(12-23 'analyze' 오류): 새로고침하면 풀림 */
    if(typeof Engine==='undefined'||typeof Engine.issuePeople!=='function')throw Error('사이트가 막 업데이트됐어요. 새로고침해 주세요.');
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
    /* 결과(스냅숏)와 인용(시상식 · 칭호)은 샘플 방도 보냄 */
    self.postMessage({done:true,version:Engine.SNAPSHOT_VERSION,db:data.db,snapshot:Engine.snapshot(result,cards),quips:quips.all,localQuips:quips.local,
      ...(result.quotes?{quotes:result.quotes,citations:result.citations}:{})});
  }catch(e){self.postMessage({error:e.message||'분석 오류'});}
};

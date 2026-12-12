'use strict';

self.window=self;
importScripts('../data.js?v=20261211-11a','../engine.js?v=20261212-issuance1','model.js?v=1');
self.onmessage=async ({data})=>{
  try{
    const chat=data.sample?Engine.gen(Engine.ROOMS[data.sample]):data.chat;
    self.postMessage({room:await SpecialCards.analyze(chat,Engine,SPEC,TD,data.sample?'sample':'upload')});
  }catch(e){self.postMessage({error:e.message||'대화를 분석할 수 없어요.'});}
};

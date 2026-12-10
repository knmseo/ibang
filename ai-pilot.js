/* Explicit synthetic pilot only. Never send uploaded conversations. */
(function(root){
  const endpoint='https://cbmilwqzeugfhniqnpxv.supabase.co/functions/v1/ai-pilot';
  function payload(Engine,chat){
    const groups=[];
    for(const {id,rule,person,messages} of Engine.aiCandidates(chat)){
      const next={consent:true,synthetic:true,groups:groups.concat([{id,rule,person,messages}])};
      if(new TextEncoder().encode(JSON.stringify(next)).length>20000)continue;
      groups.push({id,rule,person,messages});
    }
    return {consent:true,synthetic:true,groups};
  }
  async function evaluateSynthetic(Engine,key,config,request=fetch){
    if(!config||config.consent!==true||config.synthetic!==true||!Object.hasOwn(Engine.ROOMS,key)||!['group','duo'].includes(key)||typeof config.accessToken!=='string'||!config.accessToken||typeof config.apikey!=='string'||!config.apikey)return null;
    const body=payload(Engine,Engine.gen(Engine.ROOMS[key]));
    if(!body.groups.length)return {confirmed:[]};
    const r=await request(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:config.apikey,Authorization:'Bearer '+config.accessToken},body:JSON.stringify(body),signal:AbortSignal.timeout(35000)});
    if(!r.ok)throw Error('AI pilot unavailable');
    const result=await r.json(),ids=new Set(body.groups.map(g=>g.id));
    if(!Array.isArray(result.confirmed)||result.confirmed.some(id=>typeof id!=='string'||!ids.has(id)))throw Error('Invalid AI pilot result');
    return {confirmed:[...new Set(result.confirmed)]};
  }
  async function evaluateRulePage(Engine,key,config,request=fetch){
    if(!config||config.consent!==true||config.synthetic!==true||!['group','duo'].includes(key)||typeof config.accessToken!=='string'||!config.accessToken||typeof config.apikey!=='string'||!config.apikey)return null;
    if(!Engine.AI_V2_RULES.includes(config.rule))throw Error('Invalid AI rule');
    const offset=config.offset??0,page=Engine.aiRulePage(Engine.gen(Engine.ROOMS[key]),config.rule,offset,config.limit??60);
    const body={version:2,rule:page.rule,consent:true,synthetic:true,groups:[]};
    for(const g of page.groups){
      const next={...body,groups:body.groups.concat([g])};
      if(new TextEncoder().encode(JSON.stringify(next)).length>20000)break;
      body.groups.push(g);
    }
    const nextOffset=offset+body.groups.length;
    if(!body.groups.length)return {rule:page.rule,decisions:[],nextOffset,total:page.total,available:page.available,complete:page.complete,applicable:page.applicable};
    const r=await request(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:config.apikey,Authorization:'Bearer '+config.accessToken},body:JSON.stringify(body),signal:AbortSignal.timeout(35000)});
    if(!r.ok)throw Error('AI rule pilot unavailable');
    const result=await r.json(),ids=new Set(body.groups.map(g=>g.id)),used=new Set();
    if(result.rule!==page.rule||!Array.isArray(result.decisions)||result.decisions.length!==ids.size)throw Error('Incomplete AI rule pilot result');
    const decisions=result.decisions.map(d=>{
      if(!d||!ids.has(d.id)||used.has(d.id)||!['yes','no','na','unknown'].includes(d.label))throw Error('Invalid AI rule decision');
      used.add(d.id);return {id:d.id,label:d.label};
    });
    return {rule:page.rule,decisions,nextOffset,total:page.total,available:page.available,complete:page.complete,applicable:page.applicable};
  }
  const api={payload,evaluateSynthetic,evaluateRulePage};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AIPilot=api;
})(typeof self!=='undefined'?self:globalThis);

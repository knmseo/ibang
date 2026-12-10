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
  const api={payload,evaluateSynthetic};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AIPilot=api;
})(typeof self!=='undefined'?self:globalThis);

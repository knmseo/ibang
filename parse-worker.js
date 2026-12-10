importScripts('parse.js?v=20261211-7a');
self.onmessage=async ({data})=>{
  try{
    const files=await Promise.all(data.files.map(async f=>{
      const bytes=await f.arrayBuffer();let text;
      try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch(e){text=new TextDecoder('euc-kr').decode(bytes);}
      return {name:f.name,text};
    }));
    self.postMessage({chat:ChatParser.parse(files,data.format,data.order)});
  }catch(e){self.postMessage({error:e.message||'파일을 읽을 수 없습니다.'});}
};

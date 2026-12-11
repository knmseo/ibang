importScripts('parse.js?v=20261211-ig1','zip.js?v=20261211-ig1');
const MAX_TOTAL=128*1024*1024,MAX_PREVIEW=32*1024*1024,MAX_PREVIEW_FILE=2*1024*1024;
let archive=null;
function decode(bytes){
  const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  if(b[0]===0xff&&b[1]===0xfe)return new TextDecoder('utf-16le').decode(b);
  if(b[0]===0xfe&&b[1]===0xff)return new TextDecoder('utf-16be').decode(b);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b);}catch{return new TextDecoder('euc-kr',{fatal:true}).decode(b);}
}
const archiveFile=async e=>({name:e.name.split('/').pop(),path:e.name,text:decode(await ChatZip.readEntry(e))});
async function extract(thread){
  if(thread.entries.reduce((n,e)=>n+e.plain,0)>MAX_TOTAL)throw Error('전체 텍스트 파일은 128MB까지 읽을 수 있어요.');
  if(new Set(thread.entries.map(e=>e.index)).size!==thread.entries.length)throw Error('중복된 Instagram 메시지 파일이 있습니다. 같은 방의 각 message 파일을 한 번씩 선택하세요.');
  const files=[];
  for(const e of thread.entries)files.push(await archiveFile(e));
  return ChatParser.parse(files,'instagram');
}
async function preview(threads){
  let budget=MAX_PREVIEW;
  const list=[];
  for(const {id,title,entries} of threads){
    const row={id,title};list.push(row);
    if(entries[0].plain>Math.min(budget,MAX_PREVIEW_FILE))continue;
    budget-=entries[0].plain;
    try{
      const p=ChatParser.instagramPreview(await archiveFile(entries[0]));
      if(p.title)row.title=p.title;
      if(entries.length===1)Object.assign(row,{people:p.people,messages:p.messages,last:p.last});
    }catch{} // A damaged preview cannot prevent selecting a different conversation.
  }
  return list;
}
self.onmessage=async ({data})=>{
  try{
    if(Object.hasOwn(data,'thread')){
      const thread=archive?.get(data.thread);archive=null;
      if(!thread)throw Error('Instagram 대화방을 다시 선택해 주세요.');
      self.postMessage({chat:await extract(thread)});return;
    }
    archive=null;
    if(!Array.isArray(data.files)||!data.files.length)throw Error('파일을 선택해 주세요.');
    const zips=data.files.filter(f=>/\.zip$/i.test(f.name)),format=data.format;
    if(zips.length){
      if(data.files.length!==1||!['auto','whatsapp','instagram'].includes(format))throw Error('Instagram 또는 왓츠앱 ZIP 파일 하나만 선택해 주세요.');
      const f=zips[0];if(f.size>ChatZip.MAX_ZIP)throw Error('ZIP 파일이 256MB를 초과합니다.');
      const input=await f.arrayBuffer();
      const threads=format==='whatsapp'?[]:ChatZip.instagramThreads(input);
      if(threads.length===1){self.postMessage({chat:await extract(threads[0])});return;}
      if(threads.length>1){
        if(!data.chooseInstagram)throw Error('Instagram ZIP에 대화방이 여러 개 있습니다. 압축을 풀고 한 대화방의 메시지 파일을 선택해 주세요.');
        archive=new Map(threads.map(t=>[t.id,t]));
        self.postMessage({threads:await preview(threads)});return;
      }
      if(format==='instagram')throw Error('Instagram ZIP 안에 대화방 메시지 파일이 없습니다.');
      const bytes=await ChatZip.readChat(input);
      self.postMessage({chat:ChatParser.parse([{name:f.name.replace(/\.zip$/i,'.txt'),text:decode(bytes)}],'whatsapp',data.order)});
      return;
    }
    let total=0;const files=[];
    for(const f of data.files){
      if(f.size>ChatZip.MAX_TEXT)throw Error('텍스트 파일이 64MB를 초과합니다.');
      total+=f.size;if(total>MAX_TOTAL)throw Error('전체 텍스트 파일이 128MB를 초과합니다.');
      const bytes=await f.arrayBuffer();
      if(bytes.byteLength>ChatZip.MAX_TEXT)throw Error('텍스트 파일이 64MB를 초과합니다.');
      files.push({name:f.name,path:f.webkitRelativePath||'',text:decode(bytes)});
    }
    self.postMessage({chat:ChatParser.parse(files,format,data.order)});
  }catch(e){archive=null;self.postMessage({error:e.message||'파일을 읽을 수 없습니다.'});}
};

importScripts('parse.js?v=20261211-15a','zip.js?v=20261211-15a');
const MAX_TOTAL=128*1024*1024;
function decode(bytes){
  const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  if(b[0]===0xff&&b[1]===0xfe)return new TextDecoder('utf-16le').decode(b);
  if(b[0]===0xfe&&b[1]===0xff)return new TextDecoder('utf-16be').decode(b);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b);}catch{return new TextDecoder('euc-kr',{fatal:true}).decode(b);}
}
self.onmessage=async ({data})=>{
  try{
    if(!Array.isArray(data.files)||!data.files.length)throw Error('파일을 선택해 주세요.');
    const zips=data.files.filter(f=>/\.zip$/i.test(f.name));
    let format=data.format;
    if(zips.length){
      if(data.files.length!==1||!['auto','whatsapp'].includes(format))throw Error('왓츠앱 ZIP 파일 하나만 선택해 주세요.');
      const f=zips[0];if(f.size>ChatZip.MAX_ZIP)throw Error('ZIP 파일이 256MB를 초과합니다.');
      const bytes=await ChatZip.readChat(await f.arrayBuffer());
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
  }catch(e){self.postMessage({error:e.message||'파일을 읽을 수 없습니다.'});}
};

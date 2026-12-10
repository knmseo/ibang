/* Read matching chat entries locally without unpacking attachments. */
(function(root){
'use strict';
const MAX_ZIP=256*1024*1024,MAX_TEXT=64*1024*1024;
const fail=msg=>{throw Error(msg);};
const CRC_TABLE=Uint32Array.from({length:256},(_,i)=>{
 let c=i;for(let j=0;j<8;j++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);return c>>>0;
});
function crc32(bytes){let c=0xffffffff;for(const x of bytes)c=CRC_TABLE[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function findEntries(input,accept){
 const b=input instanceof Uint8Array?input:new Uint8Array(input);
 if(b.length>MAX_ZIP||b.length<22)fail('ZIP 크기 또는 형식이 올바르지 않습니다.');
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 const u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 let end=-1;
 for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===b.length){end=i;break;}
 if(end<0)fail('ZIP 중앙 디렉터리를 찾을 수 없습니다.');
 const count=u16(end+10),size=u32(end+12),offset=u32(end+16);
 if(u16(end+4)||u16(end+6)||u16(end+8)!==count||count===0xffff||size===0xffffffff||offset===0xffffffff)fail('분할 또는 ZIP64 압축은 지원하지 않습니다. 압축을 풀고 대화 파일을 직접 선택해 주세요.');
 if(count>30000||offset+size!==end)fail('ZIP 중앙 디렉터리가 올바르지 않습니다.');
 let p=offset;const entries=[];
 for(let j=0;j<count;j++){
  if(p+46>end||u32(p)!==0x02014b50)fail('ZIP 항목 형식 오류');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),plain=u32(p+24),nl=u16(p+28),el=u16(p+30),cl=u16(p+32),disk=u16(p+34),local=u32(p+42);
  const next=p+46+nl+el+cl;if(next>end)fail('ZIP 항목 길이 오류');
  // ASCII basename _chat.txt is invariant even for non-UTF-8 parent names.
  const filename=new TextDecoder().decode(b.subarray(p+46,p+46+nl)).replace(/\\/g,'/');
  if(!filename.startsWith('__MACOSX/')&&accept(filename)){
   if(flags&0x2041||disk||compressed===0xffffffff||plain===0xffffffff||local===0xffffffff)fail('암호화 또는 ZIP64 채팅 파일은 지원하지 않습니다.');
   if(method!==0&&method!==8)fail('지원하지 않는 ZIP 압축 방식입니다.');
   if(plain>MAX_TEXT||compressed>MAX_ZIP)fail('채팅 텍스트가 64MB를 초과합니다.');
   if(local+30>offset||u32(local)!==0x04034b50||u16(local+6)!==flags||u16(local+8)!==method)fail('ZIP 로컬 헤더 오류');
   const localNameLength=u16(local+26),start=local+30+localNameLength+u16(local+28);
   if(start>offset||start+compressed>offset||localNameLength!==nl)fail('ZIP 데이터 범위 오류');
   for(let k=0;k<nl;k++)if(b[local+30+k]!==b[p+46+k])fail('ZIP 파일 이름 불일치');
   entries.push({name:filename,method,crc,plain,compressed:b.subarray(start,start+compressed)});
  }
  p=next;
 }
 if(p!==end)fail('ZIP 디렉터리 크기 오류');
 return entries;
}
function locate(input){
 const entries=findEntries(input,name=>/(?:^|\/)_chat\.txt$/i.test(name));
 if(!entries.length)fail('ZIP 안에 WhatsApp _chat.txt가 없습니다. 다른 압축 파일은 먼저 풀어 주세요.');
 if(entries.length>1)fail('ZIP 안에 여러 _chat.txt가 있습니다. 한 대화만 선택해 주세요.');
 return entries[0];
}
async function inflate(bytes,limit){
 let ds;
 try{ds=new DecompressionStream('deflate-raw');}catch{fail('이 브라우저는 ZIP 압축 해제를 지원하지 않습니다. 압축을 풀고 대화 파일을 직접 선택해 주세요.');}
 const reader=new Blob([bytes]).stream().pipeThrough(ds).getReader();
 const out=new Uint8Array(limit);let n=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;if(n+value.length>limit){await reader.cancel();fail('ZIP 압축 해제 크기 오류');}out.set(value,n);n+=value.length;}
 }finally{reader.releaseLock();}
 if(n!==limit)fail('ZIP 압축 해제 크기 오류');
 return out;
}
async function readEntry(e,decompress=inflate){
 const bytes=e.method===0?e.compressed:await decompress(e.compressed,e.plain);
 if(!(bytes instanceof Uint8Array)||bytes.length!==e.plain||crc32(bytes)!==e.crc)fail('ZIP 채팅 파일이 손상되었습니다.');
 return bytes;
}
const readChat=(input,decompress)=>readEntry(locate(input),decompress);
const INSTAGRAM=/(?:^|\/)messages\/(?:inbox|archived_threads|message_requests|filtered_threads)\/([^/]+)\/message_(\d+)\.(json|html?)$/i;
function instagramThreads(input){
 const threads=new Map();
 for(const entry of findEntries(input,name=>INSTAGRAM.test(name))){
  if(entry.name.split('/').some(part=>part==='..'||part==='.')||entry.name.startsWith('/'))continue;
  const [,folder,index,format]=entry.name.match(INSTAGRAM);
  const id=entry.name.slice(0,entry.name.lastIndexOf('/'));
  if(!threads.has(id))threads.set(id,{id,title:folder.replace(/_\d+$/,'')||folder,json:[],html:[]});
  threads.get(id)[format.toLowerCase()==='json'?'json':'html'].push({...entry,index:Number(index)});
 }
 return [...threads.values()].map(({id,title,json,html})=>({
  id,title,entries:(json.length?json:html).sort((a,b)=>a.index-b.index)
 }));
}
const api={readChat,locate,readEntry,instagramThreads,crc32,MAX_ZIP,MAX_TEXT};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChatZip=api;
})(typeof self!=='undefined'?self:this);

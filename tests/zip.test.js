const assert=require('node:assert/strict'),Z=require('../assets/js/parse/zip.js'),P=require('../assets/js/parse/parse.js');
const {deflateRawSync,inflateRawSync}=require('node:zlib');
// The optional sparse prefix puts real ZIP records past the 32-bit boundary.
function zip(entries,prefix=0){
  const bytes=[],directory=[],max32=0xffffffff;
  const put=(arr,n,len)=>{for(let i=0;i<len;i++)arr.push(Math.floor(n/256**i)%256);};
  for(const e of entries){
    const name=Buffer.from(e.name),plain=e.bytes,method=e.method||0,packed=method===8?deflateRawSync(plain):plain;
    const crc=Z.crc32(plain),offset=prefix+bytes.length,flags=e.flags||0,zip64=offset>=max32;
    const reserved=(zip64?8:0)+(e.zip64Sizes?16:0),ver=reserved?45:20;
    put(bytes,0x04034b50,4);put(bytes,ver,2);put(bytes,flags,2);put(bytes,method,2);put(bytes,0,4);put(bytes,crc,4);put(bytes,packed.length,4);put(bytes,plain.length,4);put(bytes,name.length,2);put(bytes,0,2);bytes.push(...name,...packed);
    put(directory,0x02014b50,4);put(directory,ver,2);put(directory,ver,2);put(directory,flags,2);put(directory,method,2);put(directory,0,4);put(directory,crc,4);put(directory,e.zip64Sizes?max32:packed.length,4);put(directory,e.zip64Sizes?max32:plain.length,4);put(directory,name.length,2);put(directory,reserved?4+reserved:0,2);put(directory,0,2);put(directory,0,2);put(directory,0,2);put(directory,0,4);put(directory,zip64?max32:offset,4);directory.push(...name);
    if(reserved){
      put(directory,1,2);put(directory,reserved,2);
      if(e.zip64Sizes){put(directory,plain.length,8);put(directory,packed.length,8);}
      if(zip64)put(directory,offset,8);
    }
  }
  const start=prefix+bytes.length,zip64=start>=max32;
  bytes.push(...directory);
  if(zip64){
    const record=prefix+bytes.length;
    put(bytes,0x06064b50,4);put(bytes,44,8);put(bytes,45,2);put(bytes,45,2);put(bytes,0,4);put(bytes,0,4);
    put(bytes,entries.length,8);put(bytes,entries.length,8);put(bytes,directory.length,8);put(bytes,start,8);
    put(bytes,0x07064b50,4);put(bytes,0,4);put(bytes,record,8);put(bytes,1,4);
  }
  put(bytes,0x06054b50,4);put(bytes,0,4);put(bytes,entries.length,2);put(bytes,entries.length,2);
  put(bytes,zip64?max32:directory.length,4);put(bytes,zip64?max32:start,4);put(bytes,0,2);
  return Uint8Array.from(bytes);
}
function sparseZIP(entries,directory,prefix){
 const fs=require('node:fs'),filename=require('node:path').join(directory,'instagram-'+prefix+'.zip');
 const fd=fs.openSync(filename,'wx');
 try{
   const bytes=Buffer.from(zip(entries,prefix));
   assert.equal(fs.writeSync(fd,bytes,0,bytes.length,prefix),bytes.length);
 }finally{fs.closeSync(fd);}
 return filename;
}
async function run(){
 const raw='[02/01/2026, 9:00:00 AM] A: Hello\n[02/01/2026, 9:01:00 AM] B: <Media omitted>';
 const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),extra={name:'media.jpg',bytes:Uint8Array.of(1,2,3)};
 const archive=zip([extra,{name:'folder/_chat.txt',bytes}]);
 const content=await Z.readChat(archive);
 assert.equal(String.fromCharCode(...content),raw);
 const chat=P.parse([{name:'WhatsApp Chat.txt',text:String.fromCharCode(...content)}],'whatsapp','dmy');
 assert.equal(chat.msgs.length,2);assert.equal(chat.msgs[1].type,'photo');assert.equal(chat.msgs[1].photoCount,0);
 const compressed=zip([{name:'_chat.txt',bytes,method:8}]);
 const inflate=async b=>Uint8Array.from(inflateRawSync(new Uint8Array(await b.arrayBuffer())));
 assert.equal(String.fromCharCode(...await Z.readChat(compressed,inflate)),raw);
 // Native browser decompression is tested when runtime supports deflate-raw.
 let native=false;try{new DecompressionStream('deflate-raw');native=true;}catch{}
 if(native)assert.equal(String.fromCharCode(...await Z.readChat(compressed)),raw);
 await assert.rejects(()=>Z.readChat(zip([extra])));
 await assert.rejects(()=>Z.readChat(zip([{name:'_chat.txt',bytes},{name:'other/_chat.txt',bytes}])));
 await assert.rejects(()=>Z.readChat(zip([{name:'_chat.txt',bytes,flags:1}])));
 await assert.rejects(()=>Z.readChat(archive.slice(0,-1)));
 const damaged=zip([{name:'_chat.txt',bytes}]);damaged[39]^=1;
 await assert.rejects(()=>Z.readChat(damaged));
 await assert.rejects(()=>Z.readChat(compressed,async()=>Uint8Array.of(0)));
 console.log('WhatsApp ZIP fixtures passed');
}
if(require.main===module)run().then(instagramArchive).then(instagramStates).then(largeInstagramArchives).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={run,zip,sparseZIP};

async function instagramArchive(){
 const fs=require('node:fs'),vm=require('node:vm'),ts=new Date(2026,1,1,9,0).getTime();
 const json=(title,sender,offset)=>Buffer.from(JSON.stringify({title,participants:[{name:'A'},{name:'B'}],
   messages:[{sender_name:sender,timestamp_ms:ts+offset,content:'Fixture '+sender}]}));
 const prefix='your_instagram_activity/messages/inbox/';
 const modern=(sender,time)=>'<div class="pam _a6-g"><h2 class="_a6-h _a6-i">'+sender+'</h2><div class="_a6-p">HTML message</div><div class="_a6-o">Feb 1, 2026, 9:0'+time+' am</div></div>';
 const notice='<div class="pam _a6-g"><h2 class="_a6-h">Synthetic export notice</h2></div>';
 const archive=zip([
  {name:prefix+'same_100/message_2.json',bytes:json('Same','B',0),method:8},
  {name:prefix+'same_100/message_1.json',bytes:json('Same','A',60000)},
  {name:prefix+'same_100/photos/attachment.jpg',bytes:Buffer.from([1]),flags:1},
  {name:prefix+'same_200/message_1.html',bytes:Buffer.from('<title>Same</title>'+notice+modern('B',0)+modern('A',1)),method:8},
  {name:'__MACOSX/'+prefix+'ignored/message_1.json',bytes:Buffer.from('invalid')}
 ]);
 const threads=await Z.instagramThreads(archive);
 assert.equal(threads.length,2);
 assert.deepEqual(threads[0].entries.map(e=>e.index),[1,2]);
 const results=[],scope={ChatZip:Z,ChatParser:P,TextDecoder,self:{postMessage:r=>results.push(r)},importScripts:()=>{}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../assets/js/parse/parse-worker.js','utf8'),scope);
 const file=new File([archive],'Instagram.zip');
 const send=async data=>{await scope.self.onmessage({data});return results.pop();};
 const listed=await send({files:[file],format:'auto',chooseInstagram:true});
 assert.deepEqual(Array.from(listed.threads,t=>t.title),['Same','Same']);
 assert.equal(listed.threads[0].messages,2);
 assert.equal(listed.threads[0].state,'ok');
 assert.equal(listed.threads[1].messages,2);
 assert.equal(listed.threads[1].last,'2026-02-01');
 const one=await send({thread:threads[0].id});
 assert.deepEqual(one.chat.msgs.map(m=>m.text),['Fixture B','Fixture A']);
 assert.match((await send({thread:threads[1].id})).error,/다시 선택/);
 await send({files:[file],format:'instagram',chooseInstagram:true});
 assert.equal((await send({thread:threads[1].id})).chat.msgs.length,2);
 assert.match((await send({files:[file],format:'auto'})).error,/여러 개/);
 console.log('Instagram full ZIP discovery, shard extraction, formats and worker protocol passed');
}

function instrumentedFile(filename){
  const fs=require('node:fs'),blob=new Blob();
  Object.defineProperty(blob,'size',{value:fs.statSync(filename).size});
  blob.bytesRead=0;
  blob.name='instagram.zip';
  blob.arrayBuffer=()=>assert.fail('The worker must not read the whole archive');
  blob.slice=(start,end)=>{
    const fd=fs.openSync(filename,'r'),part=Buffer.alloc(end-start);
    try{assert.equal(fs.readSync(fd,part,0,part.length,start),part.length);}
    finally{fs.closeSync(fd);}
    blob.bytesRead+=part.length;
    return new Blob([part]);
  };
  return blob;
}

async function largeInstagramArchives(){
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'ibang-zip-'));
 const ts=new Date(2026,1,1,9,0).getTime(),prefix='messages/inbox/large_1/';
 const participants=[{name:'A'},{name:'B'}];
 const entry={name:prefix+'message_1.json',bytes:Buffer.from(JSON.stringify({title:'Large export',participants,
   messages:participants.map(({name},i)=>({sender_name:name,timestamp_ms:ts+i*60000,content:'Fixture '+name}))
 })),method:8};
 try{
  const results=[],scope={ChatZip:Z,ChatParser:P,TextDecoder,self:{postMessage:r=>results.push(r)},importScripts:()=>{}};
  vm.runInNewContext(fs.readFileSync(__dirname+'/../assets/js/parse/parse-worker.js','utf8'),scope);
  for(const offset of [300*1024**2,5*1024**3]){
   const filename=sparseZIP([{...entry,zip64Sizes:offset>0xffffffff}],directory,offset);
   const blob=instrumentedFile(filename);
   assert.ok(blob.size>offset);
   await scope.self.onmessage({data:{files:[blob],format:'auto',chooseInstagram:true}});
   const {chat}=results.pop();
   assert.equal(chat.room.name,'Large export');
   assert.deepEqual(chat.msgs.map(m=>m.text),['Fixture A','Fixture B']);
   assert.ok(blob.bytesRead<70*1024);
   await scope.self.onmessage({data:{files:[blob],format:'whatsapp'}});
   assert.match(results.pop().error,/256MB/);
  }
  const damaged=zip([entry],5*1024**3);
  const locator=new DataView(damaged.buffer);
  locator.setBigUint64(damaged.length-22-20+8,0xffffffffffffffffn,true);
  const bad=path.join(directory,'bad-offset.zip'),fd=fs.openSync(bad,'wx');
  try{fs.writeSync(fd,damaged,0,damaged.length,5*1024**3);}finally{fs.closeSync(fd);}
  await assert.rejects(Z.instagramThreads(instrumentedFile(bad)),/범위/);
  console.log('300 MiB ZIP and 5 GiB ZIP64 imported by bounded reads; malformed ZIP64 offset rejected');
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
}

async function instagramStates(){
 const fs=require('node:fs'),vm=require('node:vm');
 const at=(y,m)=>new Date(y,m-1,3,9,0).getTime();
 const json=(title,msgs)=>Buffer.from(JSON.stringify({title,participants:[{name:'A'},{name:'B'}],messages:msgs.map(([s,t],i)=>({sender_name:s,timestamp_ms:t+i*60000,content:'x'}))}));
 const prefix='your_instagram_activity/messages/inbox/';
 const archive=zip([
  {name:prefix+'ok_1/message_1.json',bytes:json('Ready',[['A',at(2026,3)],['B',at(2026,3)]])},
  {name:prefix+'old_2/message_1.json',bytes:json('Old',[['A',at(2024,5)],['B',at(2024,5)]])},
  {name:prefix+'solo_3/message_1.json',bytes:json('Solo',[['A',at(2026,4)],['B',at(2025,4)]])},
  {name:prefix+'bad_4/message_1.json',bytes:Buffer.from('{broken')}
 ]);
 const results=[],scope={ChatZip:Z,ChatParser:P,TextDecoder,self:{postMessage:r=>results.push(r)},importScripts:()=>{}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../assets/js/parse/parse-worker.js','utf8'),scope);
 const send=async data=>{await scope.self.onmessage({data});return results.pop();};
 const listed=await send({files:[new File([archive],'Instagram.zip')],format:'auto',chooseInstagram:true});
 const by=Object.fromEntries(Array.from(listed.threads,t=>[t.title,t]));
 assert.equal(by.Ready.state,'ok');assert.equal(by.Ready.messages,2);
 assert.equal(by.Old.state,'old');assert.equal(by.Old.last,'2024-05-03');
 assert.equal(by.Solo.state,'solo');
 assert.equal(listed.threads.find(t=>t.id.endsWith('bad_4')).state,'bad');
 const failed=await send({thread:by.Old.id});
 assert.equal(failed.failedThread,by.Old.id);assert.match(failed.error,/2026/);
 assert.equal((await send({thread:by.Ready.id})).chat.msgs.length,2);
 console.log('Instagram room states and retry after a failed room passed');
}

const assert=require('node:assert/strict'),Z=require('./zip.js'),P=require('./parse.js');
const {deflateRawSync,inflateRawSync}=require('node:zlib');
// Build minimal standard ZIP with real central and local records.
function zip(entries){
  const bytes=[],directory=[];
  const put=(arr,n,len)=>{for(let i=0;i<len;i++)arr.push((n>>>(8*i))&255);};
  const ascii=s=>Array.from(s,c=>c.charCodeAt(0));
  for(const e of entries){
    const name=ascii(e.name),plain=e.bytes,method=e.method||0,packed=method===8?deflateRawSync(plain):plain,crc=Z.crc32(plain),offset=bytes.length,flags=e.flags||0;
    put(bytes,0x04034b50,4);put(bytes,20,2);put(bytes,flags,2);put(bytes,method,2);put(bytes,0,4);put(bytes,crc,4);put(bytes,packed.length,4);put(bytes,plain.length,4);put(bytes,name.length,2);put(bytes,0,2);bytes.push(...name,...packed);
    put(directory,0x02014b50,4);put(directory,20,2);put(directory,20,2);put(directory,flags,2);put(directory,method,2);put(directory,0,4);put(directory,crc,4);put(directory,packed.length,4);put(directory,plain.length,4);put(directory,name.length,2);put(directory,0,2);put(directory,0,2);put(directory,0,2);put(directory,0,2);put(directory,0,4);put(directory,offset,4);directory.push(...name);
  }
  const start=bytes.length;bytes.push(...directory);put(bytes,0x06054b50,4);put(bytes,0,4);put(bytes,entries.length,2);put(bytes,entries.length,2);put(bytes,directory.length,4);put(bytes,start,4);put(bytes,0,2);return Uint8Array.from(bytes);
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
 const inflate=async b=>Uint8Array.from(inflateRawSync(b));
 assert.equal(String.fromCharCode(...await Z.readChat(compressed,inflate)),raw);
 // Native browser decompression is tested when runtime supports deflate-raw.
 let native=false;try{new DecompressionStream('deflate-raw');native=true;}catch{}
 if(native)assert.equal(String.fromCharCode(...await Z.readChat(compressed)),raw);
 assert.throws(()=>Z.locate(zip([extra])));
 assert.throws(()=>Z.locate(zip([{name:'_chat.txt',bytes},{name:'other/_chat.txt',bytes}])));
 assert.throws(()=>Z.locate(zip([{name:'_chat.txt',bytes,flags:1}])));
 assert.throws(()=>Z.locate(archive.slice(0,-1)));
 const damaged=zip([{name:'_chat.txt',bytes}]);damaged[39]^=1;
 await assert.rejects(()=>Z.readChat(damaged));
 await assert.rejects(()=>Z.readChat(compressed,async()=>Uint8Array.of(0)));
 console.log('WhatsApp ZIP fixtures passed');
}
if(require.main===module)run().then(instagramArchive).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={run,zip};

async function instagramArchive(){
 const fs=require('node:fs'),vm=require('node:vm'),ts=new Date(2026,1,1,9,0).getTime();
 const json=(title,sender,offset)=>Buffer.from(JSON.stringify({title,participants:[{name:'A'},{name:'B'}],
   messages:[{sender_name:sender,timestamp_ms:ts+offset,content:'Fixture '+sender}]}));
 const prefix='your_instagram_activity/messages/inbox/';
 const modern=(sender,time)=>'<div class="_a6-g"><div class="_a6-h">'+sender+'</div><div class="_a6-p">HTML message</div><div class="_a72d">Feb 1, 2026, 9:0'+time+' am</div></div>';
 const archive=zip([
  {name:prefix+'same_100/message_2.json',bytes:json('Same','B',0),method:8},
  {name:prefix+'same_100/message_1.json',bytes:json('Same','A',60000)},
  {name:prefix+'same_100/photos/attachment.jpg',bytes:Buffer.from([1]),flags:1},
  {name:prefix+'same_200/message_1.html',bytes:Buffer.from('<title>Same</title>'+modern('B',0)+modern('A',1)),method:8},
  {name:'__MACOSX/'+prefix+'ignored/message_1.json',bytes:Buffer.from('invalid')}
 ]);
 const threads=Z.instagramThreads(archive);
 assert.equal(threads.length,2);
 assert.deepEqual(threads[0].entries.map(e=>e.index),[1,2]);
 const results=[],scope={ChatZip:Z,ChatParser:P,TextDecoder,self:{postMessage:r=>results.push(r)},importScripts:()=>{}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/parse-worker.js','utf8'),scope);
 const file=new File([archive],'Instagram.zip');
 const send=async data=>{await scope.self.onmessage({data});return results.pop();};
 const listed=await send({files:[file],format:'auto',chooseInstagram:true});
 assert.deepEqual(Array.from(listed.threads,t=>t.title),['Same','Same']);
 assert.equal(listed.threads[0].messages,undefined);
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

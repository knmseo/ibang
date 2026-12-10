/* Browser/Node parsers. Input is exported text, not uploaded to a server. */
(function(root){
'use strict';
const BASE=Date.UTC(2026,0,1), END=Date.UTC(2027,0,1);
const clean=s=>String(s??'').replace(/^\uFEFF/,'').replace(/[\u200e\u200f\u202a-\u202e]/g,'');
function stamp(y,m,d,h=0,mi=0,ap=''){
  y=+y;m=+m;d=+d;h=+h;mi=+mi;
  if(y<100)y+=2000;
  if(ap){if(h<1||h>12)return null;h=h%12+(/오후|pm/i.test(ap)?12:0);}
  if(h>23||mi>59||m<1||m>12||d<1||d>31)return null;
  const ms=Date.UTC(y,m-1,d,h,mi),dt=new Date(ms);
  return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?Math.floor((ms-BASE)/60000):null;
}
function date(s,order='ymd'){
  const x=clean(s).trim().match(/^(\d{1,4})[.\/년-]\s*(\d{1,2})[.\/월-]\s*(\d{1,4})(?:일|\.)?/);
  if(!x)return null;
  if(x[1].length===4||order==='ymd')return [+x[1],+x[2],+x[3]];
  return order==='dmy'?[+x[3],+x[2],+x[1]]:[+x[3],+x[1],+x[2]];
}
function time(s){
  const x=clean(s).trim().match(/^(?:(오전|오후|AM|PM)\s*)?(\d{1,2}):(\d{2})(?::\d{2})?\s*(오전|오후|AM|PM)?$/i);
  return x?[+x[2],+x[3],x[1]||x[4]||'']:null;
}
function combine(d,t){return d&&t?stamp(...d,...t):null;}
const isInvitation=s=>/^(?:초대(?:했습니다|하였습니다|되었습니다)?[.!]?|[^\n]+님이\s+[^\n]*초대(?:했습니다|하였습니다|했어요|하셨습니다)[.!]?|[^\n]+님을\s+초대(?:했습니다|하였습니다)[.!]?|(?:you|.+?) (?:invited|added) .+?(?: to (?:the|this) (?:group|chat))?[.!]?)$/iu.test(String(s??'').trim());
function classification(s){
  const a=clean(s).trim();
  if(/^(?:삭제된 메시지입니다\.?|메시지가 삭제되었습니다\.?|This message was deleted|You deleted this message|This message was unsent)$/i.test(a))return null;
  if(/^(?:사진(?:\s*\d+장)?|동영상|파일(?::.*)?|음성메시지|<Media omitted>|<attached:.*>|image omitted|video omitted|audio omitted|document omitted|画像|写真|動画)$/i.test(a))return 'photo';
  if(/^(?:[\[<(（]\s*)?(?:이모티콘|스티커|emoticon|sticker(?: omitted)?|スタンプ)(?:\s*[\])>）])?$/iu.test(a))return 'emoticon';
  return 'text';
}
function finalize(rows,name){
  let firstObserved=null,firstMessage=null;
  const people=[],map=new Map(),msgs=[];
  for(const r of rows.sort((a,b)=>a.t-b.t)){
    if(!Number.isFinite(r.t)||!r.name)continue;
    const type=r.type||classification(r.text);if(!type)continue;
    const n=clean(r.name).trim();if(!n)continue;
    const invitation=type==='text'&&isInvitation(r.text);
    const observed={t:r.t,name:n,type:invitation?'system':type,...(type==='text'&&!invitation?{text:Array.from(clean(r.text)).slice(0,180).join('')}:{})};
    if(!firstObserved)firstObserved=observed;
    if(invitation)continue;
    if(!firstMessage)firstMessage=observed;
    if(r.t<0||r.t>=(END-BASE)/60000)continue;
    if(!map.has(n)){map.set(n,people.length);people.push(n);}
    const photoMatch=clean(r.text).trim().match(/^사진(?:\s*(\d+)장)?$|^(?:画像|写真|image omitted)$/i);
    const photoCount=type==='photo'?(Number.isInteger(r.photoCount)?r.photoCount:photoMatch?Number(photoMatch[1]||1):0):undefined;
    msgs.push({a:map.get(n),t:r.t,type,...(type==='text'?{text:clean(r.text)}:{}),...(type==='photo'?{photoCount}:{})});
  }
  if(msgs.length<2||people.length<2)throw Error('2026년 대화 메시지와 참여자 2명 이상이 필요합니다. 파일 형식과 날짜를 확인해 주세요.');
  return {room:{name:clean(name||'우리 방').trim()||'우리 방',firstObserved,firstMessage},people,msgs};
}
function csv(s){
  const rows=[];let row=[],v='',quoted=false;
  for(let i=0;i<s.length;i++){const ch=s[i];if(ch==='"'){if(quoted&&s[i+1]==='"'){v+='"';i++;}else quoted=!quoted;}
    else if(!quoted&&ch===','){row.push(v);v='';}
    else if(!quoted&&ch==='\n'){row.push(v.replace(/\r$/,''));rows.push(row);row=[];v='';}
    else v+=ch;
  }
  if(v||row.length){row.push(v.replace(/\r$/,''));rows.push(row);}if(quoted)throw Error('CSV 따옴표 형식 오류');return rows;
}
function kakaoCSV(s){
  const rows=csv(clean(s)),headers=(rows.shift()||[]).map(x=>x.trim().toLowerCase());
  const idx=keys=>headers.findIndex(h=>keys.includes(h));
  const di=idx(['date','datetime','time','날짜','시간','일시']), ni=idx(['user','name','sender','이름','보낸 사람','사용자']), mi=idx(['message','text','메시지','내용']);
  if(Math.min(di,ni,mi)<0)throw Error('카카오톡 CSV의 날짜/이름/메시지 열을 찾을 수 없습니다.');
  return rows.map(r=>{const x=(r[di]||'').match(/^(\d{4}[-.\/]\s*\d{1,2}[-.\/]\s*\d{1,2})[ T]\s*(.*)$/);return {t:x?combine(date(x[1]),time(x[2])):null,name:r[ni],text:r[mi]||''};});
}
function lines(s,format,order){
  const rows=[];let day=null,last=null;
  function push(t,name,text){last={t,name,text};rows.push(last);}
  for(const l of clean(s).split(/\r?\n/)){
    let x;
    if(format==='kakao'){
      x=l.match(/^\s*(?:-+\s*)?(\d{4}[.년\/-]\s*\d{1,2}[.월\/-]\s*\d{1,2}(?:일|\.)?)(?:\s*[가-힣]{1,4}요일)?\s*(?:-+)?\s*$/);
      if(x){day=date(x[1]);last=null;continue;}
      x=l.match(/^\[([^\]]+)\]\s*\[([^\]]+)\]\s?(.*)$/);
      if(x&&day){push(combine(day,time(x[2])),x[1],x[3]);continue;}
      x=l.match(/^(\d{4}[.년\/-]\s*\d{1,2}[.월\/-]\s*\d{1,2}(?:일|\.)?)\s+((?:오전|오후|AM|PM)?\s*\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM))?)\s*,\s*(.+?)\s*:\s?(.*)$/i);
      if(x){push(combine(date(x[1]),time(x[2])),x[3],x[4]);continue;}
      x=l.match(/^(\d{4}[.년\/-]\s*\d{1,2}[.월\/-]\s*\d{1,2}(?:일|\.)?)\s+((?:오전|오후|AM|PM)?\s*\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM))?)\s*,\s*(.+)$/i);
      if(x&&isInvitation(x[3])){push(combine(date(x[1]),time(x[2])),'시스템',x[3]);last=null;continue;}
    }else if(format==='line'){
      x=l.match(/^(\d{4}[.\/-]\s*\d{1,2}[.\/-]\s*\d{1,2})(?:\s*[（(]?.*?[）)]?)?$/);
      if(x){day=date(x[1]);last=null;continue;}
      x=l.match(/^([^\t]+)\t([^\t]+)\t(.*)$/);
      if(x&&day){push(combine(day,time(x[1])),x[2],x[3]);continue;}
    }else if(format==='whatsapp'){
      x=l.match(/^\[?(\d{1,4}[.\/-]\d{1,2}[.\/-]\d{1,4}),?\s+((?:\d{1,2}:\d{2}(?::\d{2})?)(?:\s*[AP]M)?)\]?\s*(?:-\s*)?(.*)$/i);
      if(x){const y=x[3].match(/^(.+?):\s(.*)$/);last=null;if(y)push(combine(date(x[1],order),time(x[2])),y[1],y[2]);continue;}
    }
    if(isInvitation(l)){last=null;continue;}
    if(/(?:님이 (?:들어왔습니다|나갔습니다|초대했습니다)|메시지가 삭제되었습니다|end-to-end encrypted|joined using|left the group)/i.test(l)){last=null;continue;}
    if(last)last.text+='\n'+l;
  }
  return rows;
}
function decodeMeta(s){s=String(s??'');if(!/[\u0080-\u00ff]/.test(s)||/[\u0100-\uffff]/.test(s))return s;try{return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(s,c=>c.charCodeAt(0)));}catch(e){return s;}}
function instagram(files){
  const rows=[];let name='',signature=null;
  for(const f of files){const j=JSON.parse(clean(f.text));if(!Array.isArray(j.messages))throw Error('Instagram message_*.json 파일을 선택하세요.');
    const sig=(j.participants||[]).map(p=>decodeMeta(p.name)).sort().join('\u0000');
    if(signature!==null&&sig!==signature)throw Error('같은 대화방의 JSON 파일만 선택하세요.');signature=sig;
    name=name||decodeMeta(j.title||'');
    for(const m of j.messages){if(!m.sender_name||!Number.isFinite(m.timestamp_ms)||m.is_unsent)continue;
      const dt=new Date(m.timestamp_ms),t=stamp(dt.getFullYear(),dt.getMonth()+1,dt.getDate(),dt.getHours(),dt.getMinutes());
      const media=['photos','videos','audio_files','files','gifs'].some(k=>m[k]?.length);
      const type=media?'photo':m.sticker?'emoticon':m.content?'text':null;
      if(type)rows.push({t,name:decodeMeta(m.sender_name),text:decodeMeta(m.content||''),type,photoCount:Array.isArray(m.photos)?m.photos.length:0});
    }
  }
  return {rows,name};
}
function parse(files,format='auto',order='dmy'){
  if(!Array.isArray(files)||!files.length)throw Error('파일을 선택해 주세요.');
  const first=files[0],s=clean(first.text);let name='',rows;
  if(format==='auto'){
    if(/\.json$/i.test(first.name))format='instagram';
    else if(/\.csv$/i.test(first.name))format='kakao';
    else if(/^\[.+?\]\s*\[(?:오전|오후|\d)/m.test(s)||/\d{4}년\s*\d+월\s*\d+일.*(?:오전|오후)/m.test(s))format='kakao';
    else if(/^\d{1,2}:\d{2}\t/m.test(s))format='line';
    else format='whatsapp';
  }
  if(format==='instagram'){const r=instagram(files);rows=r.rows;name=r.name;}
  else{
    if(files.length!==1)throw Error('텍스트/CSV는 대화방 파일 하나만 선택하세요.');
    if(format==='kakao'){rows=/\.csv$/i.test(first.name)?kakaoCSV(s):lines(s,'kakao',order);name=(s.match(/^(.+?)(?: 님과 카카오톡 대화| 카카오톡 대화)/m)||[])[1];}
    else if(format==='line'||format==='whatsapp')rows=lines(s,format,order);
    else throw Error('지원하지 않는 형식입니다.');
  }
  return finalize(rows,name||first.name.replace(/\.[^.]+$/,'').replace(/^message_\d+$/,'우리 방'));
}
const api={parse};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChatParser=api;
})(typeof self!=='undefined'?self:this);

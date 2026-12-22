/* 정리 작업용 기준선: 같은 대화를 넣으면 화면에 나가는 결과(통계 카드 · 발급 · 인증서 · 기록실 · 대결)가 한 글자도 안 바뀌는지 해시로 확인.
   node golden.test.js          → 기준선과 비교
   node golden.test.js --write  → 기준선 다시 씀 (결과를 일부러 바꿨을 때만)
   다르면 /tmp/ibang-golden/<이름>.json 에 지금 결과를 남겨 diff로 볼 수 있음 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
/* 엔진이 '오늘'(D+며칠 · 기준일)을 쓰므로 날짜를 고정해야 기준이 날마다 안 바뀜 */
{const RealDate=Date,NOW=RealDate.UTC(2026,11,22,3,0);global.Date=class extends RealDate{constructor(...a){if(a.length)super(...a);else super(NOW);}static now(){return NOW;}};}
const E=require('../assets/js/engine/engine.js'),P=require('../assets/js/parse/parse.js');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js/engine/data.js'),'utf8'),ctx);const TD=ctx.window.TD;
const FILE=path.join(__dirname,'golden.json'),write=process.argv.includes('--write');

/* 키 순서와 상관없이 같은 JSON */
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.keys(v).sort().reduce((o,k)=>(o[k]=stable(v[k]),o),{}):v;
const sha=v=>crypto.createHash('sha256').update(JSON.stringify(stable(v))).digest('hex');

/* 샘플 방을 카카오톡 모바일 내보내기 글로 바꿔 파서까지 거치게 함 */
function kakaoText(chat){
 const two=n=>String(n).padStart(2,'0');
 return chat.msgs.map(m=>{
  const d=new Date(Date.UTC(2026,0,1)+m.t*60000),h=d.getUTCHours(),ap=h<12?'오전':'오후',h12=h%12||12;
  const body=m.type==='photo'?'사진':m.type==='emoticon'?'이모티콘':m.text;
  return d.getUTCFullYear()+'. '+(d.getUTCMonth()+1)+'. '+d.getUTCDate()+'. '+ap+' '+h12+':'+two(d.getUTCMinutes())+', '+chat.people[m.a]+' : '+body;
 }).join('\n');
}

function pipeline(chat){
 const db={serials:{},counter:38411};
 const computed=E.compute(chat),cards=E.statsCards(chat,computed);
 const result=E.runRecap(chat,TD,db,{computed,deadline:Infinity,withQuotes:true});
 const snapshot=E.snapshot(result,cards);
 const issued=result.people.map((p,i)=>E.issuePerson(result,TD,db,i));
 return {cards,snapshot,issued,quotes:result.quotes||null,citations:result.citations||null,battle:result.battle||null,db};
}

const cases={};
for(const k of ['group','duo']){
 const chat=E.gen(E.ROOMS[k]);
 cases['sample-'+k]=()=>pipeline(chat);
 cases['upload-'+k]=()=>pipeline(P.parse([{name:'KakaoTalk_'+k+'.txt',text:kakaoText(chat)}],'auto'));
}

const want=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE,'utf8')):{};
const got={};let bad=0;
for(const [name,run] of Object.entries(cases)){
 const out=run();got[name]=sha(out);
 if(!write&&want[name]!==got[name]){
  bad++;fs.mkdirSync('/tmp/ibang-golden',{recursive:true});
  fs.writeFileSync('/tmp/ibang-golden/'+name+'.json',JSON.stringify(stable(out),null,1));
  console.log('changed:',name,'→ /tmp/ibang-golden/'+name+'.json');
 }
}
if(write){fs.writeFileSync(FILE,JSON.stringify(got,null,1)+'\n');console.log('golden written',Object.keys(got).length);}
else{assert.equal(bad,0,bad+' golden outputs changed');console.log('golden outputs unchanged ('+Object.keys(got).length+' rooms)');}

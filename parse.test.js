const assert=require('node:assert/strict'),P=require('./parse.js'),E=require('./engine.js');
const mk=(text,name='chat.txt')=>[{text,name}];
const examples=[
 ['kakao',mk('2026년 1월 2일 금요일\n[가] [오전 9:00] 안녕\n두번째 줄\n[나] [오전 9:01] 사진')],
 ['kakao',mk('2026년 1월 2일 오전 9:00, 가 : 안녕\n2026년 1월 2일 오전 9:01, 나 : 사진')],
 ['kakao',mk('Date,User,Message\n2026-01-02 09:00:00,가,"안녕, 친구"\n2026-01-02 09:01:00,나,사진','chat.csv')],
 ['line',mk('2026/01/02(금)\n09:00\t가\t안녕\n09:01\t나\t사진')],
 ['whatsapp',mk('02/01/2026, 09:00 - 가: 안녕\n02/01/2026, 09:01 - 나: <Media omitted>')],
 ['whatsapp',mk('[02/01/2026, 9:00:00 AM] 가: 안녕\n[02/01/2026, 9:01:00 AM] 나: 사진')],
 ['instagram',mk(JSON.stringify({title:'우리 방',participants:[{name:'가'},{name:'나'}],messages:[{sender_name:'나',timestamp_ms:new Date(2026,0,2,9,1).getTime(),photos:[{}]},{sender_name:'가',timestamp_ms:new Date(2026,0,2,9,0).getTime(),content:'안녕'}]}),'message_1.json')]
];
for(const [format,files] of examples){
 const chat=P.parse(files,format,'dmy');assert.equal(chat.people.length,2);assert.equal(chat.msgs.length,2);
 assert.equal(chat.msgs[1].type,'photo');assert.equal(chat.msgs[1].t-chat.msgs[0].t,1);
 assert.equal(E.statsCards(chat).length,8);
}
for(const k of ['group','duo']){const c=E.gen(E.ROOMS[k]);const cards=E.statsCards(c);assert.equal(cards.length,8);assert.equal(cards[0].total,c.msgs.length);}
assert.throws(()=>P.parse(mk('garbage'),'kakao'));
console.log('parser/statistics fixtures passed');

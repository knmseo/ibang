/* 유행어 카드(engine-stats.js)가 쓰는 말 다루기: 누구나 쓰는 말 목록, 여러 낱말을 한 말로 묶는 열쇠, 첫 글자 줄임말.
   예전 recap.js에서 옮김(Hans 12-23, 최고의 순간 엔진을 지우면서) */
(function (root) {
  'use strict';
  const COMMON=new Set(['그래','아니','안녕','진짜','뭐야','근데','그럼','일단','오케이','그니까','그냥','그치','아하','고마워','사랑해','잘자','좋아','알겠어','화이팅','미안','나도','맞아','왜요','어때','대박','헐','레전드','인정','엥','몰라','아닝','배고파','이거','그러게','뭔데','그래요','왔어','머야','뭐함','뭐해','어디야','밥먹어','굿나잇','맞지','아냐','엥','그러냐','근디',
    /* 누구나 쓰는 인사 · 감정 · 맞장구 (유행어가 아님) */
    '사랑해','사랑해요','고마워요','감사합니다','감사해요','미안해','미안해요','죄송합니다','보고싶어','보고싶다','잘자요','굿밤','좋은아침','좋은 아침','생일축하해','축하해','축하해요','수고했어','수고했어요','수고하셨습니다','수고',
    '파이팅','힘내','졸려','졸리다','피곤해','피곤하다','배고프다','배고프네','배불러','맛있겠다','맛있다','귀여워','귀엽다','웃기다','웃겨','어떡해','어떡하지','잠깐만','잠만','미쳤다','미쳤어','미친','개웃기네','어이없네','어이없다','희한하네',
    '당연하지','그러니까','그니깐','아니야','아니에요','몰라요','모르겠어','알겠습니다','넵','네네','넹','응응','웅','콜','고고','가자','가즈아','집가자','출발','도착','다왔어','곧가','지금가','뭐하냐','뭐하니','자니','자?','일어났어','좋다','싫어','싫다','괜찮아','괜찮아요','최고','짱','굿','오키','오키오키','ㅇㅋ','ㄱㄱ','ㄴㄴ','ㅇㅇ']);
  /* 여러 낱말 유행어: 조사를 떼고 붙임(분위기가 좋아 · 분위기는 좋아 → 분위기좋), 첫 글자만 모은 줄임말(분좋)도 같은 말로 봄 */
  const PARTICLE=/(?:이랑|에서|으로|하고|은|는|이|가|을|를|도|만|의|에|로|랑|요)$/u;
  const phraseParts=toks=>toks.map((t,k)=>k<toks.length-1&&t.length>2&&PARTICLE.test(t)?t.replace(PARTICLE,''):t);
  const phraseKey=toks=>{const p=phraseParts(toks);return p.slice(0,-1).join('')+p[p.length-1].charAt(0);};
  const phraseAbbr=toks=>phraseParts(toks).map(t=>t.charAt(0)).join('');
  /* ---------- 일본어 방 (Hans 12-24) ----------
     대화 언어는 가나(ひらがな · カタカナ)와 한글 글자를 세어 정함. 가나가 한글보다 많고 100자 이상이면 일본어 방.
     분석은 한 번에 한 방씩이라 setLang으로 정해 두고, 웃음 · 울음 · 낱말 자르기를 그 언어로 씀 */
  let LANG='ko';
  function chatLang(chat){
    if(chat&&chat._lang)return chat._lang;
    let ko=0,ja=0;const msgs=(chat&&chat.msgs)||[],step=Math.max(1,Math.floor(msgs.length/5000));
    for(let i=0;i<msgs.length;i+=step){const m=msgs[i];if(!m||m.type!=='text')continue;const t=String(m.text||'');ko+=(t.match(/[가-힣ㄱ-ㅎㅏ-ㅣ]/gu)||[]).length;ja+=(t.match(/[\u3041-\u3096\u30a1-\u30fa\u30fc]/gu)||[]).length;}
    const lang=ja>=100&&ja>ko?'ja':'ko';
    if(chat)try{Object.defineProperty(chat,'_lang',{value:lang,enumerable:false,configurable:true});}catch(e){}
    return lang;
  }
  const setLang=l=>{LANG=l==='ja'?'ja':'ko';};
  /* 웃음: 한국어는 ㅋ 한 글자 = 1. 일본어는 笑 · 草 · 😂 = 1, w 줄은 글자 수(ｗｗｗ = 3, ㅋㅋㅋ와 같게). 영어 낱말 속 w는 뺌 */
  const JA_LAUGH=()=>/笑|草|😂|🤣|(?<![A-Za-zＡ-Ｚａ-ｖｘ-ｚ])[wｗ]+(?![A-Za-zＡ-Ｚａ-ｖｘ-ｚ])/gu;
  const laughN=s=>{s=String(s||'');if(LANG!=='ja')return(s.match(/ㅋ/gu)||[]).length;let q=0;for(const m of s.matchAll(JA_LAUGH()))q+=/^[wｗ]+$/u.test(m[0])?m[0].length:1;return q;};
  const hasLaugh=s=>LANG==='ja'?JA_LAUGH().test(String(s||'')):/[ㅋㅎ]{2}/u.test(String(s||''));
  const onlyLaugh=s=>{s=String(s||'');return LANG==='ja'?s.replace(JA_LAUGH(),'').replace(/[\s!?！？。、.,~〜ー]+/gu,'')===''&&laughN(s)>0:/^\s*[ㅋㅎ!?.,~\s]+\s*$/u.test(s);};
  const SAD_JA=/泣|😭|😢|ぴえん|つらい|辛い|悲しい|；；|;;|ｸﾞｽﾝ/u;
  const hasSad=s=>LANG==='ja'?SAD_JA.test(String(s||'')):/[ㅠㅜ]/u.test(String(s||''));
  /* 일본어는 띄어쓰기가 없어 낱말을 Intl.Segmenter로 자름. 조사 · 맞장구 같은 흔한 말은 뺌 */
  const JA_STOP=new Set('これ それ あれ どれ ここ そこ あそこ この その あの どの こと もの ため よう そう こう ああ どう です ます でした ました ない なか なる なっ なり なく する して した しよ しょう しな され させ いる いた いく いっ いう いい よね よな だよ だね だな だっ だろ でも けど から まで など って とか じゃ じゃん やっ やつ あっ ある あり おれ おまえ わたし ぼく あなた きみ みんな うん ええ はい いや まあ ちょっと ほんと 本当 マジ まじ やば やばい すごい めっちゃ 今日 明日 昨日 今 時間 自分 なに 何 なん なんか ほう 感じ わかる 分かる わかった 了解 おけ おっけ オッケー ありがとう ありがと ごめん お疲れ おつかれ よろしく おはよう おやすみ'.split(' '));
  let SEG=null;try{SEG=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter('ja',{granularity:'word'}):null;}catch(e){}
  function words(lower){
    lower=String(lower||'');
    if(LANG!=='ja'||!SEG)return lower.match(/[\p{L}]{2,}/gu)||[];
    const out=[];
    for(const g of SEG.segment(lower)){if(!g.isWordLike)continue;const w=g.segment;if([...w].length<2||JA_STOP.has(w)||/^[\u3041-\u3096]{2}$/u.test(w)||/^[wｗ草笑]+$/u.test(w)||/^\d/.test(w))continue;out.push(w);}
    return out;
  }
  ['笑','www','草','了解','おけ','オッケー','ありがとう','ありがと','ごめん','おやすみ','おはよう','お疲れ','おつかれ','それな','たしかに','まじで','マジで','やばい','すごい','うける','ウケる','かわいい','いいね','よろしく','なるほど','ほんとに','本当に','そうなん','わかる','えー','うん'].forEach(w=>COMMON.add(w));
  const api={memeCommon:COMMON,phraseKey,phraseAbbr,chatLang,setLang,lang:()=>LANG,laughN,hasLaugh,onlyLaugh,hasSad,words,jaStop:JA_STOP};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Phrases=api;
})(typeof self!=='undefined'?self:globalThis);

/* 이방뭐야 인증서 발급 엔진 (목업용). 브라우저와 node 둘 다에서 동작. */
(function (root) {
  'use strict';

  // ---------- 공통 유틸 ----------
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const { fnv, median } = (typeof module !== 'undefined' && module.exports ? require('../core/util.js') : root.IBUtil);
  const fmt = (n) => (typeof n === 'number' ? (Number.isInteger(n) ? n.toLocaleString('ko-KR') : n.toLocaleString('ko-KR', { maximumFractionDigits: 1 })) : n);
  const BASE_DAY = Date.UTC(2026, 0, 1);
  function dayInfo(d) { const dt = new Date(BASE_DAY + d * 86400000); return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, da: dt.getUTCDate(), wd: dt.getUTCDay() }; }
  const dateLabel = (d) => { const x = dayInfo(d); return x.mo + '월 ' + x.da + '일'; };

  // ---------- 사전 ----------
  const TYPOS = [['됬', '됐'], ['몇일', '며칠'], ['할께', '할게'], ['어의없', '어이없'], ['금새', '금세'], ['왠만', '웬만'], ['오랫만', '오랜만'], ['희안', '희한'], ['역활', '역할'], ['어떻해', '어떡해'], ['설겆이', '설거지'], ['않되', '안 돼']];
  const EMOTE_WORDS = new Set(['이모티콘','이모지','스티커','움짤','emoticon','emoticons','emoji','sticker','stickers','omitted','gif','スタンプ','絵文字']);
  const EVERYDAY = ['그럼','그래','그래도','그런데','그러니까','그러면','그렇게','이렇게','저렇게','어떻게','왜냐면','우리','너무','지금','이제','나도','너도','아니야','아니면','진짜로','완전','정말','엄청','조금','약간','많이','다들','같이','혼자',
    '언제','어디','뭐야','뭐해','뭐지','뭐가','뭔가','무슨','그게','이게','저게','이건','그건','저건','여기','거기','저기','이번','다음','저번','오늘은','내일은','지금은','아까','이따','나중에','먼저','빨리','천천히',
    '맞아','맞아요','맞지','그치','그쵸','응응','웅웅','ㅇㅇ','네네','넵넵','알겠어','알았어','알겠습니다','감사합니다','고마워','고맙습니다','미안','미안해','죄송합니다','괜찮아','괜찮아요','좋아','좋다','좋아요','싫어',
    '했어','했는데','하고','해서','하면','하자','해야','하는데','할게','할까','했다','한다','했지','하네','하지','하기','하려고','있는','있고','있음','없음','없는','없고','되는','되면','된다','됐어','같은','같이','보고','봤어','보자','보면',
    '가자','갈게','가는','왔어','오는','먹고','먹자','먹을','근데요','그리고요','아니요','이모티콘','사진','동영상','삭제된','메시지입니다','님이','들어왔습니다','나갔습니다','ㄹㅇ','ㅋㅋㅋ','ㅎㅎㅎ','ㅠㅠ','ㅜㅜ',
    '그래서요','그러게','그니까','근까','암튼','아무튼','일단','혹시','제발','대박','헐','와우','오케이','ㅇㅋ','오키','넹','네','응','웅','어어','아아','음음','흠','에이','야야','너는','저는','우리는','걔는','그냥요','진짜요','완전히',
    '줄게','얘기해','생각','해줘','해봐','알려줘','보내줘','갔어','했음','있어서','없어서','그래야','되나','될까','해도','하면서','했는데요','시간','오늘도','내일도','어제는','요즘','이거는','그거는','근데이제','하나','두개','이상','정도','때문에','그래서그런지','어쩌다','갑자기','다시','계속','항상','매일','자주'];
  const KW = {
    dog: ['강아지', '댕댕이', '멍멍', '산책', '犬', 'わんこ', '散歩'], animal: ['강아지', '고양이', '냥이', '댕댕이', '햄스터', '동물원', '犬', '猫', 'ねこ', 'わんこ', '動物園'],
    alcohol: ['소주', '맥주', '한잔', '술', '와인', '飲み会', 'ビール', '酒', '乾杯', '居酒屋', 'ハイボール'], music: ['노래', '음악', '플리', '콘서트', '가수', '歌', '音楽', 'ライブ', 'カラオケ', '推し曲'], battery: ['배터리', '충전기', '폰 꺼질', '充電', 'バッテリー', 'モバブ'],
    thanks: ['고마워', '감사', '땡큐', '고맙', 'ありがとう', 'ありがと', '感謝', 'サンキュー'], cheer: ['화이팅', '파이팅', '힘내', '응원', '頑張れ', 'がんばれ', 'ファイト', '応援'], hello: ['잘 지내', '밥은', '괜찮아?', '컨디션', '元気?', '元気？', '大丈夫?', '大丈夫？', '体調'],
    settle: ['인당', '각자', 'n빵', 'N빵', '정산', '割り勘', '精算', '一人', 'ずつ'], account: ['계좌', '송금', '입금', '送金', '振込', 'PayPay'], amount: ['원씩', '만원', '천원', '円ずつ', '千円', '万円'],
    /* 방 이름 주제 (20대 단톡에서 흔한 것들. 기준은 ROOM_CAL로 방 158개 분포에서 잡음) */
    game: ['게임', '롤하', '롤 하', '랭겜', '피시방', 'PC방', '배그', '발로란트', '듀오 ㄱ', '롤 ㄱ', 'ゲーム', 'スプラ', 'ポケモン', 'ガチャ', 'ランクマ', 'ゲーセン'], food: ['치킨', '배달', '야식', '떡볶이', '마라탕', '배민', '맛집', 'ラーメン', '焼肉', 'ウーバー', '出前', '寿司', 'ランチ'],
    gym: ['헬스', '운동', '하체', '러닝', '필라테스', '오운완', '筋トレ', 'ジム', 'ランニング', 'ヨガ'], study: ['시험', '과제', '공부', '도서관', '중간고사', '기말', '독서실', '試験', 'テスト', '課題', '勉強', '図書館', 'レポート'],
    love: ['연애', '소개팅', '썸타', '썸 타', '남친', '여친', '애인', '恋愛', '合コン', '彼氏', '彼女', '好きな人', 'デート'], travel: ['여행', '비행기', '숙소', '항공권', '공항', '旅行', '飛行機', 'ホテル', '空港', '新幹線'],
    stock: ['주식', '코인', '매수', '매도', '떡상', '떡락', '존버', '株', '仮想通貨', '投資', '爆上げ', '爆下げ'], sports: ['축구', '야구', '직관', '농구', '경기 봤', 'サッカー', '野球', 'バスケ', '観戦'],
    work: ['알바', '출근', '퇴근', '회사', '월급', '야근', 'バイト', '出勤', '退勤', '会社', '給料', '残業'], idol: ['덕질', '포카', '앨범', '팬싸', '최애', '推し', 'オタ活', 'ライブ', 'グッズ', '握手会'],
    coffee: ['커피', '카페', '아아', '스벅', '라떼', 'コーヒー', 'カフェ', 'スタバ', 'ラテ'], movie: ['영화', '드라마', '넷플', '왓챠', '정주행', '映画', 'ドラマ', 'ネトフリ', 'アニメ', '一気見'],
    shop: ['택배', '쿠팡', '장바구니', '주문했', '직구', '宅配', 'Amazon', 'アマゾン', '注文した', 'メルカリ'], army: ['군대', '휴가 나', '전역', '부대', '훈련소']
  };
  /* '술'은 낱말로만: 기술 · 수술 · 미술 · 마술 · 예술 · 학술 · 무술 · 화술 · 술술 · 술래 안의 술은 빼고 셈 */
  const SOLO = { '술': /(^|[^가-힣]|[^기수미마예학무화외심상요술])술(?!술|래|수|책|어)/u };
  const hasAny = (t, list) => list.some((w) => SOLO[w] ? SOLO[w].test(t) : t.indexOf(w) >= 0);
  const EMOJI_RE = /\p{Extended_Pictographic}/gu;
  const CHO_ONLY = /^[ㄱ-ㅎ]+$/;
  const ONE_SYL = ['응', '웅', '넵', '넹', 'ㅇㅇ', '네', '엉', 'ㅇㅋ'];

  /* ---------- 방 이름: '수식어 + 무리' (예: 새벽감성 애주가들) ----------
     통계적으로 고름: 각 특징(새벽 비율, ㅋ 밀도, 주제 빈도 …)을 방 158개 분포의 상위 20% 선(p80, ROOM_CAL)과 비교해
     그 방이 가장 튀는 특징을 씀. 20대 단톡은 술 · 초성 · 칼답이 흔해서 고정 기준으로는 거의 모든 방이 '애주가들' · '칼답하는'이 됐음.
     같은 특징도 이름 후보가 여럿이고 방마다 다르게(방 사람 + 메시지 수 해시) 고름. ROOM_CAL은 tools/room-cal.js로 다시 잴 수 있음(숫자 분포만 저장) */
  const ROOM_CAL={dawn:0.27,early:0.0044,eve:0.48,kk:0.56,ex:0.03,q:0.11,cho:0.13,tilde:0.012,emoticon:0.1,long:0.00041,photo:0.05,reply:4,slow:0.017,ell:0.0074,oneSyl:0.053,alcohol:8.3,animal:1.8,music:2.5,settle:3.5,battery:0.33,cheer:2.1,hello:0.52,thanks:3,game:2.2,food:1.4,gym:3.8,study:6.1,love:3.5,travel:4.7,stock:0.96,sports:1.9,work:2.4,idol:0.87,coffee:2.5,movie:1.9,shop:0.26,army:0.82}; /* 방 158개 p80 (2026-12-21). photo · emoticon은 표본 파일에 미디어 줄이 없어 예전 기준 유지 */
  const ROOM_ADJ={dawn:['새벽감성','새벽 세 시에도 깨어있는','불 꺼지면 시작하는','야행성'],early:['해 뜨면 깨는','아침형','알람보다 먼저 일어나는'],
    eve:['퇴근 후 출근하는','저녁마다 모이는','해 지면 시끄러운'],kk:['빵빵 터지는','ㅋ로 숨 쉬는','웃음 헤픈','ㅋㅋ 공장 돌리는'],ex:['목청 큰','느낌표 많은','텐션 높은'],
    q:['궁금한 게 많은','물음표 달고 사는','질문 많은'],cho:['초성으로 말하는','ㅇㅇ으로 대답하는','자음만 남은'],tilde:['말끝마다 물결치는','물결 타는','말끝이 늘어지는'],
    emoticon:['이모티콘으로 대답하는','이모티콘 부자인','말 대신 이모티콘 쓰는'],long:['장문 쓰는','논문 분량으로 쓰는','스크롤 길게 만드는'],
    photo:['일단 찍고 보는','갤러리 통째로 올리는','사진으로 말하는'],reply:['칼답하는','0.3초 만에 답하는','답장 빠른'],slow:['다음 날 답하는','느긋한','답장 숙성시키는'],
    ell:['말줄임표 많은','여운 남기는','말끝 흐리는'],oneSyl:['세 글자로 끝내는','단답형','짧고 굵은']};
  const ROOM_NOUN={alcohol:['애주가들','건배 동호회','해장 연구회','안주 평론가들','소맥 제조단'],animal:['동물 애호가들','집사 협회','댕냥이 팬클럽'],
    music:['음악 동호회','플리 공유단','노래방 원정대'],settle:['정산 요정들','N빵 위원회','총무 협회'],battery:['배터리 빈곤층','충전기 난민들'],cheer:['응원단','화이팅 공장'],
    hello:['안부 담당들','밥은 먹었냐 협회'],thanks:['고마움 품앗이단','감사 인사 공장'],game:['게임 길드','랭겜 원정대','PC방 동창회','듀오 결성단'],
    food:['야식 원정대','배달 VIP들','치킨 연구회','맛집 탐사대'],gym:['헬스 동호회','오운완 인증단','하체 미루는 모임'],study:['벼락치기 연합','시험 기간 생존자들','도서관 출석부'],
    love:['연애 상담소','소개팅 심사위원단','썸 분석반'],travel:['여행 계획단','항공권 검색 동호회','짐 싸는 모임'],stock:['개미 투자 클럽','떡상 기원단','존버 동호회'],
    sports:['직관 원정대','해설위원회','중계석 사람들'],work:['알바 노조','출근 거부단','월급날 기다리는 모임'],idol:['덕질 연합','포카 거래소','최애 수호단'],
    coffee:['카페인 중독자들','아아 동호회','카페 순례단'],movie:['넷플 시청단','정주행 클럽','영화 평론가들'],shop:['택배 기다리는 모임','장바구니 동호회'],
    army:['전역 카운트다운 클럽','휴가 기다리는 모임']};
  const ROOM_LABEL={alcohol:'술 이야기',animal:'동물 이야기',music:'음악 이야기',settle:'정산 이야기',battery:'배터리 이야기',cheer:'응원',hello:'안부',thanks:'고맙다는 말',
    game:'게임 이야기',food:'야식 · 배달 이야기',gym:'운동 이야기',study:'시험 · 과제 이야기',love:'연애 이야기',travel:'여행 이야기',stock:'주식 · 코인 이야기',sports:'스포츠 이야기',
    work:'알바 · 출근 이야기',idol:'덕질 이야기',coffee:'카페 이야기',movie:'영화 · 드라마 이야기',shop:'택배 · 쇼핑 이야기',army:'군대 이야기'};

  /* 일본어 방 이름 · 칭호 (Hans 12-24): 한국어 후보와 같은 자리(같은 번호)에 일본어 후보. 고르는 번호는 한국어와 같음 */
  const ROOM_ADJ_JA={dawn:['深夜テンションの','夜中の3時も起きてる','消灯してから始まる','夜行性の'],early:['日の出とともに起きる','朝型の','アラームより早起きの'],
    eve:['退勤後に出勤する','毎晩集まる','日が暮れるとうるさい'],kk:['爆笑が止まらない','笑いで息をする','笑いのツボが浅い','wwwを量産する'],ex:['声がでかい','！が多い','テンション高めの'],
    q:['気になることだらけの','？が手放せない','質問の多い'],cho:['略語でしゃべる','「うん」で返す','記号だけ残った'],tilde:['語尾が〜な','〜に乗る','語尾がのびる'],
    emoticon:['スタンプで返す','スタンプ持ちの','言葉のかわりにスタンプの'],long:['長文を書く','論文級に書く','スクロールを長くする'],
    photo:['とりあえず撮る','カメラロールごと上げる','写真で語る'],reply:['即レスの','0.3秒で返す','返信の早い'],slow:['翌日に返す','のんびりした','返信を熟成させる'],
    ell:['…が多い','余韻を残す','語尾をにごす'],oneSyl:['ひとことで終わる','短文派の','短くて濃い']};
  const ROOM_NOUN_JA={alcohol:['酒好きの会','乾杯同好会','二日酔い研究会','つまみ評論家たち','ハイボール製造団'],animal:['動物好きの会','飼い主協会','わんにゃんファンクラブ'],
    music:['音楽同好会','プレイリスト共有団','カラオケ遠征隊'],settle:['割り勘の妖精たち','割り勘委員会','会計係協会'],battery:['バッテリー貧困層','充電器難民'],cheer:['応援団','がんばれ工場'],
    hello:['安否確認係','「ご飯食べた？」協会'],thanks:['ありがとう持ち回り団','お礼工場'],game:['ゲームギルド','ランクマ遠征隊','ゲーセン同窓会','デュオ結成団'],
    food:['夜食遠征隊','出前VIP','唐揚げ研究会','グルメ探検隊'],gym:['筋トレ同好会','トレ後報告団','脚の日を先延ばしする会'],study:['一夜漬け連合','テスト期間サバイバー','図書館の出席簿'],
    love:['恋愛相談所','合コン審査員団','脈あり分析班'],travel:['旅行計画団','航空券検索同好会','荷造りの会'],stock:['個人投資家クラブ','爆上げ祈願団','ガチホ同好会'],
    sports:['現地観戦遠征隊','解説委員会','実況席の人たち'],work:['バイト組合','出勤拒否団','給料日を待つ会'],idol:['推し活連合','グッズ交換所','推し守護隊'],
    coffee:['カフェイン中毒者たち','アイスコーヒー同好会','カフェ巡礼団'],movie:['ネトフリ視聴団','一気見クラブ','映画評論家たち'],shop:['宅配を待つ会','カートに入れる同好会'],
    army:['除隊カウントダウンクラブ','休暇を待つ会']};
  const TITLE_ADJ_JA={dawn:[['夜中の3時も起きてる','夜を守る','消灯後に動き出す'],['23時には消灯する','早寝の','0時前に退勤する']],
    early:[['日の出前に起きる','朝型の','アラームより早い'],null],reply:[['0.3秒で返す','即レスの','通知が来た瞬間に返す'],['翌日に返す','返信を熟成させる','のんびり返す']],
    kk:[['笑いで息をする','笑いのツボが浅い','wwwを装填した'],['笑いを出し惜しむ','真顔の','表情を崩さない']],long:[['論文級に書く','長文を書く','スクロールを長くする'],null],
    short:[['ひとことで終わらせる','短文派の','短くて濃い'],null],photo:[['カメラロールごと上げる','とりあえず撮る','写真で語る'],null],
    burst:[['ひとりで10連投する','まとめて送る','連続発射する'],null],gap:[['ひと月単位で潜る','忘れたころに現れる','たまに出没する'],null],
    weekend:[['週末だけ出没する','週末に生き返る'],['平日だけ働く','週末は休む']],q:[['？が手放せない','気になることだらけの','質問の多い'],null],
    ex:[['！を連発する','テンション高めの','声がでかい'],null],cho:[['略語で会話する','記号だけで話す'],null],tilde:[['語尾が〜な','〜に乗る'],null],
    emoticon:[['スタンプで返す','スタンプ持ちの'],null],vol:[['休まずしゃべる','おしゃべりな','止まらない'],['読むだけの','静かに見守る','口数の少ない']]};
  const TITLE_NOUN_JA={top:['筆頭株主','最大株主','シェア1位'],lurk:['ROM専','静かな観察者','潜伏工作員'],start:['話題の供給元','会話の点火役','ネタ袋'],
    revive:['復活担当','沈黙クラッシャー','心肺蘇生担当'],close:['クローザー','終電担当','消灯係'],morning:['朝のアラーム','モーニングコール係'],long:['解説委員','論説委員','長文作家'],
    react:['リアクション部長','笑い担当','観客代表'],photo:['記録係','専属カメラマン','撮影係'],settle:['会計係','割り勘大臣','割り勘委員長'],ask:['質問担当','疑問の供給元']};
  const ROOM_LABEL_JA={alcohol:'お酒の話',animal:'動物の話',music:'音楽の話',settle:'割り勘の話',battery:'バッテリーの話',cheer:'応援',hello:'安否確認',thanks:'ありがとう',
    game:'ゲームの話',food:'夜食 · 出前の話',gym:'運動の話',study:'テスト · 課題の話',love:'恋愛の話',travel:'旅行の話',stock:'株 · 仮想通貨の話',sports:'スポーツの話',
    work:'バイト · 仕事の話',idol:'推し活の話',coffee:'カフェの話',movie:'映画 · ドラマの話',shop:'宅配 · 買い物の話',army:'軍隊の話'};
  function roomTraits(chat,c){
    const M=c.M,T=Math.max(1,M.reduce((a,p)=>a+p.msgs,0)),TX=Math.max(1,M.reduce((a,p)=>a+p.text,0)),S=k=>M.reduce((a,p)=>a+(p[k]||0),0);
    const kw=k=>M.reduce((a,p)=>a+(p.kw[k]||0),0)+(k==='settle'?M.reduce((a,p)=>a+(p.kw.account||0)+(p.kw.amount||0),0):0),kwd=k=>{const d=new Set();M.forEach(p=>{if(p.kwDays[k])p.kwDays[k].forEach(x=>d.add(x));});return d.size;};
    const pc=v=>Math.round(v*100)+'%',replies=[].concat(...M.map(p=>p.replies)),rm=replies.length>=30?median(replies):null;
    const adj={dawn:[S('dawn')/T,'새벽 메시지',pc(S('dawn')/T)],early:[S('early')/T,'새벽 5~6시 메시지',pc(S('early')/T)],eve:[S('eve')/T,'저녁 메시지',pc(S('eve')/T)],
      kk:[S('kk')/TX,'말풍선당 ㅋ',(S('kk')/TX).toFixed(1)+'개'],ex:[S('ex')/TX,'느낌표 말풍선',pc(S('ex')/TX)],q:[S('q')/TX,'물음표 말풍선',pc(S('q')/TX)],
      cho:[S('cho')/TX,'초성만 쓴 말풍선',pc(S('cho')/TX)],tilde:[S('tilde')/TX,'물결(~) 말풍선',pc(S('tilde')/TX)],emoticon:[S('emoticon')/T,'이모티콘',pc(S('emoticon')/T)],
      long:[S('long200')/TX,'200자 넘는 말풍선',fmt(S('long200'))+'개'],photo:[S('photos')/T,'사진',fmt(S('photos'))+'장'],
      reply:[rm==null?0:1/Math.max(.25,rm),'답장 중앙값',rm==null?'':rm+'분'],slow:[rm==null?0:rm/60,'답장 중앙값',rm==null?'':rm+'분'],
      ell:[S('ell')/TX,'말줄임표 말풍선',pc(S('ell')/TX)],oneSyl:[S('oneSylR')/Math.max(1,replies.length),'한두 글자 답장',pc(S('oneSylR')/Math.max(1,replies.length))]};
    const noun={};for(const k in ROOM_NOUN){const v=kw(k),d=kwd(k);noun[k]=[v>=8&&d>=4?v/T*1000:0,ROOM_LABEL[k],fmt(v)+'회 · '+d+'일'];}
    return {adj,noun};
  }
  /* ---------- 개인 칭호: 형용사(그 사람이 방 중앙값에서 가장 멀리 떨어진 습관, 위 · 아래 둘 다) + 명사(방에서 가장 앞서는 역할) ----------
     방 안에서 겹치지 않게: 역할은 앞선 정도가 큰 사람부터 하나씩 가져가고, 이미 나간 역할이면 다음으로 앞선 역할. 이름 후보는 여럿이고 사람마다 해시로 고름 */
  const TITLE_ADJ={dawn:[['새벽 3시에도 깨어있는','새벽을 지키는','불 꺼진 뒤 활동하는'],['밤 11시면 소등하는','일찍 자는','자정 전에 퇴근하는']],
    early:[['해 뜨기 전에 일어나는','아침형','알람보다 빠른'],null],reply:[['0.3초 만에 답하는','칼같이 답하는','알림 오자마자 답하는'],['다음 날 답장하는','답장 숙성시키는','느긋하게 답하는']],
    kk:[['ㅋ로 숨 쉬는','웃음 헤픈','ㅋㅋ 장전된'],['웃음 아끼는','진지한','표정 관리하는']],long:[['논문 분량으로 쓰는','장문 쓰는','스크롤 길게 만드는'],null],
    short:[['세 글자로 끝내는','단답형','짧고 굵은'],null],photo:[['갤러리를 통째로 올리는','일단 찍고 보는','사진으로 말하는'],null],
    burst:[['혼자 10연타 치는','몰아서 보내는','연속 발사하는'],null],gap:[['한 달씩 잠수 타는','잊을 만하면 나타나는','가끔 출몰하는'],null],
    weekend:[['주말에만 출몰하는','주말에 살아나는'],['평일에만 일하는','주말엔 쉬는']],q:[['물음표 달고 사는','궁금한 게 많은','질문 많은'],null],
    ex:[['느낌표 남발하는','텐션 높은','목청 큰'],null],cho:[['초성으로 대화하는','자음만 쓰는'],null],tilde:[['말끝마다 물결치는','물결 타는'],null],
    emoticon:[['이모티콘으로 대답하는','이모티콘 부자인'],null],vol:[['쉬지 않고 떠드는','말 많은','멈추지 않는'],['눈으로만 읽는','조용히 지켜보는','말 아끼는']]};
  const TITLE_NOUN={top:['대주주','최대 주주','지분 1위'],lurk:['눈팅 전문가','조용한 관찰자','잠복 요원'],start:['화제 공급처','대화 시동꾼','이야기 보따리'],
    revive:['부활 담당','정적 파괴자','심폐소생 담당'],close:['마무리 투수','막차 담당','불 끄는 사람'],morning:['아침 알람','모닝콜 담당'],long:['해설위원','논설위원','장문 작가'],
    react:['리액션 부장','웃음 담당','방청객 대표'],photo:['기록 담당','전속 사진사','찍사'],settle:['총무','정산 장관','N빵 위원장'],ask:['질문 담당','궁금증 공급처']};
  function personTitles(chat,c){
    const M=c.M,N=chat.people.length,msgs=chat.msgs,seed=fnv(chat.people.join('|')+'|'+msgs.length),act=M.map(p=>p.msgs>=30);
    if(N<2||act.filter(Boolean).length<2)return [];
    const runs=Array(N).fill(0),ends=Array(N).fill(0),revive=Array(N).fill(0),wk=Array(N).fill(0);
    for(let i=0,run=1;i<msgs.length;i++){const m=msgs[i],nx=msgs[i+1];
      if(nx&&nx.a===m.a&&nx.t-m.t<=2)run++;else{if(run>=5)runs[m.a]++;run=1;}
      if(!nx||nx.t-m.t>=SESSION_GAP)ends[m.a]++;if(i&&m.t-msgs[i-1].t>=1440)revive[m.a]++;
      const wd=dayInfo(Math.floor(m.t/1440)).wd;if(wd===0||wd===6)wk[m.a]++;}
    const T=M.reduce((a,p)=>a+p.msgs,0)||1,per=(p,k,d)=>(p[k]||0)/Math.max(1,d);
    const val=(p,i)=>({dawn:per(p,'dawn',p.msgs),early:per(p,'early',p.msgs),reply:p.replies.length>=10?1/Math.max(.25,median(p.replies)):null,kk:per(p,'kk',p.text),
      long:per(p,'long200',p.text),short:p.replies.length>=10?p.oneSylR/p.replies.length:null,photo:per(p,'photos',p.msgs),burst:runs[i]/Math.max(1,p.msgs)*100,
      gap:p.maxGap||0,weekend:wk[i]/Math.max(1,p.msgs),q:per(p,'q',p.text),ex:per(p,'ex',p.text),cho:per(p,'cho',p.text),tilde:per(p,'tilde',p.text),emoticon:per(p,'emoticon',p.msgs),vol:p.msgs/T*N});
    const V=M.map(val),med=k=>median(V.filter((v,i)=>act[i]&&v[k]!=null).map(v=>v[k]))||0;
    const MED={};for(const k in TITLE_ADJ)MED[k]=med(k);
    const share=(arr,i)=>{const t=arr.reduce((a,b,j)=>a+(act[j]?b:0),0);return t?arr[i]/t-1/N:0;};
    const roles={top:M.map(p=>p.msgs),start:M.map(p=>p.sess),revive,close:ends,morning:M.map(p=>p.amFirst),long:M.map(p=>p.long200),react:M.map(p=>p.kk),photo:M.map(p=>p.photos),
      settle:M.map(p=>(p.kw.settle||0)+(p.kw.account||0)),ask:M.map(p=>p.q)};
    const out=[],taken=new Set(),cand=[];
    M.forEach((p,i)=>{if(!p.msgs)return;
      for(const k in roles){const sc=share(roles[k],i);if(sc>0)cand.push({i,k,sc});}
      if(act[i])cand.push({i,k:'lurk',sc:Math.max(0,1/N-p.msgs/T)*.9});});
    cand.sort((a,b)=>b.sc-a.sc);const role=M.map((p,i)=>p.msgs&&!act[i]?'lurk':null);
    for(const x of cand){if(role[x.i]||taken.has(x.k))continue;role[x.i]=x.k;taken.add(x.k);}
    /* 역할이 모자라면(사람이 많은 방) 그 사람이 가장 앞선 역할을 겹쳐 쓰고, 이름 후보를 바꿔 칭호가 겹치지 않게 함 */
    M.forEach((p,i)=>{if(p.msgs&&!role[i]){const x=cand.find(y=>y.i===i);role[i]=x?x.k:'top';}});
    const usedT=new Set();
    M.forEach((p,i)=>{if(!p.msgs)return;const k=role[i]||'top',h=(salt)=>fnv(seed+'|'+chat.people[i]+'|'+salt);
      let best=null;if(act[i])for(const a in TITLE_ADJ){const v=V[i][a],m=MED[a];if(v==null||(!m&&!v))continue;const z=Math.log((v+m*.1+1e-6)/(m*1.1+1e-6)),dir=z>0?0:1;
        if(!TITLE_ADJ[a][dir]||Math.abs(z)<Math.log(1.5))continue;if(!best||Math.abs(z)>best.z)best={a,dir,z:Math.abs(z)};}
      const AL=best?TITLE_ADJ[best.a][best.dir]:(act[i]?['꾸준한','성실한','자리를 지키는','늘 그 자리에 있는']:['조용히 지켜보는','눈으로만 읽는','가끔 들르는','읽고 지나가는','숨어 있는']);
      const NL=k==='lurk'?TITLE_NOUN.lurk.concat(['유령 회원','방청객']):TITLE_NOUN[k];let title='',ia=0,in0=0;
      for(let t=0;t<AL.length*NL.length;t++){ia=(h('a')+t)%AL.length;in0=(h('n')+Math.floor(t/AL.length))%NL.length;const a0=AL[ia],n0=NL[in0];title=a0+' '+n0;const tok=w=>new Set(w.match(/[가-힣]{2}/gu)||[]),ta=tok(a0);if(!usedT.has(title)&&![...tok(n0)].some(x=>ta.has(x)))break;}
      const ALJ=best?TITLE_ADJ_JA[best.a][best.dir]:(act[i]?['安定の','まじめな','いつもいる','いつもその場にいる']:['静かに見守る','読むだけの','たまに寄る','読んで通りすぎる','隠れている']);
      const NLJ=k==='lurk'?TITLE_NOUN_JA.lurk.concat(['幽霊部員','観客']):TITLE_NOUN_JA[k];
      const title_ja=(ALJ[ia%ALJ.length]||'')+(NLJ[in0%NLJ.length]||'');
      usedT.add(title);out.push({i,name:chat.people[i],title,title_ja,habit:best?best.a:null,above:best?best.dir===0:null,role:k});});
    return out;
  }
  function roomName(chat,c){
    const N=chat.people.length,{adj,noun}=roomTraits(chat,c),seed=fnv(chat.people.join('|')+'|'+chat.msgs.length);
    const rank=o=>Object.entries(o).filter(([,v])=>v[2]!=='').map(([k,[v,label,value]])=>({k,score:v/ROOM_CAL[k],label,value})).sort((a,b)=>b.score-a.score||(a.k<b.k?-1:1));
    const A=rank(adj),Nn=rank(noun),pick=(list,salt)=>list[fnv(seed+'|'+salt)%list.length];
    const a=A[0]&&A[0].score>=1?A[0]:null,n=Nn[0]&&Nn[0].score>=1?Nn[0]:null;
    const adjName=a?pick(ROOM_ADJ[a.k],a.k):pick(['수다스러운','오늘도 떠드는','꾸준히 모이는'],'a0');
    const nounName=n?pick(ROOM_NOUN[n.k],n.k):pick(N===2?['단짝','콤비','짝꿍','듀오']:(a&&a.k==='photo'?['사진 동호회','찍사 모임']:['수다 동호회','단톡 공동체','수다 연합','이야기 클럽']),'n0');
    const adjJa=a?pick(ROOM_ADJ_JA[a.k],a.k):pick(['おしゃべりな','今日もしゃべる','いつも集まる'],'a0');
    const nounJa=n?pick(ROOM_NOUN_JA[n.k],n.k):pick(N===2?['相棒','コンビ','名コンビ','デュオ']:(a&&a.k==='photo'?['写真同好会','撮影係の会']:['おしゃべり同好会','グループトーク共同体','おしゃべり連合','トーククラブ']),'n0');
    const used=[a,n].filter(Boolean),nm=x=>(ROOM_ADJ[x.k]||ROOM_NOUN[x.k])[0];
    return {kind:'roomName',name:adjName+' '+nounName,name_ja:adjJa+nounJa,titles:personTitles(chat,c),tags:used.map(x=>({label:x.label,value:x.value,label_ja:ROOM_LABEL_JA[x.k]})),
      traits:A.slice(0,6).concat(Nn.filter(x=>x.score>0).slice(0,4)).map(x=>({name:nm(x),label:x.label,value:x.value,times:Math.round(x.score*10)/10})),people:N,members:chat.people.slice()};
  }
  function statsCards(chat,c=compute(chat),options={}){
    const {fixed,pool}=statCandidates(chat,c,options),chosen=[],ORDER=STATS.order,on=k=>STATS.on[k]!==false;
    chosen.push(...pool.filter(x=>on(x.kind)).sort((a,b)=>ORDER.indexOf(a.kind)-ORDER.indexOf(b.kind)));
    return fixed.filter(x=>on(x.kind)).concat(chat.msgs.length>=100?[roomName(chat,c)]:[],chosen);
  }

  // ---------- 발급 ----------
  const ratio = (a, b) => (b ? a / b : 0);
  const r1 = (x) => Math.round(x * 10) / 10;
  function issuersOf(s) { return s.issuers.split(',').map(x=>x.trim()); }
  function makeLook(fp,TD,db) {
    const award = ['골드 포일', '샴페인 골드', '앤티크 골드', '화이트 골드', '골드 기요셰', '실버 크롬', '플래티넘', '브러시드 실버', '실버 기요셰', '실버 펄'];
    const fins = TD.finishes; const main = fins.slice(0, 50).map((f) => f[0]); const paper = fins.slice(57).map((f) => f[0]);
    function look(who, e, issuer) {
      const h = fnv(fp + '|' + who + '|' + e.s.id); const pool = e.s.type === '표창장' ? award : e.s.type === '질병' ? paper : main;
      const fname = pool[h % pool.length]; const f = fins.find((x) => x[0] === fname);
      const key = fp + '|' + who + '|' + e.s.id + (issuer && issuer !== issuersOf(e.s)[0] ? '|' + issuer : ''); let fresh = false;
      if (!(key in db.serials)) { db.serials[key] = ++db.counter; fresh = true; }
      const art = 1 + (fnv(key + 'n') % 99), par = 1 + (fnv(key + 'm') % 20);
      return { finish: fname, bg: f[1], holo: f[2], ink: f[3], paper: e.s.type === '질병', noise: 1 + ((h >>> 7) % 100), edge: 1 + ((h >>> 14) % 10), serial: db.serials[key], fresh: fresh, article: '제' + art + '조 제' + par + '항' };
    }
    return look;
  }
  function issuePerson(result,TD,db,recipient,min=FUN_MIN){
    const p=result.people[recipient];
    if(!result.recap||!Number.isInteger(recipient)||!p)throw Error('발급받을 사람을 선택해 주세요.');
    const look=makeLook(result.fp,TD,db);
    /* 한 사람 최대 3장, 가장 웃긴(점수 높은) 것만: 첫 장 뒤로는 0.85 미만이면 뺌 */
    const top=p.evals.slice().sort((a,b)=>b.score-a.score||a.sequence-b.sequence).filter((e,k)=>k<PER_PERSON&&(k===0||e.score>=min));
    const automatic=top.map(main=>({main,issuer:issuersOf(main.s)[0],versions:[],look:look(p.name,main)}));
    const fallback=p.msgs>0&&!automatic.length?{kind:'observer',rid:'C00',title:'대화 참여 인증서',
      issuer:'단톡방 인사처',type:'인증서',copy:'이 방의 대화에 참여한 기록을 인증합니다.',
      stats:[['메시지',p.msgs],['활동일',p.days+'일']],reason:'기록된 메시지 1개 이상',
      look:look(p.name,{s:{id:'C00',type:'인증서'}})}:null;
    return {...p,automatic,rep:automatic[0]||null,list:automatic.slice(1),fallback};
  }
  const PER_PERSON=3,FUN_MIN=.85;
  /* 사람마다 발급 정보(참여 인증서 · 표지). 최고의 순간은 뺌(Hans 12-23) — 칭호 표시에 쓰는 사람 정보만 */
  function issuePeople(result,TD,db){
    const people=result.people.map((p,i)=>p.msgs>0?issuePerson(result,TD,db,i):null);
    return {people:people.filter(Boolean)};
  }
  /* 시상식 + 칭호 티켓 (awards.js). text는 기기 안 인용(quotes._awards) */
  function issueAwards(result,TD,db,text){
    const AW=typeof module!=='undefined'&&module.exports?require('./awards.js'):root.Awards;
    if(!AW||!result)return {awards:[],titles:{}};
    const look=makeLook(result.fp,TD,db);
    return AW.issue(result,text||{},(who,e)=>look(who,e));
  }
  /* 톡방 이름 인증서: 팩 첫 장. 제목 = 방 이름(예: 새벽감성 애주가들), 부제 = 방 사람들 */
  function issueRoom(result,TD,db,card){
    if(!card||card.kind!=='roomName')return null;
    const people=result.people.map(p=>p.name),who=people.join(' · '),main={s:{id:'RN',type:'인증서'}};
    return {kind:'room',rid:'RN',title:card.name,type:'인증서',issuer:'단톡방 작명소',name:who,people,
      copy:'위 대화방은 '+(card.tags.map(t=>t.label+' '+String(t.value).split(' · ')[0]).join(', ')||'한 해의 대화')+'의 기록으로 보아 이 이름으로 부르기로 합니다.',
      stats:card.tags.map(t=>[t.label,t.value]),reason:'말투 하나 + 주제 하나 (예전 인증서 기준 대비 배수)',look:makeLook(result.fp,TD,db)(who,main)};
  }
  /* 올해 가장 웃긴 대화: 점수가 가장 높은 장면의 인용(기기 안 인용에서). 전화번호 · 링크 · 이메일 · 긴 숫자는 가림 */
  const maskLine=t=>String(t||'').replace(/https?:\/\/\S+|www\.\S+/gi,'(링크)').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'(이메일)').replace(/01[016789][- ]?\d{3,4}[- ]?\d{4}|0[789]0[- ]?\d{4}[- ]?\d{4}/g,'(전화번호)').replace(/\d[\d -]{8,}\d/g,'(번호)').replace(/([ㅋㅎㅠㅜ])\1{3,}/g,'$1$1$1');
  function snapshot(result,cards){
    const {chat,c,fp,people,battle,evals,isDuo,deferred,recap}=result;/* awards는 아래에서 result.awards로 */
    const cleanBattle=battle?{...battle,rounds:battle.rounds.map(({show,...r})=>({...r,showA:r.a==null?'':show(r.a),showB:r.b==null?'':show(r.b)}))}:null;
    return JSON.parse(JSON.stringify({
      version:SNAPSHOT_VERSION,cards:cards.filter(c=>c.kind!=='memes').map(({excerpt,word,words,lines,messages,...card})=>card),result:{chat:{room:{name:chat.room.name},people:chat.people,msgs:[{t:chat.msgs[0].t},{t:chat.msgs[chat.msgs.length-1].t}]},
      c:{room:{total:c.room.total}},fp,people,battle:cleanBattle,evals,isDuo,deferred,recap,awards:result.awards||{}}
    }));
  }

  const ELIGIBILITY=Object.freeze({messages:100,days:3});
  /* 저장 형식 버전은 config.js 한 곳에서 */
  const SNAPSHOT_VERSION=(typeof module!=='undefined'&&module.exports?require('../core/config.js'):root.IB_CONFIG).snapshotVersion;
  /* rev 12-23b: 주소(해시)를 바꿔 옛 캐시를 버리게 함 */
  function runRecap(chat,TD,db,{computed,deadline=Infinity,stage=()=>{},withQuotes=false}={}){
    /* 최고의 순간 엔진(장면 찾기)은 뺌(Hans 12-23). 남은 것: 사람 정보, 1:1 대결, 시상식 + 칭호 */
    const c=computed||compute(chat),M=c.M,isDuo=chat.people.length===2;
    const fp=fnv('ibang-salt|'+chat.msgs.slice(0,50).map(m=>m.a+'@'+m.t).join(',')).toString(16);
    stage(3);
    const people=chat.people.map((name,i)=>({name,i,msgs:M[i].msgs,days:M[i].days.size,eligible:M[i].msgs>0,
      evals:[],rep:null,list:[],automatic:[],fallback:null}));
    stage(4);
    const battle=isDuo&&M.every(m=>m.msgs>=ELIGIBILITY.messages&&m.days.size>=ELIGIBILITY.days)?verdict(M,c,chat):null;
    stage(5);
    /* 시상식(듀오 · 방장 · 생사확인) + 칭호: 숫자는 결과에, 인용 · 칭호 글자는 기기 안 인용(quotes._awards)에 */
    const AW=typeof module!=='undefined'&&module.exports?require('./awards.js'):root.Awards;
    const aw=AW?AW.compute(chat):null;
    const result={chat,c,fp,people,battle,evals:[],isDuo,deferred:true,recap:true,awards:aw?aw.awards:{}};
    if(!withQuotes)return result;
    const quotes={};
    if(aw)quotes._awards=aw.text;
    return {...result,quotes,citations:{},scenePlan:[]};
  }


  /* 나눠 둔 엔진 파일 (engine-*.js) */
  const part = name => typeof module !== 'undefined' && module.exports ? require('./engine-' + name + '.js') : root.EngineParts[name];
  const { ROOMS, gen } = part('sample')({ ONE_SYL, TYPOS, pick, rng });
  const { SESSION_GAP, STATS, compute, monthComparisons, spacingCounts, spamCounts, statCandidates, weekdayPattern } = part('stats')({ BASE_DAY, CHO_ONLY, EMOJI_RE, EMOTE_WORDS, EVERYDAY, KW, ONE_SYL, TYPOS, dayInfo, hasAny, maskLine, median });
  const { verdict } = part('battle')({ r1, ratio });

  const api = { ROOMS, gen, compute, roomTraits, ROOM_CAL, statsCards, statCandidates, spacingCounts, weekdayPattern, monthComparisons, spamCounts, runRecap, snapshot, issuePerson, issueRoom, issuePeople, issueAwards, STATS, fmt, dateLabel, SNAPSHOT_VERSION };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);

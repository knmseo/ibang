/* 처음 온 사람 안내 (디자인, Hans 12-24): '예시로 먼저 체험해보기'를 누르면
   카카오톡 · 인스타그램 · 라인에서 대화를 내보내고 파일 창에서 찾는 과정을 작은 폰 화면 움직임으로 보여 준 뒤,
   예시 방(stats.html?room=group)의 결과로 넘어감. 단계 글은 가이드(guide/kakaotalk · instagram · line)와 같은 내용.
   앱 로고 · 실제 화면은 쓰지 않고 단순한 모양으로만 그림 */
(function () {
  var btn = document.querySelector('[data-tour]');
  if (!btn) return;
  var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var LG = (window.IB && IB.lang) || 'ko';
  /* 안내 창 전용 번역 (Hans 12-24: 일본어 · 영어 화면에서도 단계 글과 폰 화면이 그 말로). [영어, 일본어] */
  var TR = {
    '우리 방': ['Our chat', 'うちらのトーク'], '오늘 저녁 뭐 먹지': ['What’s for dinner', '今日の夜なに食べる？'], '치킨 ㄱ': ['Chicken?', 'ラーメン行こ'], 'ㅋㅋㅋ 또?': ['lol again?', 'www またー？'], '또 ㅇㅇ': ['yep again', 'またｗ'], '콜': ['deal', 'りょ'],
    '채팅방 오른쪽 위 메뉴(≡)': ['Menu (≡) at the top right of the chat', 'トークルーム右上のメニュー（≡）'],
    '아래쪽 톱니바퀴(설정)': ['Gear (Settings) at the bottom', '下の歯車（設定）'],
    '대화 내용 내보내기': ['Export Chats', 'トーク内容をエクスポート'],
    '채팅방 설정': ['Chatroom Settings', 'トークルーム設定'], '채팅방 이름': ['Chatroom Name', 'トークルーム名'], '현재 채팅방 배경화면': ['Wallpaper', '背景画面'], '알림음': ['Notification Sound', '通知音'], '채팅방 나가기': ['Leave Chatroom', 'トークルームを退出'],
    '모든 메시지 도큐멘트로 저장하기': ['Save All Messages as Document', 'すべてのメッセージをドキュメントとして保存'],
    '텍스트 메시지만 보내기': ['Send Text Messages Only', 'テキストメッセージのみ送信'],
    '모든 메시지 내부저장소에 저장': ['Save All Messages to Internal Storage', 'すべてのメッセージを内部ストレージに保存'],
    '텍스트만 보내기': ['Send Text Only', 'テキストのみ送信'],
    '이방뭐야로 와서 파일 칸 누르기': ['Come back here and tap the file box', 'このサイトに戻ってファイル欄をタップ'],
    '파일 창 아래 ‘최근 항목’ 맨 위의 .zip': ['The top .zip under “Recents”', '「最近使った項目」のいちばん上の .zip'],
    '파일 창 아래 ‘최근 항목’ 맨 위의 .txt': ['The top .txt under “Recents”', '「最近使った項目」のいちばん上の .txt'],
    '‘최근’ 맨 위의 .txt': ['The top .txt under “Recent”', '「最近」のいちばん上の .txt'],
    '최근 항목': ['Recents', '最近使った項目'], '최근': ['Recent', '最近'], '둘러보기': ['Browse', 'ブラウズ'], '방금 전': ['Just now', 'たった今'], '어제': ['Yesterday', '昨日'], '3일 전': ['3 days ago', '3日前'],
    '사진_1203.jpg': ['photo_1203.jpg', '写真_1203.jpg'], '과제_최종.pdf': ['essay_final.pdf', 'レポート_最終.pdf'],
    '분석 시작': ['Start', '分析スタート'], '분석 시작 →': ['Start →', '分析スタート →'], '내 대화 올리기': ['Upload your chat', 'トークをアップ'], '눌러서 고르기': ['Tap to choose', 'タップして選ぶ'],
    '채팅방 서랍': ['Chatroom drawer', 'トークルームの引き出し'], '사진 · 동영상': ['Photos · Videos', '写真・動画'], '파일': ['Files', 'ファイル'], '링크': ['Links', 'リンク'],
    '우리 방의 이름': ['Our chat’s name', 'このトークの名前'], '치킨 또 시키는 방': ['The Chicken Again Chat', 'またラーメン行く部屋'], '칭호': ['Titles', '称号'], '시상식': ['Awards', '授賞式'], '통계': ['Stats', '統計'],
    '프로필 → 오른쪽 위 메뉴 → 계정 센터': ['Profile → menu at top right → Accounts Center', 'プロフィール → 右上のメニュー → アカウントセンター'],
    '설정': ['Settings', '設定'], '계정 센터': ['Accounts Center', 'アカウントセンター'], '알림': ['Notifications', '通知'], '개인정보 보호': ['Privacy', 'プライバシー'], '저장됨': ['Saved', '保存済み'],
    '내 정보 및 권한 → 내 정보 다운로드': ['Your information and permissions → Download your information', 'あなたの情報とアクセス許可 → 情報をダウンロード'],
    '내 정보 및 권한': ['Your information and permissions', 'あなたの情報とアクセス許可'], '내 정보 내보내기': ['Export your information', '情報をエクスポート'], '내 정보 다운로드': ['Download your information', '情報をダウンロード'], '활동 기록': ['Your activity', 'アクティビティ'],
    '정보 일부 다운로드 → 메시지만 체크': ['Some of your information → check Messages only', '一部の情報をダウンロード → メッセージだけチェック'],
    '정보 일부 다운로드': ['Some of your information', '一部の情報をダウンロード'], '메시지': ['Messages', 'メッセージ'], '게시물': ['Posts', '投稿'], '댓글': ['Comments', 'コメント'], '좋아요': ['Likes', 'いいね'],
    '형식 JSON · 기간 전체로 요청': ['Format JSON · Date range All time', '形式 JSON・期間 すべてでリクエスト'],
    '파일 옵션': ['File options', 'ファイルオプション'], '형식': ['Format', '形式'], '기간': ['Date range', '期間'], '전체': ['All time', 'すべて'], '미디어 화질': ['Media quality', 'メディア画質'], '낮음': ['Low', '低'], '파일 만들기': ['Create files', 'ファイルを作成'],
    '준비되면 알림 → .zip 내려받기': ['When it’s ready → download the .zip', '準備できたら通知 → .zip をダウンロード'],
    '다운로드': ['Downloads', 'ダウンロード'], '준비 완료': ['Ready', '準備完了'],
    '이방뭐야에 .zip 그대로 → 방 고르기': ['Upload the .zip as is → pick a chat', '.zip をそのままアップ → トークを選ぶ'],
    '대화방 오른쪽 위 메뉴(≡)': ['Menu (≡) at the top right of the chat', 'トーク右上のメニュー（≡）'],
    '설정 → 대화 내용 내보내기': ['Settings → Export chat history', '設定 → トーク履歴を送信'],
    '대화방 이름': ['Chat name', 'トーク名'], '대화 내용 삭제': ['Delete chat history', 'トーク履歴を削除'],
    '공유 창에서 ‘파일에 저장’': ['Save to Files in the share sheet', '共有画面で「“ファイル”に保存」'],
    '공유 목록에서 ‘내 파일에 저장’': ['Save to My Files from the share list', '共有リストで「ファイルに保存」'],
    '메일': ['Mail', 'メール'], '파일에 저장': ['Save to Files', '“ファイル”に保存'], '드라이브': ['Drive', 'ドライブ'], '내 파일에 저장': ['Save to My Files', 'ファイルに保存'], '이방뭐야': ['thisbang', 'イバンムォヤ'],
    '처음이세요? 1분이면 돼요': ['New here? It takes a minute', 'はじめてですか？1分でできます'], '닫기': ['Close', '閉じる'], '앱': ['App', 'アプリ'], '휴대폰': ['Phone', 'スマホ'],
    '카카오톡': ['KakaoTalk', 'カカオトーク'], '인스타그램': ['Instagram', 'Instagram'], '라인': ['LINE', 'LINE'], '아이폰': ['iPhone', 'iPhone'], '안드로이드': ['Android', 'Android'], '취소': ['Cancel', 'キャンセル'],
    '예시 방으로 결과 보기 →': ['See the sample result →', 'サンプルの結果を見る →'], '내 대화로 바로 하기': ['Try my own chat', '自分のトークでやってみる'], '끝! 이런 결과가 나와요': ['Done! You get results like this', '完了！こんな結果が出ます']
  };
  var T = function (s) { var r = LG !== 'ko' && TR[s]; return r ? r[LG === 'ja' ? 1 : 0] : (window.IB && IB.t ? IB.t(s) : s); };
  /* 파일 이름도 그 나라 앱이 만드는 모양으로 */
  var FN = { 'KakaoTalk_우리방.zip': ['KakaoTalk_OurChat.zip', 'KakaoTalk_うちら.zip'], 'KakaoTalk_Chat_우리방.txt': ['KakaoTalk_Chat_OurChat.txt', 'KakaoTalk_Chat_うちら.txt'], 'instagram-우리.zip': ['instagram-us.zip', 'instagram-us.zip'], '[LINE] 우리 방.txt': ['[LINE] Chat with Our chat.txt', '[LINE] うちらのトーク.txt'], '나의 iPhone › 카카오톡': ['On My iPhone › KakaoTalk', 'このiPhone内 › KakaoTalk'], '내 파일 › KakaoTalk › Chats': ['My Files › KakaoTalk › Chats', 'マイファイル › KakaoTalk › Chats'] };
  var F = function (s) { var r = LG !== 'ko' && FN[s]; return r ? r[LG === 'ja' ? 1 : 0] : s; };

  /* 화면 조각 */
  var bar = function (title, kind, right) { return '<div class="ph-bar ph-' + kind + '"><span class="ph-back">‹</span><b>' + esc(T(title)) + '</b><span class="ph-r">' + (right || '') + '</span></div>'; };
  var menu = '<span class="ph-menu"><i></i><i></i><i></i></span>';
  var chat = function (kind) {
    return bar('우리 방', kind, menu) + '<div class="ph-chat ph-c-' + kind + '">'+['오늘 저녁 뭐 먹지','치킨 ㄱ','ㅋㅋㅋ 또?','또 ㅇㅇ','콜'].map(function (t, k) { return '<p class="' + (k % 2 ? 'r' : 'l') + '">' + esc(T(t)) + '</p>'; }).join('')+'</div><div class="ph-input"></div>';
  };
  var list = function (title, kind, rows, hl) {
    return bar(title, kind) + '<ul class="ph-list">' + rows.map(function (r, i) { return '<li' + (i === hl ? ' class="hl"' : '') + '>' + esc(T(r)) + '</li>'; }).join('') + '</ul>';
  };
  var sheet = function (under, opts, hl) {
    return under + '<div class="ph-dim"></div><div class="ph-sheet">' + opts.map(function (o, i) { return '<p' + (i === hl ? ' class="hl"' : '') + '>' + esc(T(o)) + '</p>'; }).join('') + '<p class="cx">' + esc(T('취소')) + '</p></div>';
  };
  var files = function (title, path, name, meta, tabs) {
    return '<div class="ph-files"><div class="ph-fh"><b>' + esc(T(title)) + '</b>' + (path ? '<small>' + esc(F(path)) + '</small>' : '') + '</div>'
      + '<ul><li class="hl"><span class="fi">' + (/\.zip$/.test(name) ? 'ZIP' : /\.json$/.test(name) ? 'JSON' : 'TXT') + '</span><span><b>' + esc(name) + '</b><small>' + esc(T(meta)) + '</small></span></li>'
      + '<li><span class="fi o"></span><span><b>' + esc(T('사진_1203.jpg')) + '</b><small>' + esc(T('어제')) + '</small></span></li><li><span class="fi o"></span><span><b>' + esc(T('과제_최종.pdf')) + '</b><small>' + esc(T('3일 전')) + '</small></span></li></ul>'
      + (tabs ? '<div class="ph-ft"><span class="on">' + esc(T(tabs[0])) + '</span><span>' + esc(T(tabs[1])) + '</span></div>' : '') + '</div>';
  };
  var ib = function (picked) {
    return '<div class="ph-ib"><div class="ph-ibh"><b>' + esc(T('내 대화 올리기')) + '</b></div><div class="ph-drop' + (picked ? ' got' : '') + '"><span class="ar">↑</span><b>' + esc(picked ? F(picked) : T('눌러서 고르기')) + '</b></div><div class="ph-go' + (picked ? ' on' : '') + '">' + esc(T('분석 시작 →')) + '</div></div>';
  };
  var drawer = function (kind) {
    return chat(kind) + '<div class="ph-dim"></div><div class="ph-drawer"><b>' + esc(T('채팅방 서랍')) + '</b><p>' + esc(T('사진 · 동영상')) + '</p><p>' + esc(T('파일')) + '</p><p>' + esc(T('링크')) + '</p><span class="ph-gear">⚙</span></div>';
  };
  var done = '<div class="ph-done"><small>' + esc(T('우리 방의 이름')) + '</small><b>' + esc(T('치킨 또 시키는 방')) + '</b><div class="ph-chips"><span>' + esc(T('칭호')) + '</span><span>' + esc(T('시상식')) + '</span><span>' + esc(T('통계')) + '</span></div><div class="ph-bars"><i style="height:70%"></i><i style="height:42%"></i><i style="height:88%"></i><i style="height:30%"></i><i style="height:56%"></i></div></div>';
  var ig = function (title, rows, hl, extra) {
    return '<div class="ph-bar ph-ig"><span class="ph-back">‹</span><b>' + esc(T(title)) + '</b><span class="ph-r"></span></div><ul class="ph-list ph-l-ig">' + rows.map(function (r, i) { return '<li' + (i === hl ? ' class="hl"' : '') + '>' + r + '</li>'; }).join('') + '</ul>' + (extra || '');
  };

  /* 장면: [글, 화면, 누르는 자리(가로 %, 세로 %)] */
  var S = {
    kakao: function (os) {
      return [
        ['채팅방 오른쪽 위 메뉴(≡)', chat('kk'), [88, 8]],
        ['아래쪽 톱니바퀴(설정)', drawer('kk'), [86, 91]],
        ['대화 내용 내보내기', list('채팅방 설정', 'kk', ['채팅방 이름', '현재 채팅방 배경화면', '알림음', '대화 내용 내보내기', '채팅방 나가기'], 3), [50, 47]],
        os === 'ios'
          ? ['모든 메시지 도큐멘트로 저장하기', sheet(list('채팅방 설정', 'kk', ['채팅방 이름', '알림음', '대화 내용 내보내기'], 2), ['텍스트 메시지만 보내기', '모든 메시지 도큐멘트로 저장하기'], 1), [50, 82]]
          : ['모든 메시지 내부저장소에 저장', sheet(list('채팅방 설정', 'kk', ['채팅방 이름', '알림음', '대화 내용 내보내기'], 2), ['텍스트만 보내기', '모든 메시지 내부저장소에 저장'], 1), [50, 82]],
        ['이방뭐야로 와서 파일 칸 누르기', ib(), [50, 44]],
        os === 'ios'
          ? ['파일 창 아래 ‘최근 항목’ 맨 위의 .zip', files('최근 항목', '나의 iPhone › 카카오톡', 'KakaoTalk_우리방.zip', '방금 전', ['최근 항목', '둘러보기']), [50, 30]]
          : ['‘최근’ 맨 위의 .txt', files('최근', '내 파일 › KakaoTalk › Chats', 'KakaoTalk_Chat_우리방.txt', '방금 전'), [50, 30]],
        ['분석 시작', ib(os === 'ios' ? 'KakaoTalk_우리방.zip' : 'KakaoTalk_Chat_우리방.txt'), [50, 74]]
      ];
    },
    insta: function () {
      return [
        ['프로필 → 오른쪽 위 메뉴 → 계정 센터', ig('설정', [esc(T('계정 센터')), esc(T('알림')), esc(T('개인정보 보호')), esc(T('저장됨'))], 0), [50, 20]],
        ['내 정보 및 권한 → 내 정보 다운로드', ig('내 정보 및 권한', [esc(T('내 정보 내보내기')), esc(T('내 정보 다운로드')), esc(T('활동 기록'))], 1), [50, 30]],
        ['정보 일부 다운로드 → 메시지만 체크', ig('정보 일부 다운로드', ['<span class="ck on"></span>' + esc(T('메시지')), '<span class="ck"></span>' + esc(T('게시물')), '<span class="ck"></span>' + esc(T('댓글')), '<span class="ck"></span>' + esc(T('좋아요'))], 0), [50, 20]],
        ['형식 JSON · 기간 전체로 요청', ig('파일 옵션', [esc(T('형식')) + '<em>JSON</em>', esc(T('기간')) + '<em>' + esc(T('전체')) + '</em>', esc(T('미디어 화질')) + '<em>' + esc(T('낮음')) + '</em>'], 0, '<div class="ph-cta ig">' + esc(T('파일 만들기')) + '</div>'), [50, 84]],
        ['준비되면 알림 → .zip 내려받기', files('다운로드', '', 'instagram-우리.zip', '준비 완료'), [50, 30]],
        ['이방뭐야에 .zip 그대로 → 방 고르기', ib('instagram-우리.zip'), [50, 74]]
      ];
    },
    line: function (os) {
      return [
        ['대화방 오른쪽 위 메뉴(≡)', chat('ln'), [88, 8]],
        ['설정 → 대화 내용 내보내기', list('설정', 'ln', ['대화방 이름', '알림', '대화 내용 내보내기', '대화 내용 삭제'], 2), [50, 38]],
        os === 'ios'
          ? ['공유 창에서 ‘파일에 저장’', sheet(list('설정', 'ln', ['대화방 이름', '대화 내용 내보내기'], 1), ['메시지', '메일', '파일에 저장'], 2), [50, 79]]
          : ['공유 목록에서 ‘내 파일에 저장’', sheet(list('설정', 'ln', ['대화방 이름', '대화 내용 내보내기'], 1), ['이방뭐야', '드라이브', '내 파일에 저장'], 2), [50, 79]],
        ['이방뭐야로 와서 파일 칸 누르기', ib(), [50, 44]],
        [os === 'ios' ? '파일 창 아래 ‘최근 항목’ 맨 위의 .txt' : '‘최근’ 맨 위의 .txt', files(os === 'ios' ? '최근 항목' : '최근', '', '[LINE] 우리 방.txt', '방금 전', os === 'ios' ? ['최근 항목', '둘러보기'] : null), [50, 30]],
        ['분석 시작', ib('[LINE] 우리 방.txt'), [50, 74]]
      ];
    }
  };
  var APPS = [['kakao', '카카오톡'], ['insta', '인스타그램'], ['line', '라인']];
  var app = 'kakao', os = ios ? 'ios' : 'android', i = 0, timer = 0, dlg, scenes;

  function build() {
    dlg = document.createElement('dialog');
    dlg.id = 'tour'; dlg.className = 'tour'; dlg.setAttribute('aria-labelledby', 'tourT');
    dlg.innerHTML = '<div class="tr">'
      + '<header class="tr-hd"><h2 id="tourT">' + esc(T('처음이세요? 1분이면 돼요')) + '</h2><button type="button" class="tr-x" aria-label="' + esc(T('닫기')) + '"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></header>'
      + '<div class="tr-sw"><div class="tr-apps" role="tablist" aria-label="' + esc(T('앱')) + '">' + APPS.map(function (a) { return '<button type="button" role="tab" data-app="' + a[0] + '">' + esc(T(a[1])) + '</button>'; }).join('') + '</div>'
      + '<div class="tr-os" role="group" aria-label="' + esc(T('휴대폰')) + '"><button type="button" data-os="ios">' + esc(T('아이폰')) + '</button><button type="button" data-os="android">' + esc(T('안드로이드')) + '</button></div></div>'
      + '<div class="tr-stage"><div class="tr-phone" aria-hidden="true"><div class="tr-scr"></div></div><ol class="tr-steps" aria-live="polite"></ol></div>'
      + '<footer class="tr-ft"><a class="tr-go" href="stats.html?room=group">' + esc(T('예시 방으로 결과 보기 →')) + '</a><button type="button" class="tr-mine">' + esc(T('내 대화로 바로 하기')) + '</button></footer></div>';
    document.body.appendChild(dlg);
    dlg.querySelector('.tr-x').onclick = close;
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener('close', stop);
    dlg.querySelector('.tr-apps').onclick = function (e) { var b = e.target.closest('[data-app]'); if (b) { app = b.dataset.app; i = 0; render(); } };
    dlg.querySelector('.tr-os').onclick = function (e) { var b = e.target.closest('[data-os]'); if (b) { os = b.dataset.os; i = 0; render(); } };
    dlg.querySelector('.tr-steps').onclick = function (e) { var li = e.target.closest('li[data-i]'); if (li) { i = +li.dataset.i; show(true); } };
    dlg.querySelector('.tr-mine').onclick = function () { close(); var o = document.querySelector('[data-open]'); if (o) o.click(); };
    var stage = dlg.querySelector('.tr-phone'), x0 = null;
    stage.addEventListener('click', function () { i = (i + 1) % (scenes.length + 1); show(true); });
    stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { i = (i + (dx < 0 ? 1 : scenes.length)) % (scenes.length + 1); show(true); } }, { passive: true });
  }
  function render() {
    scenes = S[app](os); /* 마지막 '결과' 장면은 번호 없이 따로 붙임 */
    dlg.querySelectorAll('[data-app]').forEach(function (b) { var on = b.dataset.app === app; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    dlg.querySelector('.tr-os').hidden = app === 'insta';
    dlg.querySelectorAll('[data-os]').forEach(function (b) { b.classList.toggle('on', b.dataset.os === os); b.setAttribute('aria-pressed', b.dataset.os === os); });
    dlg.querySelector('.tr-scr').innerHTML = scenes.map(function (s, k) { return '<div class="sc sc-' + app + '" data-k="' + k + '">' + s[1] + (s[2] ? '<i class="tap" style="left:' + s[2][0] + '%;top:' + s[2][1] + '%"></i>' : '') + '</div>'; }).join('') + '<div class="sc sc-done" data-k="' + scenes.length + '">' + done + '</div>';
    dlg.querySelector('.tr-steps').innerHTML = scenes.map(function (s, k) { return '<li data-i="' + k + '"><span>' + (k + 1) + '</span>' + esc(T(s[0])) + '</li>'; }).join('') + '<li data-i="' + scenes.length + '" class="tr-last"><span>✓</span>' + esc(T('끝! 이런 결과가 나와요')) + '</li>';
    show(true);
  }
  function show(reset) {
    var n = scenes.length;
    dlg.querySelectorAll('.sc').forEach(function (el) { var k = +el.dataset.k; el.classList.toggle('on', k === i); el.classList.toggle('past', k < i); });
    dlg.querySelectorAll('.tr-steps li').forEach(function (li) { var k = +li.dataset.i; li.classList.toggle('on', k === i); li.classList.toggle('done', k < i); });
    dlg.querySelector('.tr-go').classList.toggle('pulse', i === n);
    /* 저절로 다음 장면 (2.4초, 결과 장면은 3.6초). 손대면 그 자리부터 다시 셈 */
    stop(); if (dlg.open !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setTimeout(function () { i = i >= n ? 0 : i + 1; show(); }, i === n ? 3600 : 2400);
  }
  function stop() { clearTimeout(timer); timer = 0; }
  function open() { if (!dlg) build(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); i = 0; render(); }
  function close() { stop(); if (dlg.open) dlg.close(); }
  btn.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(); });
  window.IBTour = { open: open };
})();

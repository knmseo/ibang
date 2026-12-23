/* 인앱 브라우저(카카오톡 · 인스타그램 등 앱 안에서 열린 화면) 알아보기 + 기본 브라우저로 옮기기 (Hans 12-23).
   왜: 공유 링크는 대부분 카카오톡 안에서 열림. 거기서는 대화를 내보내려고 채팅방으로 가면 이 화면이 닫히고,
   사진 저장 · 앱 설치도 막힐 수 있음. 기본 브라우저로 옮겨 두면 내보낸 뒤 돌아와서 바로 파일을 고를 수 있음.
   IB.inApp           'kakao' | 'instagram' | 'facebook' | 'line' | 'naver' | ''
   IB.inAppName       화면에 쓸 앱 이름 ('카카오톡' …)
   IB.canOpenOutside  주소를 그대로 들고 나갈 방법이 있는지
   IB.openOutside(u)  기본 브라우저에서 u(기본: 지금 주소)를 엶. 시도했으면 true
   주소의 # 뒤(공유 링크의 내용 · 열쇠)는 서버로 가면 안 되므로 쿼리로 바꿔 넘기지 않음. # 를 그대로 실어 보낼 수 있는 방법만 씀 */
(function () {
  var IB = window.IB = window.IB || {};
  var ua = navigator.userAgent || '';
  var app = /KAKAOTALK/i.test(ua) ? 'kakao' : /Instagram/i.test(ua) ? 'instagram' : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'facebook' : /\bLine\//i.test(ua) ? 'line' : /NAVER\(inapp/i.test(ua) ? 'naver' : '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/i.test(ua);
  IB.inApp = app;
  IB.inAppName = { kakao: '카카오톡', instagram: '인스타그램', facebook: '페이스북', line: '라인', naver: '네이버 앱' }[app] || '';
  function target(url) {
    var u = new URL(url || location.href, location.href);
    /* 카카오톡: 자체 주소로 기본 브라우저를 엶 (아이폰 · 안드로이드 공통, # 포함 전체 주소가 그대로 감) */
    if (app === 'kakao') return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u.href);
    /* 아이폰의 다른 앱: Safari 전용 주소 (iOS 17부터 동작, 그 전 일부 버전은 무반응 → 화면의 안내 글이 대신함) */
    if (ios) return 'x-safari-' + u.href;
    /* 안드로이드의 다른 앱: intent 주소. # 를 실을 수 없어서 # 없는 주소일 때만 */
    if (android && u.hash === '#upload') { u.hash = ''; u.searchParams.set('go', 'upload'); } /* '올리기 열기'는 숨길 내용이 아니라 쿼리로 넘김 (home.js가 읽음) */
    if (android && !u.hash) return 'intent://' + u.host + u.pathname + u.search + '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end';
    return '';
  }
  IB.canOpenOutside = function (url) { return !!app && !!target(url); };
  IB.openOutside = function (url) {
    var t = app && target(url); if (!t) return false;
    if (window.ibTrack) ibTrack('inapp_open_outside', { app: app });
    location.href = t; return true;
  };
})();

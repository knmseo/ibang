/* 방문 · 사용 횟수 집계 (Google Analytics 4, G-05YHDTP4PR).
   대화 글 · 이름 · 인용 · 방 이름은 절대 보내지 않음:
   - 주소는 경로만 (공유 링크의 ? · # 뒤는 빼고), 페이지 제목도 경로로 바꿔 보냄 (인증서 제목에 이름이 들어갈 수 있음)
   - 향상된 측정(주소 변화 · 링크 · 검색 자동 수집)은 GA 설정에서 꺼 둠. 여기서 보내는 페이지 조회와 아래 이벤트만 집계
   - 이벤트 값은 정해진 키의 숫자 · 짧은 낱말만 (ibTrack) */
(function (w, d) {
  if (w.__ibGA) return; w.__ibGA = 1;
  var ID = 'G-05YHDTP4PR', path = location.origin + location.pathname;
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  w.gtag = w.gtag || gtag;
  var s = d.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; (d.head || d.documentElement).appendChild(s);
  gtag('js', new Date());
  /* 'set'은 자동 이벤트(주소 변화로 생기는 페이지 조회 등)에도 적용됨. 통계 · 인증서 페이지는 문서 제목에 방 이름 · 사람 이름이 들어가므로 제목을 항상 경로로 덮어씀 */
  gtag('set', { page_title: location.pathname, page_location: path });
  gtag('config', ID, { page_location: path, page_title: location.pathname, page_referrer: d.referrer ? d.referrer.split(/[?#]/)[0] : '', allow_google_signals: false, allow_ad_personalization_signals: false });
  var KEYS = { app: 1, device: 1, files: 1, cards: 1, how: 1, page: 1 };
  w.ibTrack = function (name, p) {
    try { var o = { page_location: path, page_title: location.pathname }; for (var k in p || {}) if (KEYS[k]) { var v = p[k]; if (typeof v === 'number' && isFinite(v)) o[k] = v; else if (typeof v === 'string' && v.length <= 20 && !/[?#=@\/]/.test(v)) o[k] = v; } gtag('event', name, o); } catch (e) {}
  };
})(window, document);

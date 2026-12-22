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
  var KEYS = { app: 1, device: 1, files: 1, cards: 1, how: 1, page: 1, size: 1 };
  /* 팀 대시보드(thisbang.com/team/)용: 정해진 이벤트 이름 + 짧은 낱말만 우리 서버로도 보냄. 운영 주소 + config.measureDevices일 때만.
     대화 · 이름 · 방 정보 없음. 기기 번호는 브라우저의 무작위 번호(ibang-device) */
  var EV = { visit: 1, upload_start: 1, upload_error: 1, analysis_done: 1, stats_finished: 1, certs_open: 1, card_image: 1, card_link: 1, pack_link: 1, shared_open: 1 };
  var okWord = function (v) { return typeof v === 'string' && /^[a-z0-9_-]{1,16}$/.test(v) ? v : undefined; };
  function mirror(name, p) {
    try {
      var C = w.IB_CONFIG; if (!EV[name] || !C || C.measureDevices !== true || !C.metricsPublicKey || !C.isProduction(new URL(location.href))) return;
      var id = localStorage.getItem('ibang-device'); if (!id || !/^[0-9a-f-]{36}$/.test(id)) { id = crypto.randomUUID(); localStorage.setItem('ibang-device', id); }
      var b = { ev: name, device: id }, a = okWord(p.app || p.size || p.src), c = okWord(p.screen); if (a) b.prop = a; if (c) b.prop2 = c;
      fetch(C.functions.analysisStart, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.metricsPublicKey }, body: JSON.stringify(b), credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  /* 방문 1번(탭마다): 어디서 왔는지(앱 안 브라우저 · 리퍼러 · utm_source를 정해진 낱말로만) + 화면 종류 */
  function source() {
    var ua = navigator.userAgent, r = '', u = '';
    try { r = d.referrer ? new URL(d.referrer).hostname : ''; u = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase(); } catch (e) {}
    var t = u + ' ' + r;
    if (/KAKAOTALK/i.test(ua) || /kakao/.test(t)) return 'kakao';
    if (/Instagram/i.test(ua) || /instagram/.test(t)) return 'instagram';
    if (/everytime/.test(t)) return 'everytime';
    if (/naver/i.test(ua + t)) return 'naver';
    if (/google/.test(t)) return 'google';
    if (/twitter|t\.co$|(^|\.)x\.com/.test(t)) return 'x';
    if (/youtube|youtu\.be/.test(t)) return 'youtube';
    if (/tiktok/i.test(ua + t)) return 'tiktok';
    if (/threads/.test(t)) return 'threads';
    if (/discord/.test(t)) return 'discord';
    if (!r || /thisbang\.com$/.test(r)) return u ? 'other' : 'direct';
    return 'other';
  }
  function visit() {
    try { if (sessionStorage.getItem('ibang-visit')) return; sessionStorage.setItem('ibang-visit', '1'); } catch (e) { return; }
    var shared = /certificate\.html$/.test(location.pathname) && location.hash.length > 1 || /stats\.html$/.test(location.pathname) && /^#[sS]/.test(location.hash);
    mirror('visit', { src: shared ? 'shared' : source(), screen: matchMedia('(pointer: coarse)').matches ? 'mobile' : 'pc' });
    if (shared) mirror('shared_open', {});
  }
  if (d.readyState === 'complete') setTimeout(visit, 0); else w.addEventListener('load', visit); /* config.js가 뒤에 로드되므로 load 뒤에 */
  w.ibTrack = function (name, p) {
    mirror(name, p || {});
    try { var o = { page_location: path, page_title: location.pathname }; for (var k in p || {}) if (KEYS[k]) { var v = p[k]; if (typeof v === 'number' && isFinite(v)) o[k] = v; else if (typeof v === 'string' && v.length <= 20 && !/[?#=@\/]/.test(v)) o[k] = v; } gtag('event', name, o); } catch (e) {}
  };
})(window, document);

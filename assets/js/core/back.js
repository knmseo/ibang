/* 모든 페이지 왼쪽 위 '뒤로' 버튼 (첫 화면 제외). 같은 사이트에서 왔으면 브라우저 뒤로, 아니면 흐름상 앞 화면으로 */
(function () {
  'use strict';
  var base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '').replace(/assets\/js\/core\/$/, ''); /* 사이트 맨 위 */
  function home() { return base + 'index.html'; }
  function parent() {
    var p = location.pathname, q = new URLSearchParams(location.search), room = q.get('room');
    if (/\/certs\.html$/.test(p)) return q.get('view') === 'me' ? 'certs.html?room=' + encodeURIComponent(room || 'group') : 'stats.html?room=' + encodeURIComponent(room || 'group');
    if (/\/guide\/[^/]+\.html$/.test(p) && !/\/guide\/index\.html$/.test(p)) return 'index.html';
    return home();
  }
  function run() {
    var p = location.pathname;
    if (/\/$|\/index\.html$/.test(p) && !/\/guide\//.test(p)) return; /* 첫 화면 */
    if (document.querySelector('.ib-back')) return;
    if (!document.getElementById('ib-back-css')) {
      var st = document.createElement('style'); st.id = 'ib-back-css';
      st.textContent = '.ib-back{flex:none;display:inline-grid;place-items:center;width:38px;height:38px;margin-right:10px;padding:0;border:0;border-radius:50%;background:color-mix(in srgb,currentColor 14%,transparent);color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;vertical-align:middle}' +
        '.ib-back:hover{background:color-mix(in srgb,currentColor 24%,transparent)}.ib-back:focus-visible{outline:3px solid #FFE45C;outline-offset:2px}.ib-back svg{width:20px;height:20px}' +
        '.ib-lead{display:inline-flex;align-items:center;min-width:0}' +
        '.ib-back.fx{position:fixed;left:12px;top:calc(12px + env(safe-area-inset-top));z-index:90;background:#1A1A1A;color:#fff;border:2px solid #fff}';
      document.head.appendChild(st);
    }
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ib-back'; b.setAttribute('aria-label', '뒤로');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.addEventListener('click', function () {
      var same = false; try { same = document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
      if (same && history.length > 1) history.back(); else location.href = parent();
    });
    /* 위 막대의 로고 앞에 붙임. 로고가 없으면 화면 왼쪽 위에 떠 있게 */
    var brand = document.querySelector('header .brand, .bar .brand, .top .brand, .hd .brand, .g-brand, .brand');
    if (brand && brand.parentNode) {
      /* 로고와 한 묶음으로 감싸 위 막대의 배치(양 끝 정렬 등)가 바뀌지 않게 */
      var lead = document.createElement('span'); lead.className = 'ib-lead';
      brand.parentNode.insertBefore(lead, brand); lead.appendChild(b); lead.appendChild(brand);
    }
    else { b.classList.add('fx'); document.body.appendChild(b); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

/* 모든 페이지 공통 (디자인 담당): 본문 바로가기 + 아래 약관 링크 */
(function () {
  'use strict';
  function run() {
    var main = document.getElementById('main') || document.querySelector('main') || document.querySelector('h1');
    if (main && !document.querySelector('.skip')) {
      if (!main.id) main.id = 'main';
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      var skip = document.createElement('a'); skip.className = 'skip'; skip.href = '#' + main.id; skip.textContent = '본문 바로가기';
      document.body.insertBefore(skip, document.body.firstChild);
    }
    if (document.querySelector('[data-no-footer]') || document.querySelector('.ft')) return;
    var ft = document.createElement('footer'); ft.className = 'ft';
    ft.innerHTML = '<nav aria-label="약관과 정책"><a href="terms.html">이용약관</a><a href="privacy.html">개인정보처리방침</a><a href="privacy.html#cookies">쿠키</a><a href="mailto:kimanseo@snu.ac.kr">문의</a></nav><small>© 2026 악마컴퍼니<span class="ft-ver" data-site-ver></span></small>';
    var scripts = document.body.querySelector('script');
    document.body.insertBefore(ft, scripts && scripts.parentNode === document.body ? scripts : null);
  }
  /* 버전 번호(version.json, main에 합칠 때마다 자동으로 올라감)를 저작권 줄 옆에 작게 */
  var base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  /* 왼쪽 위 뒤로 버튼 (back.js) */
  (function () { var sc = document.createElement('script'); sc.src = base + 'back.js?v=71cfcc01'; sc.defer = true; document.head.appendChild(sc); })();
  function ver() {
    var els = document.querySelectorAll('[data-site-ver]'); if (!els.length) return;
    fetch(base + 'version.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j && j.version) els.forEach(function (el) { el.textContent = 'v' + j.version; });
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ver); else ver();
})();

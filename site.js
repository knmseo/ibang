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
    ft.innerHTML = '<nav aria-label="약관과 정책"><a href="terms.html">이용약관</a><a href="privacy.html">개인정보처리방침</a><a href="privacy.html#cookies">쿠키</a><a href="mailto:kimanseo@snu.ac.kr">문의</a></nav><small>© 2026 악마컴퍼니</small>';
    var scripts = document.body.querySelector('script');
    document.body.insertBefore(ft, scripts && scripts.parentNode === document.body ? scripts : null);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

/* 이방뭐야 canary 디자인 (디자인 담당)
   /canary/ 로 들어오면 켜지고(이 기기 localStorage), ?canary=0 이나 아래 'canary 끄기'로 꺼짐.
   켜지면: 사이트 색을 카드 팔레트로 바꿈(스타일시트 · 인라인 색), 카드 밖 면에 옅은 그라데이션 + 디더.
   카드(.tkx, 통계 .card 그림)는 디더하지 않음. 계산 · 데이터는 건드리지 않음. */
(function () {
  var KEY = 'ib-canary', on = false;
  try {
    var q = new URLSearchParams(location.search).get('canary');
    if (q === '1') localStorage.setItem(KEY, '1');
    if (q === '0') localStorage.removeItem(KEY);
    on = localStorage.getItem(KEY) === '1';
  } catch (e) {}
  if (!on) return;
  var root = document.documentElement;
  root.classList.add('cv');
  var base = (document.currentScript && document.currentScript.src) || '';
  var link = document.createElement('link'); link.rel = 'stylesheet'; link.href = base.replace(/canary\.js.*$/, 'canary.css?v=2');
  document.head.appendChild(link);

  /* 예전 원색 → 카드에서 뽑은 팔레트 (따뜻한 검정 · 크림 · 살구 · 장미 · 자두 · 청록) */
  var MAP = {
    'FFE45C': 'E3A574', 'FEE500': 'FEE500', '272727': '1E1916', 'FFEEDB': 'FBF7EC', 'FFFCEB': 'FCF9F0',
    'F86227': 'D2774F', '004BFA': '5B4F9E', '0039C4': '483E82', 'FF5CA8': 'C96B7E', 'FF4FA3': 'C96B7E',
    'B8C4FF': 'B1A9D1', '8FA2FF': '9D94C7', 'A9C3FF': 'B9B1D8', 'E53935': 'B9595A', 'D7263D': 'B04A4E',
    'FF8A5C': 'E08E6A', 'FF9A6B': 'E39C78', 'FFAA84': 'E8B092', '5B574E': '6A5E55', 'D8D2C3': 'DCD2C2',
    'E6E1D3': 'E9E0D0', 'E6E2D6': 'E9E0D0', 'D9CDBD': 'DCCDB9', 'B7AC9E': 'B9A898', '2E2E2E': '2A231F',
    '1A1A1A': '171210', '2C2C2C': '29211D', '2F2F2F': '2B2420', '141414': '14100E', '131313': '15100E',
    '252525': '2A211D', '080808': '0C0908', '1E1E1E': '1E1916', 'BDBDBD': 'C2B8AC', '9A9A9A': 'A0948A',
    '8A8A8A': '90847A', '4A4A4A': '4F443D', '444444': '4A403A', '333333': '3A312C', '555555': '5A4F48',
    '2DD4BF': '4E8C8E', 'B4122B': '9E3E45', '062A28': '15302F', 'E3E1DE': 'E6DDD0', 'B6CADB': 'C9BFD6',
    '2E2C27': '2C241F', 'DDD4CD': 'DDD2C4', '35322F': '362C27', '55504A': '574A42'
  };
  var RGB = {};
  Object.keys(MAP).forEach(function (k) {
    var r = parseInt(k.slice(0, 2), 16), g = parseInt(k.slice(2, 4), 16), b = parseInt(k.slice(4, 6), 16), v = MAP[k];
    RGB[r + ',' + g + ',' + b] = [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  });
  function swap(str) {
    if (!str || (str.indexOf('#') < 0 && str.indexOf('rgb') < 0)) return str;
    str = str.replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi, function (m, h) {
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var v = MAP[h.toUpperCase()]; return v ? '#' + v : m;
    });
    return str.replace(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(\s*[,/]\s*[\d.]+%?)?\s*\)/g, function (m, r, g, b, a) {
      var v = RGB[r + ',' + g + ',' + b]; if (!v) return m;
      return a ? 'rgba(' + v.join(', ') + ', ' + a.replace(/[,/\s]/g, '') + ')' : 'rgb(' + v.join(', ') + ')';
    });
  }
  function rules(list) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.cssRules && !r.style) { rules(r.cssRules); continue; }
      if (!r.style) continue;
      if (r.cssRules) rules(r.cssRules);
      for (var j = 0; j < r.style.length; j++) {
        var p = r.style[j], v = r.style.getPropertyValue(p), n = swap(v);
        if (n !== v) r.style.setProperty(p, n, r.style.getPropertyPriority(p));
      }
    }
  }
  var done = new WeakSet();
  function sheets() {
    for (var i = 0; i < document.styleSheets.length; i++) {
      var s = document.styleSheets[i];
      if (done.has(s)) continue;
      try { rules(s.cssRules); done.add(s); } catch (e) { done.add(s); }
    }
  }
  /* 카드 그림(발급 카드)은 원래 색 그대로 */
  function skip(el) { return el.closest && el.closest('.tkx'); }
  function inline(el) {
    if (el.nodeType !== 1 || skip(el)) return;
    var st = el.getAttribute('style'); if (st) { var n = swap(st); if (n !== st) el.setAttribute('style', n); }
    ['fill', 'stroke', 'stop-color', 'color'].forEach(function (a) { var v = el.getAttribute(a); if (v) { var n = swap(v); if (n !== v) el.setAttribute(a, n); } });
  }
  function sweep(node) {
    if (node.nodeType !== 1) return;
    inline(node);
    var all = node.querySelectorAll('[style],[fill],[stroke],[stop-color]');
    for (var i = 0; i < all.length; i++) inline(all[i]);
  }
  /* 바탕: 카드 바탕색 그대로 (어두운 페이지는 카드의 따뜻한 검정, 밝은 페이지는 카드의 크림) */
  var B8 = [[0,32,8,40,2,34,10,42],[48,16,56,24,50,18,58,26],[12,44,4,36,14,46,6,38],[60,28,52,20,62,30,54,22],[3,35,11,43,1,33,9,41],[51,19,59,27,49,17,57,25],[15,47,7,39,13,45,5,37],[63,31,55,23,61,29,53,21]];
  function rgbOf(c) { var m = String(c).match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; }
  function lumOf(c) { return (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255; }
  var pageDark = true;
  function backdrop() {
    var cs = getComputedStyle(document.body), col = rgbOf(cs.backgroundColor);
    if (col.length > 3 && col[3] === 0) { var m = (cs.backgroundImage || '').match(/rgba?\([^)]*\)/); col = m ? rgbOf(m[0]) : [30, 25, 22]; }
    pageDark = lumOf(col) < 0.55;
    root.classList.toggle('cv-dark', pageDark); root.classList.toggle('cv-light', !pageDark);
  }
  /* 버튼: 카드 그림처럼 그라데이션 + 베이어 디더 (2px 점), 버튼 크기에 맞춰 캔버스로 그림 */
  var PAL = { main: ['#E9A46F', '#C4614E', '#8E3346'], alt: ['#8A4FA8', '#5E66A0', '#3F8A88'], soft: ['#F0C8B4', '#D98D8C', '#B2504E'] };
  function hex2(h) { return [1, 3, 5].map(function (k) { return parseInt(h.slice(k, k + 2), 16); }); }
  function paint(el, pal) {
    var r = el.getBoundingClientRect(), w = Math.max(8, Math.round(el.offsetWidth / 2)), h = Math.max(8, Math.round(el.offsetHeight / 2)), key = w + 'x' + h + pal;
    if (!el.offsetWidth || el._cvKey === key) return; el._cvKey = key;
    var stops = PAL[pal].map(hex2), c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'), d = x.createImageData(w, h), p = d.data, L = 6;
    for (var y = 0; y < h; y++) for (var i = 0; i < w; i++) {
      /* 대각선 그라데이션에 옅은 빛 한 점: 0 → 1 */
      var t = Math.min(1, Math.max(0, (i / w) * 0.75 + (y / h) * 0.25 + 0.12 * Math.sin(i / w * 3.1 + y / h * 1.7)));
      var q = t * (stops.length - 1), seg = Math.min(stops.length - 2, Math.floor(q)), f = q - seg;
      var lv = f * L, lo = Math.floor(lv), th = (B8[y % 8][i % 8] + 0.5) / 64, step = (lv - lo > th ? lo + 1 : lo) / L;
      var A = stops[seg], B = stops[seg + 1], k = (y * w + i) * 4;
      p[k] = A[0] + (B[0] - A[0]) * step; p[k + 1] = A[1] + (B[1] - A[1]) * step; p[k + 2] = A[2] + (B[2] - A[2]) * step; p[k + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    el.style.setProperty('background-image', 'url(' + c.toDataURL() + ')', 'important');
  }
  var SEL = 'button,a,[role=button],summary,.go,label';
  var ro = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { var el = e.target; if (el._cvPal) paint(el, el._cvPal); }); }) : null;
  function shape(el) {
    if (el._cvDone || el.closest('.tkx,.card,.cv-pill,.lab-fx,[data-cv-skip]')) return;
    if (!el.offsetWidth) return;
    var cs = getComputedStyle(el), bg = rgbOf(cs.backgroundColor), filled = (bg.length < 4 || bg[3] > 0.6), hasImg = cs.backgroundImage && cs.backgroundImage !== 'none';
    var hgt = el.offsetHeight, wid = el.offsetWidth, inline = cs.display === 'inline';
    if (inline || hgt < 26 || hgt > 140 || wid > 760) { el._cvDone = 1; return; }
    if (hasImg && !el._cvPal) { el._cvDone = 1; return; }
    el._cvDone = 1;
    el.classList.add('cv-btn');
    if (filled) {
      var big = hgt >= 48 && wid >= 180, pal = big ? 'main' : (lumOf(bg) > 0.8 ? 'soft' : 'alt');
      el._cvPal = pal; el.classList.add('cv-fill', 'cv-' + pal); paint(el, pal); if (ro) ro.observe(el);
    } else if (parseFloat(cs.borderTopWidth) > 0) el.classList.add('cv-line');
  }
  function shapes(node) {
    if (node.nodeType !== 1) return;
    if (node.matches && node.matches(SEL)) shape(node);
    var all = node.querySelectorAll(SEL); for (var i = 0; i < all.length; i++) shape(all[i]);
  }
  function pill() {
    if (document.querySelector('.cv-pill')) return;
    var a = document.createElement('a'); a.className = 'cv-pill'; a.href = '?canary=0'; a.textContent = 'canary · 끄기';
    a.addEventListener('click', function (e) { e.preventDefault(); try { localStorage.removeItem(KEY); } catch (_) {} location.reload(); });
    document.body.appendChild(a);
  }
  function start() {
    sheets(); sweep(document.body); pill(); backdrop();
    requestAnimationFrame(function () { shapes(document.body); root.classList.add('cv-ready'); });
    new MutationObserver(function (ms) {
      sheets();
      ms.forEach(function (m) {
        if (m.type === 'attributes') inline(m.target);
        else m.addedNodes.forEach(function (n) { sweep(n); requestAnimationFrame(function () { shapes(n); }); });
      });
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'fill', 'stroke'] });
    addEventListener('load', function () { sheets(); backdrop(); shapes(document.body); });
    setTimeout(function () { shapes(document.body); }, 1200);
  }
  setTimeout(function () { root.classList.add('cv-ready'); }, 1500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

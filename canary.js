/* 이방뭐야 canary 디자인 (디자인 담당)
   /canary/ 로 들어오면 켜지고(이 기기 localStorage), ?canary=0 이나 왼쪽 아래 'canary · 끄기'로 꺼짐.
   모든 페이지: 아이보리 바탕 한 장 + 그 둘레는 카드 그림 같은 그라데이션(디더). 그라데이션이 물결 모양으로 아이보리를 파고 듦.
   어두운 페이지는 글자 · 면 색을 아이보리용으로 뒤집음(카드 .tkx · 통계 .card 안은 그대로).
   버튼은 그라데이션 + 디더. 계산 · 데이터는 건드리지 않음. */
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
  root.classList.add('cv'); root.style.colorScheme = 'light';
  var base = (document.currentScript && document.currentScript.src) || '';
  var link = document.createElement('link'); link.rel = 'stylesheet'; link.href = base.replace(/canary\.js.*$/, 'canary.css?v=3');
  document.head.appendChild(link);

  var IVORY = [251, 248, 238], INK = [30, 25, 22];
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

  function h2r(h) { return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function lumOf(c) { return (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255; }
  function rgbOf(c) { var m = String(c).match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; }
  var invert = false;
  /* 어두운 페이지 → 아이보리: 글자 · 선은 밝으면 먹색, 면은 어두우면 아이보리 */
  function role(prop) {
    if (!prop || prop.indexOf('--') === 0) return '';
    if (/^background|^box-shadow/.test(prop)) return 'bg';
    if (/^(color|fill|stroke|caret-color|outline|border|text-decoration|-webkit-text|column-rule|stop-color)/.test(prop)) return 'fg';
    return '';
  }
  function tone(c, a, r) {
    if (!invert || !r) return c;
    var L = lumOf(c);
    if (r === 'fg') { if (L > 0.62) return INK; if (L > 0.4) return [122, 109, 99]; return c; }
    if (r === 'bg') { if (c[0] === 255 && c[1] === 255 && c[2] === 255 && a != null && a < 0.5) return INK; if (L < 0.1) return IVORY; if (L < 0.3) return [240, 233, 219]; return c; }
    return c;
  }
  function out(c, a) { return a != null ? 'rgba(' + c.join(', ') + ', ' + a + ')' : 'rgb(' + c.join(', ') + ')'; }
  function swap(str, r) {
    if (!str || (str.indexOf('#') < 0 && str.indexOf('rgb') < 0 && !(invert && r && /\b(white|black)\b/.test(str)))) return str;
    if (invert && r) str = str.replace(/\bwhite\b/g, '#ffffff').replace(/\bblack\b/g, '#000000');
    str = str.replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi, function (m, h) {
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var v = MAP[h.toUpperCase()], c = v ? h2r(v) : h2r(h), t = tone(c, null, r);
      return (v || t !== c) ? '#' + t.map(function (x) { return ('0' + Math.round(x).toString(16)).slice(-2); }).join('') : m;
    });
    return str.replace(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/g, function (m, R, G, B, A) {
      var c = [+R, +G, +B], k = R + ',' + G + ',' + B, hx = c.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').toUpperCase();
      var v = MAP[hx], c2 = v ? h2r(v) : c, a = A == null ? null : (A.indexOf('%') > 0 ? parseFloat(A) / 100 : +A), t = tone(c2, a, r);
      return (v || t !== c2) ? out(t, a) : m;
    });
  }
  var CARD = /\.(tkx|tk-|tc-|lab-|card|mt\b|ibc|pk|cf|cb|sv|rec|bars|pin|tape|op-chat)/;
  function rules(list) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.cssRules && !r.style) { rules(r.cssRules); continue; }
      if (!r.style) continue;
      if (r.cssRules) rules(r.cssRules);
      var cardRule = CARD.test(r.selectorText || '');
      for (var j = 0; j < r.style.length; j++) {
        var p = r.style[j], v = r.style.getPropertyValue(p), n = swap(v, cardRule ? '' : role(p));
        if (n !== v) r.style.setProperty(p, n, r.style.getPropertyPriority(p));
      }
    }
  }
  var done = new WeakSet();
  function sheets() {
    for (var i = 0; i < document.styleSheets.length; i++) {
      var s = document.styleSheets[i];
      if (done.has(s) || (s.ownerNode && s.ownerNode === link)) continue;
      try { rules(s.cssRules); done.add(s); } catch (e) { done.add(s); }
    }
  }
  function inCard(el) { return el.closest && el.closest('.tkx,.card,.cv-pill'); }
  function inline(el) {
    if (el.nodeType !== 1) return;
    if (el.closest('mask,clipPath,pattern,filter')) return;
    var card = inCard(el);
    if (card && card.classList && card.classList.contains('tkx')) return;
    var st = el.style;
    if (st && st.length) for (var j = 0; j < st.length; j++) { var p = st[j], v = st.getPropertyValue(p), n = swap(v, card ? '' : role(p)); if (n !== v) st.setProperty(p, n, st.getPropertyPriority(p)); }
    ['fill', 'stroke', 'stop-color', 'color'].forEach(function (a) { var v = el.getAttribute(a); if (v) { var n = swap(v, card ? '' : 'fg'); if (n !== v) el.setAttribute(a, n); } });
  }
  function sweep(node) {
    if (node.nodeType !== 1) return;
    inline(node);
    var all = node.querySelectorAll('[style],[fill],[stroke],[stop-color]');
    for (var i = 0; i < all.length; i++) inline(all[i]);
  }

  /* 바탕: 카드 그림 같은 메시 그라데이션(2px 베이어 디더) 위에 아이보리 한 장, 왼쪽 위 · 오른쪽 아래를 물결이 파고 듦 */
  var B8 = [[0,32,8,40,2,34,10,42],[48,16,56,24,50,18,58,26],[12,44,4,36,14,46,6,38],[60,28,52,20,62,30,54,22],[3,35,11,43,1,33,9,41],[51,19,59,27,49,17,57,25],[15,47,7,39,13,45,5,37],[63,31,55,23,61,29,53,21]];
  var BLOBS = [[0.05, 0.55, [226, 160, 108]], [0.75, 0.35, [180, 88, 92]], [0.45, 0.98, [243, 233, 210]], [0.95, 0.05, [222, 162, 120]], [0.2, 0.05, [214, 150, 128]], [0.9, 0.9, [196, 112, 96]]];
  function mesh(w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'), d = x.createImageData(w, h), p = d.data, L = 10;
    for (var y = 0; y < h; y++) for (var i = 0; i < w; i++) {
      var u = i / w, v = y / h, sw = 0, col = [0, 0, 0];
      for (var b = 0; b < BLOBS.length; b++) { var dx = u - BLOBS[b][0], dy = (v - BLOBS[b][1]) * h / Math.max(w, h) * (w / Math.max(w, h) + .6), wt = 1 / Math.pow(dx * dx + dy * dy + 0.02, 1.6); sw += wt; for (var k = 0; k < 3; k++) col[k] += BLOBS[b][2][k] * wt; }
      var th = (B8[y % 8][i % 8] + 0.5) / 64, o = (y * w + i) * 4;
      for (var k2 = 0; k2 < 3; k2++) { var val = col[k2] / sw / 255 * L, lo = Math.floor(val); p[o + k2] = (val - lo > th ? lo + 1 : lo) / L * 255; }
      p[o + 3] = 255;
    }
    x.putImageData(d, 0, 0); return c;
  }
  /* A(위 가장자리) → B(왼쪽 가장자리) 대각선을 따라 물결: 둥근 혹 n개 */
  function wave(ctx, ax, ay, bx, by, amp, n, corner) {
    ctx.moveTo(corner[0], corner[1]); ctx.lineTo(ax, ay);
    var len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len, steps = 120;
    for (var s = 1; s <= steps; s++) { var t = s / steps, off = Math.sin(t * Math.PI * 2 * n) * amp * Math.sin(Math.PI * t); ctx.lineTo(ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off); }
    ctx.closePath();
  }
  var bgKey = '', bgURL = '';
  function backdrop() {
    var W = innerWidth, H = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1), key = W + 'x' + H;
    if (key === bgKey) return; bgKey = key;
    var g = mesh(Math.ceil(W / 2), Math.ceil(H / 2)), c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    var x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(g, 0, 0, c.width, c.height); x.scale(dpr, dpr);
    var m = W < 700 ? 10 : 16, R = W < 700 ? 22 : 30;
    /* 아이보리 한 장 */
    x.fillStyle = 'rgb(' + IVORY.join(',') + ')'; x.beginPath(); x.roundRect(m, m, W - 2 * m, H - 2 * m, R); x.fill();
    /* 물결이 파고 듦: 왼쪽 위(크게), 오른쪽 아래(작게) */
    x.save(); x.beginPath();
    var s1 = Math.min(W * 0.5, 420), s2 = Math.min(H * 0.3, 300);
    wave(x, s1, 0, 0, s2, Math.min(28, s1 * 0.07), 1.5, [0, 0]);
    var t1 = Math.min(W * 0.34, 300), t2 = Math.min(H * 0.16, 180);
    wave(x, W - t1, H, W, H - t2, Math.min(20, t1 * 0.07), 1.5, [W, H]);
    x.clip(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(g, 0, 0, c.width, c.height); x.restore();
    c.toBlob(function (b) { if (!b) return; if (bgURL) URL.revokeObjectURL(bgURL); bgURL = URL.createObjectURL(b); root.style.setProperty('--cv-bg', 'url(' + bgURL + ')'); });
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
    link.disabled = true; var cs = getComputedStyle(document.body), col = rgbOf(cs.backgroundColor), bgi = cs.backgroundImage; link.disabled = false;
    if (col.length > 3 && col[3] === 0) { var mm = (bgi || '').match(/rgba?\([^)]*\)|#[0-9a-f]{6}/i); col = mm ? (mm[0][0] === '#' ? h2r(mm[0].slice(1)) : rgbOf(mm[0])) : [255, 255, 255]; }
    invert = lumOf(col) < 0.55; root.classList.add(invert ? 'cv-inv' : 'cv-keep');
    sheets(); sweep(document.body); pill(); backdrop();
    requestAnimationFrame(function () { shapes(document.body); root.classList.add('cv-ready'); });
    new MutationObserver(function (ms) {
      sheets();
      ms.forEach(function (m) {
        if (m.type === 'attributes') inline(m.target);
        else m.addedNodes.forEach(function (n) { sweep(n); requestAnimationFrame(function () { shapes(n); }); });
      });
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'fill', 'stroke'] });
    addEventListener('resize', function () { clearTimeout(start.t); start.t = setTimeout(backdrop, 250); });
    addEventListener('load', function () { sheets(); shapes(document.body); });
    setTimeout(function () { shapes(document.body); }, 1200);
  }
  setTimeout(function () { root.classList.add('cv-ready'); }, 1500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

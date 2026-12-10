/* 이방뭐야 사진 저장 · 링크 공유 (디자인 담당)
   IB.snap(el, opts)       화면의 요소를 PNG로 저장 (모바일은 공유 시트로 사진 저장). opts.blob이면 저장 대신 Blob 반환
   IB.certLink(o)          인증서 한 장을 다시 그릴 수 있는 링크 (서버 없이 주소에 숫자만 담음)
   IB.readCertLink()       certificate.html에서 링크 내용을 읽음
   IB.shareLink(url, t)    공유 시트 또는 주소 복사
   대화 내용은 담지 않음: 기관·제목·이름·방 이름·숫자·티켓 모양만. */
(function () {
  var IB = window.IB = window.IB || {};

  /* ---------- 글꼴: 그림 안에 넣을 Google Fonts 조각만 골라 내려받음 ---------- */
  var fontCache = {};
  function fontCSS(text) {
    var links = [].slice.call(document.querySelectorAll('link[rel=stylesheet][href*="fonts.googleapis.com"]'));
    var chars = {}; for (var i = 0; i < text.length; i++) chars[text.charCodeAt(i)] = 1;
    var need = function (range) {
      if (!range) return true;
      return range.split(',').some(function (r) {
        var m = /U\+([0-9A-F?]+)(?:-([0-9A-F]+))?/i.exec(r.trim()); if (!m) return false;
        var a = parseInt(m[1].replace(/\?/g, '0'), 16), b = m[2] ? parseInt(m[2], 16) : m[1].indexOf('?') >= 0 ? parseInt(m[1].replace(/\?/g, 'F'), 16) : a;
        for (var c in chars) { c = +c; if (c >= a && c <= b) return true; } return false;
      });
    };
    return Promise.all(links.map(function (l) {
      return (fontCache[l.href] || (fontCache[l.href] = fetch(l.href).then(function (r) { return r.text(); }))).then(function (css) {
        var faces = css.match(/@font-face\s*{[^}]*}/g) || [];
        return Promise.all(faces.map(function (f) {
          var ur = /unicode-range:\s*([^;]+);/.exec(f), src = /url\(([^)]+)\)/.exec(f);
          if (!src || !need(ur && ur[1])) return '';
          var url = src[1].replace(/["']/g, '');
          return (fontCache[url] || (fontCache[url] = fetch(url).then(function (r) { return r.blob(); }).then(function (b) {
            return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.readAsDataURL(b); });
          }))).then(function (data) { return f.replace(src[0], 'url(' + data + ')'); });
        })).then(function (a) { return a.join('\n'); });
      }).catch(function () { return ''; });
    })).then(function (a) { return a.join('\n'); });
  }
  function pageCSS() {
    var out = [];
    [].forEach.call(document.styleSheets, function (s) { try { [].forEach.call(s.cssRules, function (r) { out.push(r.cssText); }); } catch (e) {} });
    return out.join('\n');
  }

  /* ---------- 요소 → PNG ---------- */
  IB.snap = function (el, opts) {
    opts = opts || {};
    var w = opts.width || el.offsetWidth, pad = opts.pad == null ? 28 : opts.pad, scale = opts.scale || 2;
    var clone = el.cloneNode(true);
    clone.style.setProperty('transform', 'none', 'important'); clone.style.zoom = '1'; clone.style.setProperty('filter', getComputedStyle(el).filter); clone.style.margin = '0'; clone.style.width = w + 'px';
    clone.querySelectorAll('[data-snap-hide], .tk-more-btn, .flip-btn, .save').forEach(function (x) { x.remove(); });
    clone.querySelectorAll('.tkx').forEach(function (x) { x.style.transform = 'none'; x.style.zoom = '1'; });
    var host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + w + 'px';
    host.appendChild(clone); document.body.appendChild(host);
    var h = Math.ceil(clone.getBoundingClientRect().height);
    var text = clone.textContent + '0123456789 ';
    return fontCSS(text).then(function (fonts) {
      var css = fonts + '\n' + pageCSS();
      var bg = opts.bg || 'transparent';
      var html = '<div xmlns="http://www.w3.org/1999/xhtml" style="width:' + (w + pad * 2) + 'px;height:' + (h + pad * 2) + 'px;padding:' + pad + 'px;box-sizing:border-box;background:' + bg + '"><style>' + css.replace(/<\/style/gi, '') + '</style>' + new XMLSerializer().serializeToString(clone) + '</div>';
      document.body.removeChild(host);
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + (w + pad * 2) + '" height="' + (h + pad * 2) + '"><foreignObject width="100%" height="100%">' + html + '</foreignObject></svg>';
      return new Promise(function (res, rej) {
        var img = new Image();
        img.onload = function () {
          var c = document.createElement('canvas'); c.width = (w + pad * 2) * scale; c.height = (h + pad * 2) * scale;
          var g = c.getContext('2d'); g.scale(scale, scale);
          setTimeout(function () { // 글꼴이 그려질 시간
            g.drawImage(img, 0, 0);
            try { c.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/png'); } catch (e) { rej(e); }
          }, 60);
        };
        img.onerror = rej;
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    }).then(function (blob) {
      if (opts.blob) return blob;
      var name = (opts.filename || 'ibangmwoya') + '.png';
      var file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
      var touch = matchMedia('(pointer: coarse)').matches;
      if (touch && file && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: opts.title || '이방뭐야' }).then(function () { return 'shared'; }, function (e) { if (e && e.name === 'AbortError') return 'cancel'; throw e; });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      return 'saved';
    }, function (e) { if (host.parentNode) host.parentNode.removeChild(host); throw e; });
  };

  /* ---------- 링크: 주소 # 뒤에 압축 없이 base64url JSON ---------- */
  var b64 = function (s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var unb64 = function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); };
  IB.certLink = function (o) {
    var L = o.look || {}, d = o.detail || null;
    var p = { v: 1, i: o.issuer, t: o.type, ti: o.title, n: o.name, r: o.room || '', id: o.rid || '', c: o.copy || '', s: o.stats || [],
      l: { f: L.finish, n: L.noise, e: L.edge, s: L.serial, a: L.article, p: L.paper ? 1 : 0 } };
    if (d) p.d = { c: d.crit || '', sc: d.score, pa: d.parts, rs: d.roomShare, s: d.stats, e: d.est || '', u: d.unit || '', th: d.thr, lo: d.lower ? 1 : 0,
      // 다른 사람 이름은 링크에 넣지 않음: 받는 사람만 이름, 나머지는 순위만
      ru: d.runs ? d.runs.map(function (r) { return [r.n, r.a, r.b, r.gapBefore]; }) : undefined, ruu: d.runUnit,
      rk: (d.ranks || []).map(function (x, k) { return [x.me ? o.name : (k + 1) + '위', x.v, x.label, x.me ? 1 : 0]; }), w: d.weights };
    var base = location.href.replace(/[^/]*([?#].*)?$/, '');
    return base + 'certificate.html#c=' + b64(JSON.stringify(p));
  };
  IB.readCertLink = function () {
    var m = /[#&]c=([^&]+)/.exec(location.hash); if (!m) return null;
    try {
      var p = JSON.parse(unb64(m[1])), F = (window.TD && TD.finishes) || [], f = F.filter(function (x) { return x[0] === p.l.f; })[0] || F[0] || ['', '#111', '', '#fff'];
      var o = { issuer: p.i, type: p.t, title: p.ti, name: p.n, room: p.r, rid: p.id, copy: p.c, stats: p.s,
        look: { finish: f[0], bg: f[1], holo: f[2], ink: f[3], noise: p.l.n, edge: p.l.e, serial: p.l.s, article: p.l.a, paper: !!p.l.p } };
      if (p.d) o.detail = { crit: p.d.c, score: p.d.sc, parts: p.d.pa, roomShare: p.d.rs, stats: p.d.s, est: p.d.e, unit: p.d.u, thr: p.d.th, lower: !!p.d.lo, weights: p.d.w,
        runs: p.d.ru ? p.d.ru.map(function (r) { return { n: r[0], a: r[1], b: r[2], gapBefore: r[3] }; }) : null, runUnit: p.d.ruu,
        ranks: (p.d.rk || []).map(function (x) { return { name: x[0], v: x[1], label: x[2], me: !!x[3] }; }) };
      return o;
    } catch (e) { return null; }
  };
  IB.shareLink = function (url, title) {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share({ url: url, title: title || '이방뭐야' }).then(function () { return 'shared'; }, function (e) { if (e && e.name === 'AbortError') return 'cancel'; throw e; });
    if (navigator.clipboard) return navigator.clipboard.writeText(url).then(function () { return 'copied'; });
    return Promise.reject(new Error('no share'));
  };

  /* 작은 알림 */
  IB.toast = function (msg) {
    var t = document.getElementById('ib-toast');
    if (!t) { t = document.createElement('div'); t.id = 'ib-toast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:50;padding:12px 18px;border-radius:999px;background:#111;color:#FFE45C;font:700 14px/1.3 "Noto Sans KR",sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.35);opacity:0;transition:opacity .2s;pointer-events:none;max-width:calc(100vw - 32px);text-align:center'; document.body.appendChild(t); }
    t.textContent = msg; t.style.opacity = '1'; clearTimeout(t._h); t._h = setTimeout(function () { t.style.opacity = '0'; }, 2200);
  };
})();

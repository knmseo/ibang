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
    clone.querySelectorAll('[data-snap-text]').forEach(function (x) { x.textContent = x.dataset.snapText; });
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
      if (touch && file && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: opts.title || '이방뭐야' }).then(function () { if (window.ibTrack) ibTrack('card_image', { how: 'shared' }); return 'shared'; }, function (e) { if (e && e.name === 'AbortError') return 'cancel'; throw e; });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      if (window.ibTrack) ibTrack('card_image', { how: 'saved' });
      return 'saved';
    }, function (e) { if (host.parentNode) host.parentNode.removeChild(host); throw e; });
  };

  /* ---------- 링크: 주소 # 뒤에 압축 없이 base64url JSON ---------- */
  var b64 = function (s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var unb64 = function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); };
  /* v2 링크: 다시 찾을 수 있는 글(항목 이름·설명·기준·기관 이름)은 빼고 번호와 숫자, 받는 사람 이름, 카드의 인용 한 줄([9])을 담음.
     certificate.html이 data.js(SPEC·TD)와 ticket.js에서 글을 다시 채움. */
  var ISS = function () { return window.TD && TD.issuerMark ? Object.keys(TD.issuerMark) : []; };
  var finIdx = function (name) { var F = (window.TD && TD.finishes) || []; for (var i = 0; i < F.length; i++) if (F[i][0] === name) return i; return -1; };
  var r2 = function (v) { return v == null || !isFinite(v) ? null : Math.round(v * 100) / 100; };
  IB.isRecapCard = function (o) { return /^C\d{2,3}$/.test(o && o.rid || ''); };
  IB.certPayload = function (o) {
    // 이름 · 인용 한 줄 · 본인 제목도 링크에 담음(공유는 본인 선택, Hans 결정). 대화방 이름은 뺌
    var line = IB.quoteLine ? IB.quoteLine(o) : '', ptitle = o.detail && o.detail.privateTitle || '';
    if (IB.isRecapCard(o)) o = Object.assign({}, o, {room:'',copy:o.shareCopy||o.copy});
    if (o.detail?.scene) o = Object.assign({}, o, {stats:[],detail:null});
    var L = o.look || {}, d = o.detail, spec = window.SPEC && o.rid && SPEC[o.rid];
    var ii = ISS().indexOf(o.issuer), fi = finIdx(L.finish), art = /(\d+)조 제(\d+)항/.exec(L.article || '');
    var p = [2, o.rid || '', ii >= 0 ? ii : o.issuer, o.name, o.room || '', (o.stats || []).map(function (x) { return [x[0], x[1]]; }),
      [fi >= 0 ? fi : L.finish, L.noise, L.edge, L.serial, art ? [+art[1], +art[2]] : 0, L.paper ? 1 : 0]];
    // 카탈로그 밖 문서나 발급 당시의 별도 기준 문구를 링크에 담음
    var crit = d && d.crit || '', copy = spec ? 0 : [o.type, o.title, o.copy || '', crit].concat(o.sub || o.carry ? [o.sub || '', o.carry || ''] : []);
    if (spec && crit && crit !== spec.crit) copy = [null, null, null, crit];
    p.push(copy);
    if (d) {
      var me = -1, rv = (d.ranks || []).map(function (x, k) { if (x.me) me = k; return r2(x.v); });
      var runs = null;
      if (d.runs && d.runs.length) { // 그래프에 보이는 앞·최장·뒤 3구간만
        var bi = 0; d.runs.forEach(function (r, k) { if (r.n > d.runs[bi].n) bi = k; });
        runs = [d.runUnit === '주' ? 1 : 0, d.runs.length, [bi - 1, bi, bi + 1].filter(function (k) { return k >= 0 && k < d.runs.length; }).map(function (k) { var r = d.runs[k]; return [r.n, r.start != null ? r.start : null, r.gapBefore, k === bi ? 1 : 0, r.a, r.b]; })];
      }
      p.push([r2(d.score), d.parts ? [r2(d.parts.margin), r2(d.parts.rare), r2(d.parts.fun)] : 0, d.thr == null ? null : d.thr, d.unit || '', d.lower ? 1 : 0, rv, me, runs, d.weights ? [d.weights.margin, d.weights.rare, d.weights.fun] : 0]);
    }
    else p.push(0);
    if (line || ptitle) p.push([line, ptitle]);
    return p;
  };
  var certBase = function () { return location.href.replace(/[^/]*([?#].*)?$/, '') + 'certificate.html#'; };
  IB.certLink = function (o) { return certBase() + b64(JSON.stringify(IB.certPayload(o))); };

  /* ---------- 팩 링크: 방 전체 카드를 링크 하나에 (Hans 결정: 공유는 팩 통째로)
     #z + deflate-raw로 줄인 [3, 팩 이름, [카드 v2 …]] (압축을 못 하는 브라우저는 #y + 그대로). 한 장 링크(#W…)와 겹치지 않음 */
  var bytesB64 = function (u8) { var s = ''; for (var i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var b64Bytes = function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  var pipe = function (u8, Stream, mode) { return new Response(new Blob([u8]).stream().pipeThrough(new Stream(mode))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); };
  /* personal: 사람마다 개인 인증서. 받는 사람이 '나는 누구?'에서 자기 이름을 골라야 보임 */
  IB.packArray = function (cards, title, personal) {
    var p3 = [3, title || '', cards.map(IB.certPayload)]; if (personal && personal.length) p3.push(personal.map(IB.certPayload));
    return p3;
  };
  IB.packLink = function (cards, title, personal) {
    var json = JSON.stringify(IB.packArray(cards, title, personal));
    if (typeof CompressionStream !== 'function') return Promise.resolve(certBase() + 'y' + b64(json));
    return pipe(new TextEncoder().encode(json), CompressionStream, 'deflate-raw').then(function (u8) { return certBase() + 'z' + bytesB64(u8); });
  };
  IB.isPackHash = function (hash) { return /^#?[zy][A-Za-z0-9_-]+$/.test(hash || ''); };
  IB.readPackLink = function (hash) {
    var h = (hash === undefined ? location.hash : hash).replace(/^#/, '');
    if (!IB.isPackHash(h)) return Promise.resolve(null);
    var text = h[0] === 'y' ? Promise.resolve(unb64(h.slice(1)))
      : typeof DecompressionStream === 'function' ? pipe(b64Bytes(h.slice(1)), DecompressionStream, 'deflate-raw').then(function (u8) { return new TextDecoder().decode(u8); })
      : Promise.reject(new Error('no inflate'));
    return text.then(function (t) {
      var p = JSON.parse(t); if (!Array.isArray(p) || p[0] !== 3 || !Array.isArray(p[2])) return null;
      var ok = function (x) { return Array.isArray(x) && x[0] === 2; }, id = 0;
      for (var k = 0; k < h.length; k++) id = (id * 31 + h.charCodeAt(k)) >>> 0;
      return { title: p[1] || '', cards: p[2].filter(ok).map(fromV2), personal: Array.isArray(p[3]) ? p[3].filter(ok).map(fromV2) : [], id: id.toString(36) };
    }).catch(function () { return null; });
  };
  /* ---------- 통계 공유 링크 (Hans 12-22: 공유 링크는 통계 페이지로)
     stats.html#s + deflate-raw로 줄인 [4, 방 이름, 통계 카드(스냅숏과 같은 공개용: 대화 원문 없음), 팩 [3,…] 또는 0].
     받은 사람: 통계 → '다음'으로 팩(시상식 · 칭호) 화면 */
  var pageBase = function () { return location.href.replace(/[^/]*([?#].*)?$/, ''); };
  IB.shareCards = function (cards) { /* Engine.snapshot과 같은 기준으로 원문이 든 칸을 뺌 */
    return (cards || []).filter(function (c) { return c && c.kind !== 'memes' && c.kind !== 'word'; }) /* 단골 단어는 단어(원문)를 빼면 숫자만 남아 뺌 */.map(function (c) {
      var o = {}; for (var k in c) if (['excerpt', 'word', 'words', 'lines', 'messages'].indexOf(k) < 0) o[k] = c[k]; return o;
    });
  };
  IB.statsLink = function (cards, title, p3) {
    if (typeof CompressionStream !== 'function') return Promise.reject(new Error('no deflate'));
    var json = JSON.stringify([4, title || '', IB.shareCards(cards), p3 || 0]);
    return pipe(new TextEncoder().encode(json), CompressionStream, 'deflate-raw').then(function (u8) { return pageBase() + 'stats.html#s' + bytesB64(u8); });
  };
  /* 짧은 주소(18자)와 헷갈리지 않게 길이도 봄 */
  IB.isStatsHash = function (hash) { return /^#?s[A-Za-z0-9_-]{40,}$/.test(hash || ''); };
  IB.readStatsLink = function (hash) {
    var h = (hash === undefined ? location.hash : hash).replace(/^#/, '');
    if (!IB.isStatsHash(h) || typeof DecompressionStream !== 'function') return Promise.resolve(null);
    return pipe(b64Bytes(h.slice(1)), DecompressionStream, 'deflate-raw').then(function (u8) {
      var p = JSON.parse(new TextDecoder().decode(u8)); if (!Array.isArray(p) || p[0] !== 4 || !Array.isArray(p[2])) return null;
      var pk = Array.isArray(p[3]) && p[3][0] === 3 ? p[3] : null, ok = function (x) { return Array.isArray(x) && x[0] === 2; };
      var packHash = pk && typeof CompressionStream === 'function' ? pipe(new TextEncoder().encode(JSON.stringify(pk)), CompressionStream, 'deflate-raw').then(function (z) { return 'z' + bytesB64(z); }) : Promise.resolve(pk ? 'y' + b64(JSON.stringify(pk)) : '');
      return { title: p[1] || '', cards: p[2], moments: pk && Array.isArray(pk[2]) ? pk[2].filter(ok).map(fromV2) : [], packHash: packHash };
    }).catch(function () { return null; });
  };
  /* 공유는 짧은 주소로만 (점검 R-02): 서버가 답하지 않을 때 수천 자짜리 긴 주소를 말없이 대신 복사하지 않고, 실패(err.shortFail)로 알려 다시 누르게 함.
     같은 주소는 한 번만 만들어 기억해 둠: 여러 번 눌러도 요청은 하나, 만든 뒤에는 바로 공유. */
  var shortMemo = {};
  /* 너무 큰 방 (Hans 12-25): 긴 주소(수만 자)는 메신저에서 공유가 안 되므로 절대 내보내지 않음.
     서버 한도를 넘으면 덜 중요한 것부터 덜어 내고 다시 줄임: ⓪ 통계의 다른 언어 이름 · 긴 소수 → ① 칭호 상세 수치 → ② 사람별 개인 칭호 → ③ 칭호 묶음 전체(통계만). 그래도 넘으면 실패로 알림 */
  var slimSteps = [
    function (pk) { var hit = 0; [pk[2], pk[3]].forEach(function (L) { if (Array.isArray(L)) L.forEach(function (c) { if (Array.isArray(c) && c[8]) { c[8] = 0; hit = 1; } }); }); return hit; },
    function (pk) { if (pk.length > 3) { pk.length = 3; return 1; } return 0; }
  ];
  function slimmer(long) { /* 긴 주소 하나 → 점점 가벼운 주소들 (없으면 빈 배열) */
    var m = /^(.*#)([sz])([A-Za-z0-9_-]{40,})$/.exec(long); if (!m || typeof DecompressionStream !== 'function') return Promise.resolve([]);
    var enc = function (o) { return pipe(new TextEncoder().encode(JSON.stringify(o)), CompressionStream, 'deflate-raw').then(function (z) { return m[1] + m[2] + bytesB64(z); }); };
    return pipe(b64Bytes(m[3]), DecompressionStream, 'deflate-raw').then(function (u8) {
      var p = JSON.parse(new TextDecoder().decode(u8)), pk = m[2] === 's' ? p[3] : p, out = [], chain = Promise.resolve();
      /* ⓪ 통계: 다른 언어 이름(_ja · _en)과 소수점 셋째 자리 아래를 덜어 냄 (보이는 숫자는 그대로) */
      if (m[2] === 's' && Array.isArray(p[2])) chain = chain.then(function () { p[2] = JSON.parse(JSON.stringify(p[2], function (k, v) { return /_(ja|en)$/.test(k) ? undefined : typeof v === 'number' && v % 1 ? Math.round(v * 100) / 100 : v; })); return enc(p).then(function (u) { out.push(u); }); });
      if (Array.isArray(pk)) slimSteps.forEach(function (f) { chain = chain.then(function () { if (f(pk)) return enc(p).then(function (u) { out.push(u); }); }); });
      if (m[2] === 's' && Array.isArray(pk)) chain = chain.then(function () { p[3] = 0; return enc(p).then(function (u) { out.push(u); }); });
      return chain.then(function () { return out; });
    }).catch(function () { return []; });
  }
  IB.shortFor = function (long) {
    if (!IB.shortenLink) return Promise.reject(Object.assign(new Error('no short link'), { shortFail: true }));
    var big = function (e) { return e && /too large/i.test(e.message || ''); }, fail = function () { return Object.assign(new Error('short link unavailable'), { shortFail: true }); };
    if (!shortMemo[long]) shortMemo[long] = IB.shortenLink(long).catch(function (e) {
      if (!big(e)) throw e;
      return slimmer(long).then(function (list) {
        var k = 0, next = function () { if (k >= list.length) throw fail(); return IB.shortenLink(list[k++]).catch(function (e2) { if (big(e2)) return next(); throw e2; }); };
        return next();
      });
    }).catch(function () { delete shortMemo[long]; throw fail(); });
    return shortMemo[long];
  };
  IB.shareFailText = function (e) { return e && e.shortFail ? '지금은 링크를 만들 수 없어요. 잠시 뒤 다시 눌러 주세요.' : '링크를 만들 수 없어요'; };
  /* 팩 공유: 짧은 주소로 */
  IB.sharePack = function () {
    if (!IB.packLinkFor) return Promise.reject(new Error('no pack'));
    return Promise.resolve(IB.packLinkFor()).then(function (long) {
      return IB.shortFor(long).then(function (url) { if (window.ibTrack) ibTrack('pack_link'); return IB.shareLink(url, (window.IB_PACK_NAME || '이방뭐야') + ' · 이방뭐야'); });
    });
  };
  function fromV2(p) {
    var F = (window.TD && TD.finishes) || [], lk = p[6], f = typeof lk[0] === 'number' ? F[lk[0]] : F.filter(function (x) { return x[0] === lk[0]; })[0];
    f = f || F[0] || ['', '#111', '', '#fff'];
    var spec = window.SPEC && p[1] && SPEC[p[1]], tx = p[7] || [];
    var o = { rid: p[1], issuer: typeof p[2] === 'number' ? ISS()[p[2]] : p[2], name: p[3], room: p[4], stats: p[5],
      type: spec ? spec.type : tx[0], title: spec ? spec.name : tx[1], copy: spec ? spec.copy : tx[2], sub: tx[4] || '', carry: tx[5] || '',
      look: { finish: f[0], bg: f[1], holo: f[2], ink: f[3], noise: lk[1], edge: lk[2], serial: lk[3], article: lk[4] ? '제' + lk[4][0] + '조 제' + lk[4][1] + '항' : '', paper: !!lk[5] } };
    var d = p[8], q = p[9];
    if (q) { o.line = q[0] || ''; if (q[1]) o.shownTitle = q[1]; }
    if (d) {
      o.detail = { crit: tx[3] || spec?.crit, score: d[0], parts: d[1] ? { margin: d[1][0], rare: d[1][1], fun: d[1][2] } : null, thr: d[2], unit: d[3], lower: !!d[4], stats: p[5],
        weights: d[8] ? { margin: d[8][0], rare: d[8][1], fun: d[8][2] } : undefined,
        ranks: (d[5] || []).map(function (v, k) { return { name: k === d[6] ? p[3] : (k + 1) + '위', v: v, me: k === d[6] }; }) };
      if (d[7]) { o.detail.runUnit = d[7][0] ? '주' : '일'; o.detail.runs = d[7][2].map(function (r) { return { n: r[0], gapBefore: r[2], a: r[4], b: r[5] }; }); o.detail.runTotal = d[7][1]; }
    }
    return o;
  }
  IB.readCertLink = function (hash) {
    var h = (hash === undefined ? location.hash : hash).slice(1);
    try {
      if (h && !/^c=/.test(h)) { var p2 = JSON.parse(unb64(h)); if (p2[0] === 2) return fromV2(p2); }
    } catch (e) {}
    return readV1(h);
  };
  function readV1(h) {
    var m = /(?:^|&)c=([^&]+)/.exec(h); if (!m) return null;
    try {
      var p = JSON.parse(unb64(m[1])), F = (window.TD && TD.finishes) || [], f = F.filter(function (x) { return x[0] === p.l.f; })[0] || F[0] || ['', '#111', '', '#fff'];
      var o = { issuer: p.i, type: p.t, title: p.ti, name: p.n, room: p.r, rid: p.id, copy: p.c, stats: p.s,
        look: { finish: f[0], bg: f[1], holo: f[2], ink: f[3], noise: p.l.n, edge: p.l.e, serial: p.l.s, article: p.l.a, paper: !!p.l.p } };
      if (p.d) o.detail = { crit: p.d.c, score: p.d.sc, parts: p.d.pa, stats: p.d.s, est: p.d.e, unit: p.d.u, thr: p.d.th, lower: !!p.d.lo, weights: p.d.w,
        runs: p.d.ru ? p.d.ru.map(function (r) { return { n: r[0], a: r[1], b: r[2], gapBefore: r[3] }; }) : null, runUnit: p.d.ruu,
        ranks: (p.d.rk || []).map(function (x) { return { name: x[0], v: x[1], label: x[2], me: !!x[3] }; }) };
      return o;
    } catch (e) { return null; }
  }
  IB.shareLink = function (url, title) {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share({ url: url, title: title || '이방뭐야' }).then(function () { if (window.ibTrack) ibTrack('card_link', { how: 'shared' }); return 'shared'; }, function (e) { if (e && e.name === 'AbortError') return 'cancel'; throw e; });
    if (navigator.clipboard) return navigator.clipboard.writeText(url).then(function () { if (window.ibTrack) ibTrack('card_link', { how: 'copied' }); return 'copied'; });
    return Promise.reject(new Error('no share'));
  };

  /* 작은 알림. 크게 보기(z 60) · 시상식(z 95) 위에서도 보이게 맨 위 층에 둠: 그 화면에서 누른 공유의 성공 · 실패가 가려지던 문제 (점검 C-03, R-02). 긴 문장은 더 오래, 좁은 화면에서도 화면 폭을 다 써서 두 줄 안에 */
  IB.toast = function (msg) {
    var t = document.getElementById('ib-toast');
    if (!t) { t = document.createElement('div'); t.id = 'ib-toast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:16px;right:16px;bottom:76px;margin:0 auto;width:fit-content;box-sizing:border-box;z-index:9000;padding:12px 18px;border-radius:22px;background:#111;color:#FFE45C;font:700 14px/1.4 "Noto Sans KR",sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.35);opacity:0;transition:opacity .2s;pointer-events:none;max-width:min(420px,calc(100vw - 32px));text-align:center;word-break:keep-all;text-wrap:balance'; document.body.appendChild(t); }
    t.textContent = msg; t.style.opacity = '1'; clearTimeout(t._h); t._h = setTimeout(function () { t.style.opacity = '0'; }, Math.max(2200, 1000 + String(msg).length * 80));
  };
})();

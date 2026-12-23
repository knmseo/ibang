/* 최근 올린 대화 (디자인, Hans 12-24): 올린 파일을 이 브라우저(IndexedDB)에만 보관해 다시 올리지 않고 고를 수 있게.
   기기 밖으로는 나가지 않음. 30일 뒤 · 다섯 개 넘으면 오래된 것부터 지움. 한 묶음 64MB 넘으면 보관하지 않음. ×로 바로 지움 */
(function () {
  var DB = 'ibang-recent-files', STORE = 'recent', TTL = 30 * 864e5, MAX = 5, CAP = 64 * 1048576;
  var $ = function (id) { return document.getElementById(id); }, box = $('recent'), ul = $('recentList'), go = $('uploadGo'), input = $('uploadFiles');
  if (!box || !ul || !go || !input || !window.indexedDB) return;
  function open() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(STORE, mode), s = t.objectStore(STORE), out;
        t.oncomplete = function () { db.close(); res(out); }; t.onerror = t.onabort = function () { db.close(); rej(t.error); };
        fn(s, function (v) { out = v; });
      });
    });
  }
  var all = function () { return tx('readonly', function (s, done) { var r = s.getAll(); r.onsuccess = function () { done(r.result || []); }; }); };
  var del = function (id) { return tx('readwrite', function (s) { s.delete(id); }); };
  var sig = function (fs) { return fs.map(function (f) { return f.name + ':' + f.size + ':' + (f.lastModified || 0); }).join('|'); };
  /* 이름: 카카오톡 PC 파일 이름의 방 이름 → 인스타그램 HTML <title> · JSON title → 폴더 이름 → 첫 파일 이름 */
  function label(fs, folder) {
    var f = fs[0], k = window.ChatParser && ChatParser.kakaoFileName ? ChatParser.kakaoFileName(f.name) : '';
    if (k) return Promise.resolve(k);
    var m = f.name.match(/^KakaoTalk_?Chat_(.+?)(?:_\d{4}-\d{2}-\d{2}.*)?\.txt$/i); if (m) return Promise.resolve(m[1]);
    if (/\.(html?|json)$/i.test(f.name) && f.slice) {
      return f.slice(0, 8192).text().then(function (t) {
        var x = /\.json$/i.test(f.name) ? (t.match(/"title"\s*:\s*"([^"]{1,80})"/) || [])[1] : (t.match(/<title>([^<]{1,80})<\/title>/i) || [])[1];
        if (x && /\\u00[0-9a-f]{2}/i.test(x)) try { x = decodeURIComponent(escape(JSON.parse('"' + x + '"'))); } catch (e) {}
        return (x || '').trim() || folder || f.name;
      }).catch(function () { return folder || f.name; });
    }
    return Promise.resolve(folder || f.name.replace(/\.[^.]+$/, ''));
  }
  var ago = function (t) { var d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? '오늘' : d === 1 ? '어제' : d + '일 전'; };
  var size = function (n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB'; };
  function render() {
    return all().then(function (rows) {
      var now = Date.now(), live = rows.filter(function (r) { return r.at + TTL > now; }).sort(function (a, b) { return b.at - a.at; });
      rows.filter(function (r) { return live.indexOf(r) < 0 || live.indexOf(r) >= MAX; }).forEach(function (r) { del(r.id); });
      live = live.slice(0, MAX);
      box.hidden = !live.length;
      ul.innerHTML = live.map(function (r) {
        var n = r.files.length, tot = r.files.reduce(function (a, f) { return a + f.size; }, 0);
        return '<li><button type="button" class="rc-pick" data-id="' + IB.esc(r.id) + '"><b>' + IB.esc(r.title) + '</b><small>' + ago(r.at) + ' · ' + (n > 1 ? '파일 ' + n + '개 · ' : '') + size(tot) + '</small></button>'
          + '<button type="button" class="rc-x" data-id="' + IB.esc(r.id) + '" aria-label="' + IB.esc(r.title) + ' 지우기"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></li>';
      }).join('');
      return live;
    }).catch(function () { box.hidden = true; return []; });
  }
  ul.addEventListener('click', function (e) {
    var x = e.target.closest('.rc-x'), p = e.target.closest('.rc-pick');
    if (x) { del(x.dataset.id).then(render); return; }
    if (!p) return;
    all().then(function (rows) {
      var r = rows.find(function (q) { return q.id === p.dataset.id; }); if (!r) return render();
      var files = r.files.map(function (f) { return f instanceof File ? f : new File([f.blob || f], f.name, { type: f.type || '', lastModified: f.lastModified || 0 }); });
      if (window.IBUpload && IBUpload.setFiles) IBUpload.setFiles(files, r.paths || []);
      [].forEach.call(ul.querySelectorAll('.rc-pick'), function (b) { b.classList.toggle('on', b === p); });
      go.focus({ preventScroll: true });
    });
  });
  /* 분석을 시작할 때 지금 고른 파일을 보관 (같은 파일이면 시간만 새로). home.js가 다음 화면으로 넘어가기 전에 기다림 */
  window.IBRecent = { save: function () {
    var fs = Array.from(input.files || []); if (!fs.length) return Promise.resolve();
    var tot = fs.reduce(function (a, f) { return a + f.size; }, 0); if (tot > CAP) return Promise.resolve();
    var paths = window.IBUpload && IBUpload.paths ? Array.from(IBUpload.paths() || []) : [], s = sig(fs);
    return all().then(function (rows) {
      var old = rows.find(function (r) { return r.sig === s; });
      return (old ? Promise.resolve(old.title) : label(fs, paths.length ? (paths[0] || '').split('/')[0] : '')).then(function (title) {
        return tx('readwrite', function (st) { st.put({ id: old ? old.id : String(Date.now()) + Math.random().toString(36).slice(2, 6), sig: s, title: title, at: Date.now(), files: fs, paths: paths }); });
      });
    }).catch(function () {});
  } };
  var dlg = $('pick'); if (dlg) new MutationObserver(function () { if (dlg.open) render(); }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  render();
})();

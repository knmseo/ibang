/* 이방뭐야 공통: 로고, 주소 파라미터 */
window.IB = Object.assign(window.IB || {}, {
  mark: function (size) {
    var s = size ? ' width="' + size + '" height="' + size + '"' : '';
    var id = 'ibm' + Math.random().toString(36).slice(2, 7);
    return '<svg viewBox="0 0 48 48"' + s + ' aria-hidden="true"><defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48"><rect width="48" height="48" fill="#fff"/><path d="M36 11.5v25" stroke="#000" stroke-width="2.4" stroke-dasharray="2.4 2.8" stroke-linecap="round"/><ellipse cx="15" cy="24" rx="5" ry="6.4" fill="#000"/><ellipse cx="27" cy="24" rx="5" ry="6.4" fill="#000"/></mask></defs><path d="M7 7h34a4 4 0 0 1 4 4v7.8a5.2 5.2 0 0 0 0 10.4V37a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-7.8a5.2 5.2 0 0 0 0-10.4V11a4 4 0 0 1 4-4z" fill="currentColor" mask="url(#' + id + ')"/><circle cx="17.5" cy="22.2" r="2.8" fill="currentColor"/><circle cx="29.5" cy="22.2" r="2.8" fill="currentColor"/></svg>';
  },
  esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
  /* 맥락 신경망(ctx-model.bin)이 사이트에 들어가면 true 로. 홈 · 업로드 창의 보안 문구가 신경망 문장으로 바뀜 */
  contextModel: true,
  isProductionSite: function(url=location){
    return IB_CONFIG.isProduction(url);
  },
  issuancePool: function(room,pool){
    return room==='upload'&&pool==='live'&&IB.isProductionSite()?'live':'test';
  },
  storeChat: function(chat){return ChatStorage.storeChat(chat,IB.issuancePool('upload','live'));},
  sessionId: function(){return ChatStorage.id();},
  readSession: function(){return ChatStorage.read(ChatStorage.id());},
  clearSession: function(){return ChatStorage.clear();},
  loadDB: function(pool){
    const scope=IB.issuancePool('upload',pool);
    try{
      const raw=localStorage.getItem('ibang-issuance-'+scope);
      const d=JSON.parse(raw??(scope==='test'?localStorage.getItem('ibang-sim-db'):null));
      if(d&&d.serials&&Number.isSafeInteger(d.counter))return d;
    }catch(e){}
    return {serials:{},counter:38411};
  },
  saveDB: function(db,pool){
    const scope=IB.issuancePool('upload',pool);
    try{localStorage.setItem('ibang-issuance-'+scope,JSON.stringify(db));return true;}catch(e){return false;}
  },
  withIssuanceDB: async function(pool,operation){
    const scope=IB.issuancePool('upload',pool);
    const run=()=>operation(IB.loadDB(scope));
    const locks=globalThis.navigator?.locks;
    return locks?locks.request('ibang-issuance-'+scope,run):run();
  },
  /* 대화 인용을 채팅 화면처럼: rows = [{who, text | media | event, at, role}] · opt.me = 오른쪽에 둘 사람, opt.roles = 역할 이름.
     기기 안에서만 그리고, 저장 이미지에서는 data-snap-hide로 빠짐 */
  chat: function (rows, opt) {
    opt = opt || {}; var e = IB.esc, out = '', prevWho = null, prevDay = null;
    var hue = function (n) { var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return h % 360; };
    var ev = { enter: '입장', leave: '퇴장', photo: '사진', media: '미디어' };
    (rows || []).forEach(function (r) {
      var m = /^(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(r.at || ''), day = m ? m[1] + '-' + m[2] : null, time = m ? m[3] + ':' + m[4] : (/^\d{2}:\d{2}/.test(r.at || '') ? r.at.slice(0, 5) : '');
      if (day && day !== prevDay && !opt.noDays) { out += '<p class="ibc-day">' + (+m[1]) + '월 ' + (+m[2]) + '일</p>'; prevWho = null; }
      if (day) prevDay = day;
      if (r.event && !r.text) { out += '<p class="ibc-ev">' + e((r.who ? r.who + ' · ' : '') + (ev[r.event] || '기록')) + (r.count ? ' × ' + e(r.count) : '') + (time ? ' · ' + time : '') + '</p>'; prevWho = null; return; }
      var who = r.who || '', me = opt.me && who === opt.me, cont = who === prevWho, role = opt.roles && r.role && opt.roles[r.role];
      out += '<div class="ibc-row ' + (me ? 'ibc-r' : 'ibc-l') + (cont ? ' ibc-cont' : '') + (r.role === 'context' ? ' ibc-ctx' : '') + '">' +
        (me ? '' : '<span class="ibc-av" aria-hidden="true" style="--h:' + hue(who) + '">' + e(Array.from(who)[0] || '?') + '</span>') +
        '<div class="ibc-col">' + (!me && !cont && who ? '<b class="ibc-name">' + e(who) + '</b>' : '') + (role ? '<span class="ibc-role">' + e(role) + '</span>' : '') +
        '<div class="ibc-line"><p class="ibc-b' + (r.text ? '' : ' ibc-media') + '">' + e(r.text || r.media || '미디어') + '</p>' + (time ? '<time>' + time + '</time>' : '') + '</div></div></div>';
      prevWho = who;
    });
    return '<div class="ibc' + (opt.compact ? ' ibc-compact' : '') + '">' + out + '</div>';
  },
  /* 흐름 단계 막대 (Hans 12-24): 방 이름 > 칭호 > 시상식 > 우리 방 전체 > 세부 수치. 누르면 그 단계로. cur = 0–4, o.noRoom = 방 이름 단계 없음.
     통계의 두 쪽도 이 막대가 진행 막대 노릇(nav.fill(k, 0–1): 지금 단계가 얼마나 찼는지)
     o.go(k) 를 주면 그 페이지 안에서 처리(예: 칭호 페이지의 시상식), 아니면 주소로 이동 */
  flowBar: function (cur, room, o) {
    o = o || {}; var e = IB.esc, r = encodeURIComponent(room || 'group');
    var S = [['방 이름', 'stats.html?room=' + r], ['칭호', 'certs.html?room=' + r], ['시상식', 'certs.html?room=' + r + '&aw=1'], ['우리 방 전체', 'stats.html?room=' + r + '&feed=1'], ['세부 수치', 'stats.html?room=' + r + '&feed=1&pg=2']];
    var nav = document.createElement('nav'); nav.className = 'flow-bar'; nav.setAttribute('aria-label', '진행 단계');
    nav.innerHTML = '<ol>' + S.map(function (x, k) {
      if (k === 0 && o.noRoom) return '';
      return '<li class="' + (k < cur ? 'done' : k === cur ? 'on' : '') + '"><a href="' + x[1] + '" data-step="' + k + '"' + (k === cur ? ' aria-current="step"' : '') + '><i></i><span>' + e(x[0]) + '</span></a></li>';
    }).join('') + '</ol>';
    nav.addEventListener('click', function (ev) { var a = ev.target.closest('[data-step]'); if (!a) return; if (o.go && o.go(+a.dataset.step) !== false) { ev.preventDefault(); return; } document.documentElement.classList.add('leaving'); }); /* 다른 페이지로 갈 때는 불러오기 표시 */
    nav.set = function (k) { cur = k; [].forEach.call(nav.querySelectorAll('li'), function (li) { var s = +li.firstChild.dataset.step; li.className = s < k ? 'done' : s === k ? 'on' : ''; if (s === k) li.firstChild.setAttribute('aria-current', 'step'); else li.firstChild.removeAttribute('aria-current'); }); };
    nav.fill = function (k, f) { var a = nav.querySelector('[data-step="' + k + '"]'); if (a) a.parentNode.style.setProperty('--p', Math.round(Math.max(0, Math.min(1, f)) * 100) + '%'); };
    return nav;
  },
  room: function () {
    var r = new URLSearchParams(location.search).get('room');
    return r === 'upload' ? 'upload' : r === 'duo' ? 'duo' : 'group';
  }
});

/* 보안 문구: 신경망이 켜졌을 때만 신경망 문장을 보임 */
(function(){function apply(){var on=!!(window.IB&&IB.contextModel);document.querySelectorAll('[data-nn]').forEach(function(e){e.hidden=(e.getAttribute('data-nn')==='on')!==on;});}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();}})();
/* 겹쳐 뜨는 화면 (점검 N-01 · A-01): 열 때 방문 기록을 하나 쌓아 뒤로 = 닫기, 열린 동안 뒤 화면은 inert(Tab · 화면 읽기가 못 들어감).
   IB.layer(el, close, {inert:false}) → {close()} : close()는 닫을 때 부름(기록을 되돌림). 뒤로로 닫히면 close 콜백이 불림 */
IB.layer = function (el, onClose, opt) {
  var useInert = !(opt && opt.inert === false), others = useInert ? [].filter.call(document.body.children, function (n) { return n !== el && !n.contains(el) && !n.inert && n.id !== 'ib-toast' && n.tagName !== 'SCRIPT'; }) : [];
  others.forEach(function (n) { n.inert = true; });
  var id = Math.random().toString(36).slice(2), done = false;
  try { history.pushState(Object.assign({}, history.state, { ibLayer: id }), ''); } catch (e) {}
  function finish() { if (done) return false; done = true; removeEventListener('popstate', onPop); others.forEach(function (n) { n.inert = false; }); return true; }
  function onPop() { if (finish() && onClose) onClose(); }
  addEventListener('popstate', onPop);
  return { close: function () { if (finish() && history.state && history.state.ibLayer === id) history.back(); } };
};
/* Esc로 겹친 화면을 닫은 뒤 돌아간 버튼에 노란 키보드 테두리가 생기지 않게: Esc 뒤에는 Tab · 방향키를 다시 누를 때까지 숨김 (Hans 12-23) */
(function () {
  if (typeof document === 'undefined') return;
  var de = document.documentElement;
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape') de.classList.add('no-ring');
    else if (e.key === 'Tab' || /^Arrow/.test(e.key)) de.classList.remove('no-ring');
  }, true);
  addEventListener('pointerdown', function () { de.classList.remove('no-ring'); }, true);
})();

/* 이방뭐야 공통: 로고, 미니 티켓, 주소 파라미터 */
window.IB = Object.assign(window.IB || {}, {
  mark: function (size) {
    var s = size ? ' width="' + size + '" height="' + size + '"' : '';
    var id = 'ibm' + Math.random().toString(36).slice(2, 7);
    return '<svg viewBox="0 0 48 48"' + s + ' aria-hidden="true"><defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48"><rect width="48" height="48" fill="#fff"/><path d="M36 11.5v25" stroke="#000" stroke-width="2.4" stroke-dasharray="2.4 2.8" stroke-linecap="round"/><ellipse cx="15" cy="24" rx="5" ry="6.4" fill="#000"/><ellipse cx="27" cy="24" rx="5" ry="6.4" fill="#000"/></mask></defs><path d="M7 7h34a4 4 0 0 1 4 4v7.8a5.2 5.2 0 0 0 0 10.4V37a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-7.8a5.2 5.2 0 0 0 0-10.4V11a4 4 0 0 1 4-4z" fill="currentColor" mask="url(#' + id + ')"/><circle cx="17.5" cy="22.2" r="2.8" fill="currentColor"/><circle cx="29.5" cy="22.2" r="2.8" fill="currentColor"/></svg>';
  },
  esc: function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
  miniTicket: function (o) {
    var e = IB.esc;
    return '<div class="mt" style="background:' + o.bg + ';color:' + o.ink + '"><div class="h"><span>' + e(o.issuer) + '</span><span>No.' + o.serial + '</span></div>' +
      '<div class="d">' + e(o.doc) + '</div><div class="n">' + e(o.room) + '</div><div class="t">' + e(o.title) + '</div>' +
      '<div class="s"><span>이방뭐야 발급</span><b>#' + o.serial.toLocaleString('ko-KR') + '</b></div></div>';
  },
  storeChat: function(chat){return ChatStorage.storeChat(chat);},
  sessionId: function(){return ChatStorage.id();},
  readSession: function(){return ChatStorage.read(ChatStorage.id());},
  clearSession: function(){return ChatStorage.clear();},
  loadDB: function(){try{const d=JSON.parse(localStorage.getItem('ibang-sim-db'));if(d&&d.serials&&Number.isSafeInteger(d.counter))return d;}catch(e){}return {serials:{},counter:38411};},
  saveDB: function(db){try{localStorage.setItem('ibang-sim-db',JSON.stringify(db));return true;}catch(e){return false;}},
  room: function () {
    var r = new URLSearchParams(location.search).get('room');
    return r === 'upload' ? 'upload' : r === 'duo' ? 'duo' : 'group';
  }
});

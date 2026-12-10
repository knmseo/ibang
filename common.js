/* 이방뭐야 공통: 로고, 미니 티켓, 주소 파라미터 */
window.IB = {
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
  storeChat: async function(chat) {
    const json=JSON.stringify(chat);
    try{sessionStorage.setItem('ibang-upload',json);return;}catch(e){}
    if(typeof CompressionStream==='undefined')throw Error('브라우저 저장 공간 부족');
    const buffer=await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    const bytes=new Uint8Array(buffer);let binary='';
    for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
    sessionStorage.setItem('ibang-upload','gz:'+btoa(binary));
  },
  chat: async function(key) {
    if(key!=='upload')return Engine.gen(Engine.ROOMS[key]);
    const raw=sessionStorage.getItem('ibang-upload');
    if(!raw){location.replace('index.html');throw Error('대화 파일을 다시 올려 주세요.');}
    if(raw.startsWith('gz:')){
      const bytes=Uint8Array.from(atob(raw.slice(3)),c=>c.charCodeAt(0));
      return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    }
    return JSON.parse(raw);
  },
  loadDB: function(){try{const d=JSON.parse(localStorage.getItem('ibang-sim-db'));if(d&&d.serials&&Number.isSafeInteger(d.counter))return d;}catch(e){}return {serials:{},counter:38411};},
  saveDB: function(db){try{localStorage.setItem('ibang-sim-db',JSON.stringify(db));return true;}catch(e){return false;}},
  room: function () {
    var r = new URLSearchParams(location.search).get('room');
    return r === 'upload' ? 'upload' : r === 'duo' ? 'duo' : 'group';
  }
};

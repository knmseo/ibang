/* 여러 파일이 함께 쓰는 작은 함수. 브라우저 · 워커: IBUtil · Node: require('./util.js') */
(function (root) {
  'use strict';
  /* FNV-1a 32비트 해시: 같은 글이면 늘 같은 수 (시드 · 무작위 고르기의 바탕) */
  function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  /* 중앙값 (빈 배열은 null) */
  function median(a) { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; }
  const api = { fnv, median };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.IBUtil = api;
})(typeof self !== 'undefined' ? self : globalThis);

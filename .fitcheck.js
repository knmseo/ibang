/* 지도 맞춤 확인: 같은 기간 사람끼리 2차원 거리 vs 닮은 정도(%) 순위 상관 */
global.window={};const fs=require('fs');
const E=(()=>{const m={exports:{}};new Function('module','exports','window',fs.readFileSync(process.argv[2],'utf8'))(m,m.exports,global.window);return m.exports.compute?m.exports:global.window.IB&&global.window.IB.engine||m.exports;})();
console.log(Object.keys(E).slice(0,5));

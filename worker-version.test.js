/* 통계 페이지가 부르는 분석 워커 주소의 ?v=는 analysis-worker.js 내용의 해시여야 함.
   워커 파일(엔진 버전 포함)을 바꾸고 ?v=를 안 올리면 브라우저가 옛 워커를 써서 '분석 프로그램 버전이 맞지 않습니다'가 뜸 (2026-12-21) */
'use strict';
const fs = require('fs'), crypto = require('crypto'), assert = require('node:assert/strict');
for (const [page, worker] of [['stats.html', 'analysis-worker.js'], ['index.html', 'parse-worker.js']]) {
  const h = crypto.createHash('sha1').update(fs.readFileSync(__dirname + '/' + worker)).digest('hex').slice(0, 8);
  const m = fs.readFileSync(__dirname + '/' + page, 'utf8').match(new RegExp(worker.replace('.', '\\.') + '\\?v=([^\'"]+)'));
  assert.ok(m, page + '에 워커 주소 없음');
  assert.equal(m[1], 'w' + h, worker + '가 바뀌었음: ' + page + '의 워커 주소를 ' + worker + '?v=w' + h + ' 로 바꾸세요');
}
console.log('Worker URL versions match their content (analysis, parse)');

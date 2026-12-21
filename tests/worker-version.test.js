/* 모든 스크립트 · 스타일 주소의 ?v=는 그 파일 내용의 해시(앞 8자)여야 함. 페이지마다 같은 파일에 다른 ?v=가 붙으면
   어떤 페이지는 옛 코드를 받음 (예: 워커가 옛 엔진을 써서 '분석 프로그램 버전이 맞지 않습니다'). 고친 뒤: python3 tools/stamp.py */
'use strict';
const {spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const r=spawnSync('python3',[__dirname+'/../tools/stamp.py','--check'],{encoding:'utf8'});
assert.equal(r.status,0,(r.stdout+r.stderr).trim()+'\n→ python3 tools/stamp.py');
console.log('Every script and stylesheet URL version matches its content');

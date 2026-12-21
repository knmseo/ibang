/* main에 올라갈 때마다 버전 끝자리(PATCH)를 하나 올리고 메인 표시와 version.json을 맞춥니다.
   큰 변화는 사람이 version.json의 MAJOR나 MINOR를 올리고 PATCH를 0으로 두면 됩니다. */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const file = path.join(root, 'version.json'), page = path.join(root, 'index.html');
const { version } = JSON.parse(fs.readFileSync(file, 'utf8'));
const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
if (!m) throw Error('version.json must be MAJOR.MINOR.PATCH, got ' + version);
const next = process.argv.includes('--keep') ? version : [m[1], m[2], +m[3] + 1].join('.');
fs.writeFileSync(file, JSON.stringify({ version: next }, null, 2) + '\n');
const html = fs.readFileSync(page, 'utf8'), re = /(id="siteVersionNumber">)[^<]*(<)/;
if (!re.test(html)) throw Error('index.html has no #siteVersionNumber');
fs.writeFileSync(page, html.replace(re, '$1' + next + '$2'));
console.log(next);

/* 광고 심사 · 검색 노출에 필요한 것이 페이지가 바뀌어도 빠지지 않게 막음.
   새 페이지를 만들었는데 이 테스트가 실패하면:
   - 루트 .html: <head>에 analytics.js와 google-adsense-account 메타를 넣고, 검색에 보일 페이지면 tools/guides.py PUBLIC에 추가
   - 안내 글: tools/guides.py PAGES에 쓰고 `python3 tools/guides.py` 실행 (guide/*.html과 sitemap.xml이 다시 만들어짐) */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const R = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(R, f), 'utf8');
const CLIENT = 'ca-pub-4991202420947732', PUB = CLIENT.replace('ca-', '');
const cfg = read('assets/js/core/config.js'); assert.ok(cfg.includes(CLIENT), '광고 설정의 게시자 ID가 바뀌면 여기와 ads.txt도');
assert.match(read('ads.txt'), new RegExp('google\\.com, ' + PUB + ', DIRECT, f08c47fec0942fa0'));
const robots = read('robots.txt'); assert.match(robots, /Sitemap: https:\/\/thisbang\.com\/sitemap\.xml/); assert.doesNotMatch(robots, /Disallow: \/\s*$/m, '사이트 전체를 막으면 심사 불가');
const sitemap = read('sitemap.xml'), locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const root = fs.readdirSync(R).filter(f => f.endsWith('.html')), guides = fs.readdirSync(path.join(R, 'guide')).filter(f => f.endsWith('.html')).map(f => 'guide/' + f);
const text = s => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
for (const f of [...root, ...guides]) {
  const s = read(f), head = (s.match(/<head[^>]*>([\s\S]*?)<\/head>/) || [])[1] || '';
  assert.ok(/analytics\.js\?v=[0-9a-f]+/.test(head), f + ': <head>에 analytics.js 없음');
  assert.ok(head.includes('name="google-adsense-account" content="' + CLIENT + '"'), f + ': <head>에 google-adsense-account 메타 없음');
}
/* 앱 화면(대화가 있어야 보임)을 뺀 루트 페이지는 sitemap에 있어야 함 */
const APP = new Set(['stats.html', 'certs.html', 'certificate.html']);
for (const f of root) if (!APP.has(f)) assert.ok(locs.includes(f === 'index.html' ? 'https://thisbang.com/' : 'https://thisbang.com/' + f), f + ': sitemap.xml에 없음 (tools/guides.py PUBLIC)');
for (const f of guides) {
  const s = read(f), url = 'https://thisbang.com/' + (f === 'guide/index.html' ? 'guide/' : f);
  assert.ok(locs.includes(url), f + ': sitemap.xml에 없음 (python3 tools/guides.py)');
  assert.ok(s.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CLIENT), f + ': 광고 코드 없음');
  assert.match(s, /<link rel="canonical" href="https:\/\/thisbang\.com\/guide\//); assert.match(s, /<meta name="description" content="[^"]{30,}">/);
  const body = text((s.match(/<main[\s\S]*?<aside/) || [''])[0]); assert.ok(body.length >= 650, f + ': 안내 글이 너무 짧음 (' + body.length + '자)');
  for (const link of ['../privacy.html', '../terms.html', '../index.html']) assert.ok(s.includes('href="' + link), f + ': 바닥글 링크 없음 ' + link);
}
for (const u of locs) { const f = u.replace('https://thisbang.com/', '') || 'index.html'; assert.ok(fs.existsSync(path.join(R, f.endsWith('/') ? f + 'index.html' : f)), 'sitemap에 없는 파일: ' + u); }
assert.ok(read('index.html').includes('href="guide/"'), '첫 화면에서 가이드로 가는 링크가 있어야 크롤러가 찾음');
console.log('Site pages: analytics + AdSense account on every page, guides with ad code and enough text, robots/sitemap/ads.txt consistent');

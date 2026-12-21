#!/usr/bin/env python3
"""엔진 · 파서 · 워커 주소의 ?v=를 파일 내용 해시로 다시 맞춤 (worker-version.test.js가 검사).
engine.js나 parse.js나 워커를 고친 뒤: python3 tools/bump.py"""
import hashlib, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
h = lambda f: hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]
def sub(path, pat, val):
    s = open(path, encoding='utf-8', newline='').read()
    t = re.sub(pat, val, s)
    if t != s:
        open(path, 'w', encoding='utf-8', newline='').write(t); print('updated', path)
for f in ['stats.html', 'certs.html', 'analysis-worker.js']:
    sub(f, r"engine\.js\?v=[^'\"]+", 'engine.js?v=e' + h('engine.js'))
sub('parse-worker.js', r"parse\.js\?v=[^'\"]+", 'parse.js?v=p' + h('parse.js'))
sub('stats.html', r"analysis-worker\.js\?v=[^'\"]+", 'analysis-worker.js?v=w' + h('analysis-worker.js'))
sub('index.html', r"parse-worker\.js\?v=[^'\"]+", 'parse-worker.js?v=w' + h('parse-worker.js'))

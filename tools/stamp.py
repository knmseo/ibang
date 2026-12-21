#!/usr/bin/env python3
"""모든 스크립트 · 스타일 주소의 ?v=를 그 파일 내용 해시(앞 8자)로 맞춤.
파일을 고친 뒤 커밋 전에: python3 tools/stamp.py   (stamp.test.js가 검사)
워커처럼 다른 파일 주소를 품은 파일은 안쪽 주소가 바뀌면 자기 해시도 바뀌므로, 더 바뀌지 않을 때까지 되풀이."""
import hashlib, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
REF = re.compile(r"""(?P<q>["'])(?P<path>(?!https?:|//)[^"'?#\s]+\.(?:js|css))\?v=[^"'#\s]*(?P=q)""")
SKIP = {'.git', 'node_modules', 'supabase'}


def sources():
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in SKIP]
        for f in files:
            if f.endswith(('.html', '.js')) and not f.endswith('.test.js'):
                yield os.path.join(d, f)


def digest(path):
    with open(path, 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:8]


def stamp(check=False):
    stale = []
    for _ in range(6):
        changed = False
        for src in sources():
            text = open(src, encoding='utf-8', newline='').read()
            base = os.path.dirname(src)
            # 페이지에서 떼어 낸 스크립트(assets/js/pages)의 주소는 페이지 기준 = 사이트 맨 위
            if os.path.relpath(src, ROOT).startswith(os.path.join('assets', 'js', 'pages')):
                base = ROOT

            def fix(m):
                target = os.path.normpath(os.path.join(base, m.group('path')))
                if not os.path.isfile(target):
                    sys.exit('없는 파일: %s → %s' % (os.path.relpath(src, ROOT), m.group('path')))
                return m.group('q') + m.group('path') + '?v=' + digest(target) + m.group('q')

            new = REF.sub(fix, text)
            if new != text:
                changed = True
                if check:
                    stale.append(os.path.relpath(src, ROOT))
                    continue
                open(src, 'w', encoding='utf-8', newline='').write(new)
                print('updated', os.path.relpath(src, ROOT))
        if check or not changed:
            break
    return stale


if __name__ == '__main__':
    if '--check' in sys.argv:
        stale = stamp(check=True)
        if stale:
            print('?v= 가 내용과 다름:', ', '.join(sorted(set(stale))))
            sys.exit(1)
    else:
        stamp()

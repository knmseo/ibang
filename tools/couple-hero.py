#!/usr/bin/env python3
"""커플 모드 첫 화면 그림 (Hans 12-25): 홈 히어로와 같은 등각(아이소메트릭) 타일 다섯 장을 분홍 팔레트로.
couple.html 의 <!--cp-art--> … <!--/cp-art--> 사이를 다시 씀.  실행: python3 tools/couple-hero.py"""
import math, re, pathlib
C, S = math.cos(math.radians(30)), .5
INK, PK, PKD, YL, YLD, WH, SOFT = '#2B0A1A', '#FF8FB8', '#E8316F', '#FFE45C', '#E6C63F', '#fff', '#FFD3E2'
def P(x, y, z=0): return ((x - y) * C, (x + y) * S - z)
def pts(a): return ' '.join('%.0f,%.0f' % p for p in a)
def rrect(x0, y0, x1, y1, r, n=3):
    o = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); o.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return o
def heart(cx, cy, s, n=40):
    o = []
    for i in range(n):
        t = 2 * math.pi * i / n
        hx = 16 * math.sin(t) ** 3; hy = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        # 화면에서 똑바로 서 보이도록: 하트의 위쪽이 화면 위(-x,-y 방향)를 향하게
        o.append((cx + s * (hx - hy) * .7071, cy + s * (-hx - hy) * .7071))
    return o
def prism(poly, z0, z1, top, side, dark=None, stroke=None):
    """땅 위 다각형을 z0→z1 로 세움. 옆면은 뒤에서 앞으로 칠하고 윗면을 덮음."""
    out, n = [], len(poly); faces = []
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        faces.append(((a[0] + a[1] + b[0] + b[1]) / 2, a, b))
    for _, a, b in sorted(faces, key=lambda f: f[0]):
        if (b[0] - a[0]) * 1 + (b[1] - a[1]) * -1 == 0 and b[0] < a[0]: pass
        right = (b[0] - a[0]) - (b[1] - a[1]) > 0  # 화면 오른쪽을 보는 면은 조금 더 어둡게
        f = (dark or side) if right else side
        out.append('<polygon points="%s" fill="%s" stroke="%s" stroke-width="1"/>' % (pts([P(*a, z0), P(*b, z0), P(*b, z1), P(*a, z1)]), f, f))
    out.append('<polygon points="%s" fill="%s"%s/>' % (pts([P(x, y, z1) for x, y in poly]), top, ' stroke="%s" stroke-width="3" stroke-linejoin="round"' % stroke if stroke else ''))
    return ''.join(out)
def text(s, x, y, size, fill, z=0, w=900, anchor='middle', ls=-1):
    e, f = P(x, y, z)  # 땅에 누운 글자: 글줄은 오른쪽 아래로
    return '<text transform="matrix(%.4f %.4f %.4f %.4f %.1f %.1f)" font-size="%d" font-weight="%d" fill="%s" text-anchor="%s" letter-spacing="%s">%s</text>' % (C, S, -C, S, e, f, size, w, fill, anchor, ls, s)
L = 143
def tile(): return '<polygon points="%s" fill="%s" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>' % (pts([P(x, y) for x, y in rrect(-L, -L, L, L, 26, 7)]), INK)
def glow(): return '<polygon class="gl" points="%s" fill="#FFC2D6"/>' % pts([P(x, y, -60) for x, y in rrect(-L, -L, L, L, 26, 7)])

def t_heart():
    return prism(heart(8, 8, 6.4), 0, 46, PK, PKD, '#C41F5B')
def t_dday():
    return text('우리가 만난 지', 0, -62, 25, SOFT, w=800) + text('D+354', 0, 22, 82, YL, ls=-4) + ''.join(prism(rrect(-96 + i * 28, 62, -76 + i * 28, 82, 6, 2), 0, 8, PK if i < 5 else '#5A2140', PKD if i < 5 else '#431530') for i in range(7))
def t_vs():
    return (prism(rrect(-96, -70, -12, 14, 14), 0, 118, YL, YLD, '#C9AE2E') + text('64%', -54, -16, 30, INK, z=118, ls=-1)
            + prism(rrect(12, -70, 96, 14, 14), 0, 58, PK, PKD, '#C41F5B') + text('36%', 54, -16, 30, INK, z=58, ls=-1) + text('먼저 연락하는 사람', 0, 84, 25, SOFT, w=800))
def t_talk():
    return (prism(rrect(-104, -78, 40, -18, 22), 0, 20, WH, '#E9C9D5', '#D3A9B9') + text('보고 싶어', -32, -36, 27, INK, z=20)
            + prism(rrect(-36, 4, 104, 64, 22), 0, 20, YL, YLD, '#C9AE2E') + text('나도 ♥', 34, 46, 27, INK, z=20)
            + text('사랑해 163번', 0, 112, 25, SOFT, w=800))
def t_days():
    o = text('하루도 안 빠지고', 0, -88, 24, SOFT, w=800)
    for r in range(4):
        for c in range(6):
            on = r * 6 + c < 19; x, y = -92 + c * 34, -60 + r * 34
            o += prism(rrect(x, y, x + 24, y + 24, 8, 2), 0, 14 if on else 4, YL if on else '#5A2140', YLD if on else '#431530', '#C9AE2E' if on else '#431530')
    return o + text('112일', 0, 116, 34, YL, ls=-1)
DX, DY = 585, 169
SPOTS = [(-DX / 2, 0, t_dday, -1.1), (DX / 2, 0, t_days, -3.6), (-DX, DY, t_talk, -2.4), (0, DY, t_heart, -5.0), (DX, DY, t_vs, -.3)]
def build():
    g = ''.join('<g transform="translate(%.1f %.1f)"><g class="gw" style="animation-delay:%ss">%s</g></g>' % (x, y, d, glow()) for x, y, _, d in SPOTS)
    g += ''.join('<g transform="translate(%.1f %.1f)"><g class="tl" style="animation-delay:%ss">%s%s</g></g>' % (x, y, d, tile(), f()) for x, y, f, d in SPOTS)
    return ('<svg viewBox="-845 -190 1690 560" role="presentation" focusable="false"><defs><filter id="cpGl" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="30 19"/></filter></defs>' + g + '</svg>')
if __name__ == '__main__':
    p = pathlib.Path(__file__).resolve().parent.parent / 'couple.html'; s = p.read_text()
    s2 = re.sub(r'<!--cp-art-->.*?<!--/cp-art-->', lambda m: '<!--cp-art-->' + build() + '<!--/cp-art-->', s, flags=re.S)
    assert s2 != s or '<!--cp-art-->' in s; p.write_text(s2); print('ok', len(build()))

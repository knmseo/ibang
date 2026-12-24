"""앱별 '대화 내보내기' 가이드 본문 (guides.py가 불러 씀).

올리기 창에서 앱 고르기와 단계 목록을 없애면서(자동 감지만, Hans 12-23) 내보내는 방법은 이 가이드가 맡음.
- 기기별 탭(아이폰 · 안드로이드 · PC): 스크립트가 지금 기기 탭을 열어 줌. 스크립트가 없으면 셋 다 보임
- 단계마다 '어디를 누르는지' 그림. 그림은 직접 그린 도식이며 앱 화면을 베낀 것이 아님(메뉴 위치만 표시)
- 메뉴 이름 · 순서는 앱 버전에 따라 조금씩 다름. 확인한 것만 적고, 다를 수 있는 곳은 그렇게 적음
예시는 모두 지어낸 것.
"""
import html

Y = '#FFE45C'      # 누를 곳
INK = '#101010'
LINE = '#3d3d3d'
MUTE = '#8f8f8f'


def _svg(inner, w=132, h=216):
    return '<svg class="g-ill" viewBox="0 0 %d %d" aria-hidden="true" focusable="false">%s</svg>' % (w, h, inner)


def _phone(inner):
    return _svg('<rect x="3" y="3" width="126" height="210" rx="17" fill="#0d0d0d" stroke="#5c5c5c" stroke-width="2"/>'
                '<rect x="52" y="8" width="28" height="5" rx="2.5" fill="#2e2e2e"/>' + inner)


def _t(x, y, s, size=10, fill='#fff', weight=700, anchor='start'):
    return '<text x="%s" y="%s" font-size="%s" font-weight="%s" fill="%s" text-anchor="%s">%s</text>' % (x, y, size, weight, fill, anchor, html.escape(s))


def _fit(label, width, top=12.5):
    """칸 너비(width)에 들어가는 글자 크기: 한글 한 자 = 1em, 공백 = 0.3em"""
    em = sum(.3 if ch == ' ' else .62 if ch.isascii() else 1 for ch in label) or 1
    return round(min(top, width / em), 1)


def _ring(cx, cy, r=13):
    return '<circle cx="%s" cy="%s" r="%s" fill="none" stroke="%s" stroke-width="2.5"/><circle cx="%s" cy="%s" r="%s" fill="%s" opacity=".16"/>' % (cx, cy, r, Y, cx, cy, r, Y)


def _hdr(title, right=''):
    return ('<path d="M14 30l-5 5 5 5" fill="none" stroke="#bbb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
            + _t(24, 39, title, _fit(title, 76, 11.5)) + right + '<path d="M9 50h114" stroke="%s"/>' % LINE)


def _bubbles(dim=1):
    o = ' opacity="%s"' % dim if dim != 1 else ''
    return ('<g%s><rect x="12" y="62" width="62" height="16" rx="8" fill="#2c2c2c"/><rect x="12" y="84" width="44" height="16" rx="8" fill="#2c2c2c"/>'
            '<rect x="62" y="108" width="58" height="16" rx="8" fill="#6b5f1f"/><rect x="12" y="132" width="70" height="16" rx="8" fill="#2c2c2c"/>'
            '<rect x="76" y="156" width="44" height="16" rx="8" fill="#6b5f1f"/><rect x="12" y="186" width="108" height="16" rx="8" fill="#1d1d1d" stroke="%s"/></g>' % (o, LINE))


def ill_room(hl='menu'):
    """채팅방: 오른쪽 위 메뉴(≡) · 점 세 개(⋮) · 위쪽 방 이름 중 누를 곳"""
    burger = '<path d="M106 31h12M106 35h12M106 39h12" stroke="#ddd" stroke-width="2" stroke-linecap="round"/>'
    dots = '<circle cx="112" cy="29" r="1.8" fill="#ddd"/><circle cx="112" cy="35" r="1.8" fill="#ddd"/><circle cx="112" cy="41" r="1.8" fill="#ddd"/>'
    if hl == 'title':
        mark = '<rect x="19" y="24" width="70" height="22" rx="8" fill="%s" opacity=".16"/><rect x="19" y="24" width="70" height="22" rx="8" fill="none" stroke="%s" stroke-width="2.5"/>' % (Y, Y)
        return _phone(_hdr('대화방 이름', burger) + mark + _bubbles())
    return _phone(_hdr('채팅방', dots if hl == 'dots' else burger) + _ring(112, 35) + _bubbles())


def ill_drawer():
    """채팅방 메뉴(옆에서 나오는 판): 아래쪽 톱니바퀴"""
    gear = ('<g transform="translate(110 196)" fill="none" stroke="#eee" stroke-width="2"><circle r="3.2"/>'
            '<path d="M0-8v3M0 5v3M-8 0h3M5 0h3M-5.7-5.7l2.1 2.1M3.6 3.6l2.1 2.1M-5.7 5.7l2.1-2.1M3.6-3.6l2.1-2.1" stroke-linecap="round"/></g>')
    rows = ''.join('<circle cx="56" cy="%d" r="7" fill="#333"/><rect x="68" y="%d" width="44" height="6" rx="3" fill="#333"/>' % (y, y - 3) for y in (72, 96, 120, 144))
    return _phone(_bubbles(.25) + '<rect x="40" y="18" width="88" height="194" rx="0" fill="#1b1b1b"/><path d="M40 18v194" stroke="%s"/>' % LINE
                  + _t(50, 44, '채팅방 서랍', 11.5, '#ddd') + rows + '<path d="M40 180h88" stroke="%s"/>' % LINE + gear + _ring(110, 196))


def ill_rows(title, label, at=2, n=5):
    """설정 목록: label 줄을 누름"""
    out = _hdr(title)
    for i in range(n):
        y = 62 + i * 28
        if i == at:
            out += '<rect x="8" y="%d" width="116" height="24" rx="7" fill="%s"/>' % (y - 4, Y) + _t(14, y + 12.5, label, _fit(label, 106), INK, 800)
        else:
            out += '<rect x="14" y="%d" width="%d" height="7" rx="3.5" fill="#333"/>' % (y + 5, (58, 74, 46, 66, 52)[i % 5])
        out += '<path d="M9 %dh114" stroke="#262626"/>' % (y + 22)
    return _phone(out)


def ill_sheet(options, hl=0, title=''):
    """아래에서 올라오는 선택 창: options 중 hl번째를 누름"""
    n = len(options); top = 206 - n * 30 - (20 if title else 8)
    out = _bubbles(.25) + '<rect x="4" y="%d" width="124" height="%d" rx="14" fill="#1f1f1f" stroke="%s"/>' % (top, 210 - top, LINE)
    y = top + (22 if title else 12)
    if title: out += _t(66, top + 15, title, 10.5, '#bdbdbd', 500, 'middle')
    for i, o in enumerate(options):
        size = _fit(o, 104)
        if i == hl:
            out += '<rect x="10" y="%d" width="112" height="24" rx="8" fill="%s"/>' % (y, Y) + _t(66, y + 16, o, size, INK, 800, 'middle')
        elif o:
            out += '<rect x="10" y="%d" width="112" height="24" rx="8" fill="#2a2a2a"/>' % y + _t(66, y + 16, o, size, '#ccc', 500, 'middle')
        else:
            out += '<rect x="10" y="%d" width="112" height="24" rx="8" fill="#2a2a2a"/><rect x="40" y="%d" width="52" height="6" rx="3" fill="#444"/>' % (y, y + 9)
        y += 30
    return _phone(out)


def ill_share(label, also=''):
    """공유 창: 앱 줄 아래 목록에서 label을 누름. also가 있으면 앱 줄 첫 칸도 표시(공유 목록의 이방뭐야)"""
    out = _bubbles(.2) + '<rect x="4" y="72" width="124" height="138" rx="14" fill="#1f1f1f" stroke="%s"/>' % LINE
    for i in range(4):
        x = 24 + i * 28
        out += '<rect x="%d" y="86" width="20" height="20" rx="6" fill="%s"/>' % (x - 10, '#004BFA' if (also and i == 0) else '#3a3a3a')
    if also:
        out += _ring(24, 96, 15) + _t(12, 123, also, 10.5, Y, 800)
    y = 132
    for i, o in enumerate((label, '', '')):
        if o:
            out += '<rect x="10" y="%d" width="112" height="22" rx="8" fill="%s"/>' % (y, Y) + _t(18, y + 15.5, o, _fit(o, 98), INK, 800)
        else:
            out += '<rect x="10" y="%d" width="112" height="22" rx="8" fill="#2a2a2a"/><rect x="18" y="%d" width="%d" height="6" rx="3" fill="#444"/>' % (y, y + 8, 60 - i * 12)
        y += 26
    return _phone(out)


def ill_files(title, name='대화 파일.txt', tabs=False):
    """파일 고르는 창: 최근 목록 맨 위 파일. tabs=True면 아이폰 파일 창 아래의 '최근 항목 · 둘러보기' 탭에서 최근 항목을 누름"""
    out = _hdr(title)
    out += '<rect x="8" y="58" width="116" height="34" rx="9" fill="%s"/>' % Y
    out += '<path d="M16 64h10l5 5v17H16z" fill="%s"/><path d="M26 64v5h5" fill="none" stroke="%s"/>' % (INK, Y) + _t(37, 79.5, name, _fit(name, 82, 11.5), INK, 800)
    for i in range(3):
        y = 100 + i * 34
        if tabs and i == 2: break
        out += '<path d="M16 %dh10l5 5v17H16z" fill="#333"/><rect x="37" y="%d" width="%d" height="7" rx="3.5" fill="#333"/><rect x="37" y="%d" width="34" height="5" rx="2.5" fill="#262626"/>' % (y + 4, y + 8, (70, 52, 62)[i], y + 20)
    if tabs:
        out += '<path d="M9 172h114" stroke="%s"/><rect x="10" y="178" width="60" height="26" rx="9" fill="%s"/>' % (LINE, Y) + _t(40, 195.5, '최근 항목', 11, INK, 800, 'middle') + _t(97, 195.5, '둘러보기', 10.5, '#9a9a9a', 500, 'middle')
    return _phone(out)


def ill_wait(label='준비 중'):
    """기다림: 시계와 묶음 파일"""
    out = ('<circle cx="66" cy="92" r="30" fill="#1b1b1b" stroke="#5c5c5c" stroke-width="2"/><path d="M66 74v19l12 8" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' % Y
           + _t(66, 146, label, 11, '#fff', 800, 'middle') + '<rect x="34" y="160" width="64" height="8" rx="4" fill="#262626"/><rect x="34" y="160" width="26" height="8" rx="4" fill="%s"/>' % Y)
    return _phone(out)


def ill_check(title, items, on=0):
    """체크 목록: items 중 on번째만 체크"""
    out = _hdr(title)
    for i, it in enumerate(items):
        y = 62 + i * 30
        if i == on:
            out += '<rect x="8" y="%d" width="116" height="24" rx="7" fill="%s"/>' % (y - 3, Y) + '<rect x="14" y="%d" width="14" height="14" rx="4" fill="%s"/><path d="M17 %dl3 3 6-7" fill="none" stroke="%s" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' % (y + 2, INK, y + 9, Y) + _t(34, y + 13.5, it, _fit(it, 84), INK, 800)
        else:
            out += '<rect x="14" y="%d" width="14" height="14" rx="4" fill="none" stroke="#555" stroke-width="1.6"/>' % (y + 2) + (_t(34, y + 13, it, 10, '#9a9a9a', 500) if it else '<rect x="34" y="%d" width="%d" height="7" rx="3.5" fill="#333"/>' % (y + 6, 44 + (i * 17) % 30))
    return _phone(out)


def ill_pc_menu(items, hl):
    """PC 대화창: 오른쪽 위 메뉴에서 hl번째 항목"""
    out = '<rect x="3" y="3" width="206" height="130" rx="9" fill="#0d0d0d" stroke="#5c5c5c" stroke-width="2"/><path d="M3 24h206" stroke="%s"/>' % LINE
    out += _t(14, 18, '채팅방', 10) + '<path d="M186 10h12M186 14h12M186 18h12" stroke="#ddd" stroke-width="2" stroke-linecap="round"/>' + _ring(192, 14, 11)
    out += '<rect x="14" y="36" width="70" height="14" rx="7" fill="#2c2c2c"/><rect x="14" y="56" width="52" height="14" rx="7" fill="#2c2c2c"/><rect x="14" y="98" width="64" height="14" rx="7" fill="#2c2c2c"/>'
    y = 30; hgt = len(items) * 22 + 8
    out += '<rect x="104" y="%d" width="98" height="%d" rx="8" fill="#1f1f1f" stroke="%s"/>' % (y, hgt, LINE)
    for i, it in enumerate(items):
        yy = y + 5 + i * 22
        if i == hl: out += '<rect x="108" y="%d" width="90" height="19" rx="6" fill="%s"/>' % (yy, Y) + _t(114, yy + 13.5, it, 9.5, INK, 800)
        else: out += _t(114, yy + 13.5, it, 9.5, '#bbb', 500)
    return _svg(out, 212, 136)


def ill_pc_drop():
    """PC: 저장한 파일을 브라우저 창으로 끌어다 놓기"""
    out = '<rect x="64" y="3" width="145" height="130" rx="9" fill="#0d0d0d" stroke="#5c5c5c" stroke-width="2"/><path d="M64 22h145" stroke="%s"/>' % LINE
    out += '<circle cx="76" cy="12.5" r="3" fill="#444"/><circle cx="86" cy="12.5" r="3" fill="#444"/>' + _t(136, 40, '이방뭐야', 10, '#ddd', 800, 'middle')
    out += '<rect x="80" y="50" width="113" height="68" rx="10" fill="%s" fill-opacity=".1" stroke="%s" stroke-width="2" stroke-dasharray="5 4"/>' % (Y, Y) + _t(136, 88, '여기에 놓기', 10, Y, 800, 'middle')
    out += '<path d="M10 60h24l10 10v34H10z" fill="#e9e9e9"/><path d="M34 60v10h10" fill="none" stroke="#999"/>' + _t(27, 96, '.txt', 9, INK, 800, 'middle')
    out += '<path d="M48 84h26" stroke="%s" stroke-width="3" stroke-linecap="round"/><path d="M68 77l8 7-8 7" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' % (Y, Y)
    return _svg(out, 212, 136)


def steps(items):
    """[(그림, 제목, 설명)] → 번호 붙은 단계 목록"""
    return '<ol class="g-steps">' + ''.join(
        '<li class="g-step%s"><div class="g-pic">%s</div><div class="g-txt"><b>%s</b><p>%s</p></div></li>' % (' g-wide' if 'viewBox="0 0 212' in pic else '', pic, title, text)
        for pic, title, text in items) + '</ol>'


def facts(rows):
    return '<dl class="g-facts">' + ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % r for r in rows) + '</dl>'


TABS = '<nav class="g-tabs" aria-label="기기"><a href="#ios">아이폰</a><a href="#android">안드로이드</a><a href="#pc">PC</a></nav>'
CTA = '<p class="g-go"><a href="../index.html#upload">대화 파일 올리기 →</a></p>'
INAPP = ('<div class="g-inapp" id="gInapp" role="note" hidden><b></b><p>브라우저로 옮겨 두면, 대화를 내보낸 뒤 돌아와서 바로 파일을 올릴 수 있어요.</p>'
         '<button type="button" hidden>브라우저에서 열기</button><small></small></div>')
# 지금 기기 탭 열기(주소의 #ios · #android · #pc 또는 기기 종류) + 인앱 브라우저 안내. 스크립트가 없으면 세 기기가 모두 보임
SCRIPT = '''<script src="../assets/js/core/inapp.js?v=0"></script>
<script>(function(){var ua=navigator.userAgent,os=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(ua)?'android':'pc';
var secs=[].slice.call(document.querySelectorAll('.g-dev')),tabs=[].slice.call(document.querySelectorAll('.g-tabs a'));
function show(k){if(!document.getElementById(k)||!secs.length)return;document.body.classList.add('g-tabbed');secs.forEach(function(s){s.hidden=s.id!==k;});tabs.forEach(function(a){if(a.getAttribute('href')==='#'+k)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});}
var h=location.hash.slice(1);show(/^(ios|android|pc)$/.test(h)?h:os);
tabs.forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();var k=a.getAttribute('href').slice(1);show(k);try{history.replaceState(history.state,'','#'+k);}catch(x){}});});
var n=document.getElementById('gInapp');if(n&&window.IB&&IB.inApp){var here=location.pathname,can=IB.canOpenOutside(here),b=n.querySelector('button');
n.querySelector('b').textContent=IB.inAppName+' 안에서 보고 있어요';b.hidden=!can;b.onclick=function(){IB.openOutside(here);};
n.querySelector('small').textContent=(can?'안 열리면 ':'')+(os==='ios'?'화면 아래나 위의 공유 · 더보기(⋯) 버튼 → ‘Safari로 열기’ 또는 ‘외부 브라우저에서 열기’':'화면 오른쪽 위 더보기(⋮) → ‘다른 브라우저로 열기’')+(can?'':'를 눌러 주세요.');n.hidden=false;}
})();</script>'''


def dev(key, name, body):
    return '<section class="g-dev" id="%s"><h2>%s</h2>%s</section>' % (key, name, body)


UP_IOS = (ill_files('최근 항목', tabs=True), '파일 창 아래의 <b>최근 항목</b>을 누릅니다', '이방뭐야로 돌아와 <b>대화 파일 올리기</b>를 누르고 파일 칸을 누릅니다. 파일 창은 다운로드 같은 다른 폴더에서 열리는 일이 많습니다. 창 아래쪽의 <b>최근 항목</b>을 누르면 방금 저장한 파일이 맨 위에 있습니다.')
UP_AND = (ill_files('최근'), '이방뭐야에서 파일을 고릅니다', '이방뭐야로 돌아와 <b>대화 파일 올리기</b>를 누르고 파일 칸을 누릅니다. 파일 고르는 창의 <b>최근</b> 목록 맨 위에 방금 저장한 파일이 있습니다.')
UP_PC = (ill_pc_drop(), '이방뭐야에 끌어다 놓습니다', '이방뭐야의 <b>대화 파일 올리기</b> 창을 열고, 저장한 파일을 파일 칸에 끌어다 놓습니다. 눌러서 고르기로 열어도 됩니다.')

KAKAO = (
    '<p>카카오톡은 대화방 하나를 통째로 글자 파일(.txt)로 내보내는 기능을 기본으로 제공합니다. 이방뭐야는 이 파일을 읽어서 방 이름, 칭호, 시상식, 통계를 만듭니다. 내보낸 파일은 휴대폰이나 컴퓨터에만 저장되고, 이방뭐야에 올려도 분석은 내 기기 안에서 끝납니다.</p>'
    + facts([('걸리는 시간', '1분쯤'), ('필요한 것', '카카오톡 앱(휴대폰 또는 PC)'), ('나오는 파일', '아이폰은 .zip 묶음, 안드로이드 · PC는 .txt 글자 파일')])
    + INAPP + TABS
    + dev('ios', '아이폰', steps([
        (ill_room('menu'), '채팅방에서 오른쪽 위 메뉴(≡)를 누릅니다', '내보낼 채팅방을 먼저 엽니다. 1:1 대화도 단체방도 같은 방법입니다.'),
        (ill_drawer(), '아래쪽 톱니바퀴(설정)를 누릅니다', '옆에서 나온 판의 맨 아래 오른쪽에 있습니다. 채팅방 설정 화면이 열립니다.'),
        (ill_rows('채팅방 설정', '대화 내용 내보내기', 3), '<b>대화 내용 내보내기</b>를 고릅니다', '목록을 아래로 내리면 보입니다. 카카오톡을 영어로 쓰고 있다면 Export Messages입니다.'),
        (ill_sheet(['', '도큐멘트로 저장하기'], 1), '<b>모든 메시지 도큐멘트로 저장하기</b>를 고릅니다', '영어로는 Save as Documents입니다. 공유 창 없이 <b>나의 iPhone › 카카오톡</b> 폴더에 .zip 묶음으로 바로 저장됩니다. 사진 · 동영상도 함께 묶이므로 사진이 많은 방은 시간이 조금 걸립니다.'),
        (ill_files('최근 항목', '대화 묶음.zip', tabs=True), '파일 창 아래의 <b>최근 항목</b>을 누릅니다', '이방뭐야로 돌아와 <b>대화 파일 올리기</b>를 누르고 파일 칸을 누릅니다. 파일 창은 다운로드 폴더에서 열리는 일이 많습니다. 창 아래쪽의 <b>최근 항목</b>을 누르면 방금 저장한 .zip이 맨 위에 있습니다. 안 보이면 <b>둘러보기 → 나의 iPhone → 카카오톡</b> 폴더를 엽니다. .zip을 그대로 고르면 되고, 압축을 풀 필요 없습니다.')])
        + '<p class="g-tip">같은 화면의 <b>텍스트 메시지만 보내기</b>를 고르면 글자 파일만 나와서 훨씬 작고 빠릅니다. 이때는 공유 창이 뜨고, 거기서 <b>파일에 저장</b>을 고르면 됩니다.</p>' + CTA)
    + dev('android', '안드로이드', steps([
        (ill_room('menu'), '채팅방에서 오른쪽 위 메뉴(≡)를 누릅니다', '내보낼 채팅방을 먼저 엽니다. 1:1 대화도 단체방도 같은 방법입니다.'),
        (ill_drawer(), '아래쪽 톱니바퀴(설정)를 누릅니다', '옆에서 나온 판의 맨 아래 오른쪽에 있습니다. 채팅방 설정 화면이 열립니다.'),
        (ill_rows('채팅방 설정', '대화 내용 내보내기', 3), '<b>대화 내용 내보내기</b>를 고릅니다', '목록을 아래로 내리면 보입니다. 카카오톡 버전에 따라 이름이나 자리가 조금 다를 수 있습니다.'),
        (ill_sheet(['', '내부저장소에 저장'], 1), '<b>모든 메시지 내부저장소에 저장</b>을 고릅니다', '공유 창 없이 휴대폰에 바로 저장됩니다. 저장되는 곳은 <b>내 파일 › KakaoTalk › Chats</b> 안의, 저장한 날짜가 붙은 폴더입니다. 그 안에 대화 글자 파일(.txt)이 있습니다.'),
        (ill_files('최근', '대화 파일.txt'), '이방뭐야에서 파일을 고릅니다', '이방뭐야로 돌아와 <b>대화 파일 올리기</b>를 누르고 파일 칸을 누릅니다. <b>최근</b> 목록 맨 위에 있고, 안 보이면 내 파일 › KakaoTalk › Chats 폴더에서 .txt 파일을 고릅니다.')])
        + '<p class="g-tip">같은 화면의 <b>텍스트만 보내기</b>를 고르면 공유 목록이 뜹니다. 이방뭐야를 홈 화면에 추가(앱 설치)해 두었다면 거기서 <b>이방뭐야</b>를 바로 고를 수 있어서, 파일을 찾는 단계가 없어집니다.</p>' + CTA)
    + dev('pc', 'PC (윈도우 · 맥)', steps([
        (ill_pc_menu(['대화 내용', '저장'], 1), '채팅방 오른쪽 위 메뉴(≡) → <b>대화 내용 → 저장</b>', 'PC 카카오톡에서 채팅방을 열고 메뉴를 누릅니다. 버전에 따라 ‘대화 내보내기’로 적혀 있기도 합니다. 저장 위치는 <b>바탕화면</b>처럼 찾기 쉬운 곳으로 고릅니다. 파일 이름은 보통 ‘KakaoTalk_’로 시작하고 .txt로 끝납니다.'),
        UP_PC]) + CTA)
    + '''
<h2>내보낸 파일 알아보기</h2>
<ul>
<li>휴대폰에서 내보낸 긴 대화는 <b>여러 파일로 나뉘어</b> 저장됩니다. 이름 끝에 -1, -2처럼 번호가 붙습니다. 같은 방의 조각을 한꺼번에 고르면 이방뭐야가 순서대로 이어서 읽습니다.</li>
<li>아이폰의 도큐멘트로 저장하기처럼 사진까지 같이 내보내면 <b>.zip이나 폴더</b>로 나옵니다. 그대로 올리면 됩니다. 이방뭐야는 그 안의 대화 파일만 골라 읽고 사진은 건너뜁니다. 사진은 기기 밖으로 나가지 않습니다.</li>
<li>어떤 앱의 파일인지는 고르지 않아도 됩니다. 이방뭐야가 파일 내용을 보고 알아봅니다.</li>
</ul>
<h2>자주 생기는 문제</h2>
<h3>파일을 못 찾겠어요</h3>
<p>아이폰의 파일 창은 다운로드 폴더에서 열리는 일이 많아서, 그대로는 방금 저장한 파일이 보이지 않습니다. 창 아래쪽의 <b>최근 항목</b>을 누르면 방금 저장한 파일이 맨 위에 있습니다. 그래도 없으면 둘러보기 → 나의 iPhone → 카카오톡 폴더를 엽니다. 이방뭐야의 파일 고르기 창은 대화 파일(.txt · .csv · .json · .html · .zip)만 보이도록 걸러 둡니다.</p>
<h3>메뉴 이름이 여기와 달라요</h3>
<p>카카오톡 버전에 따라 메뉴 이름과 자리가 조금씩 다릅니다. 아래 이름과 똑같지 않더라도 채팅방 설정 안에서 ‘내보내기’가 들어간 메뉴를 찾으면 됩니다.</p>
<h3>카카오톡 안에서 이 사이트를 열었어요</h3>
<p>카카오톡에서 링크를 누르면 카카오톡 안의 화면으로 열립니다. 이 상태로 채팅방에 가서 내보내기를 하면 이 화면이 닫힙니다. 먼저 <b>브라우저에서 열기</b>로 옮겨 두면, 내보낸 뒤 브라우저로 돌아와 바로 파일을 올릴 수 있습니다.</p>
<h3>“올해 대화가 없어요”라고 나와요</h3>
<p>내보낸 파일에 올해 날짜가 거의 없을 때 나옵니다. 휴대폰을 바꾼 뒤 예전 대화가 지워졌거나, 대화방에 들어온 지 얼마 안 된 경우일 수 있습니다. 날짜 표시 방식이 달라 읽지 못하는 경우도 있어서, 영어 설정이나 다른 날짜 형식의 파일도 읽을 수 있도록 계속 고치고 있습니다.</p>
<h3>여러 대화방 파일을 한 번에 올려도 되나요?</h3>
<p>됩니다. 여러 방의 파일을 한꺼번에 고르면 어느 대화방을 볼지 고르는 목록이 나옵니다. 결과는 고른 방 하나에 대해 만들어집니다.</p>
''' + SCRIPT)

IG_LINK = 'https://accountscenter.instagram.com/info_and_permissions/dyi/'
INSTAGRAM = (
    '<p>인스타그램은 카카오톡처럼 대화방 하나를 바로 내보내는 버튼이 없습니다. 대신 계정의 기록을 한꺼번에 받는 <b>내 정보 다운로드</b> 기능이 있고, 그 안에 DM이 들어 있습니다. 요청한 뒤 파일이 준비될 때까지 기다려야 해서, 다른 앱보다 시간이 걸립니다.</p>'
    + facts([('걸리는 시간', '요청 2분 + 준비될 때까지 몇 분에서 몇 시간'), ('필요한 것', '인스타그램 앱 또는 웹'), ('나오는 파일', '.zip 묶음 하나. 그 안에 대화방마다 message_1.json')])
    + INAPP
    + '<h2>요청하고 받기</h2><p class="g-go g-go-ig"><a href="%s" target="_blank" rel="noopener">인스타그램 다운로드 페이지 열기 ↗</a></p>' % IG_LINK
    + steps([
        (ill_rows('계정 센터', '내 정보 다운로드', 2), '<b>계정 센터 → 내 정보 및 권한 → 내 정보 다운로드</b>', '앱에서는 프로필 → 오른쪽 위 메뉴 → 계정 센터로 갑니다. 위의 버튼을 누르면 이 화면이 바로 열립니다.'),
        (ill_check('정보 일부 다운로드', ['', '메시지', '', ''], 1), '<b>정보 일부 다운로드</b>에서 <b>메시지</b>만 고릅니다', '전체를 받으면 파일이 훨씬 크고 준비도 오래 걸립니다. 메시지만 체크하면 됩니다.'),
        (ill_sheet(['JSON', 'HTML'], 0, '형식'), '형식은 <b>JSON</b>, 기간은 <b>전체</b>로 요청합니다', '기간은 올해가 들어 있으면 됩니다. HTML로 받아도 읽을 수 있지만 JSON이 더 정확합니다.'),
        (ill_wait('파일 준비 중'), '준비가 끝날 때까지 기다립니다', '준비가 끝나면 알림이나 메일이 옵니다. 같은 화면에서 요청 상태를 볼 수 있습니다. 그동안 이 페이지는 닫아도 됩니다.'),
        (ill_files('다운로드', '인스타그램.zip'), '.zip 파일을 내려받습니다', '준비된 파일은 며칠 안에 받아야 합니다. 받을 때 비밀번호를 다시 물을 수 있습니다.'),
        (ill_rows('어느 대화방이에요?', '대화방 고르기', 1, 4), '이방뭐야에 <b>.zip을 그대로</b> 올리고 방을 고릅니다', '압축을 풀 필요 없습니다. 올리면 그 안의 대화방 목록이 나오고, 볼 방 하나를 고르면 됩니다.')]) + CTA
    + '''
<h2>.zip을 열 수 없는 기기라면</h2>
<p>압축을 푼 뒤 <b>대화방 폴더 안의 message_1.json</b> 파일을 올립니다. 대화가 길면 message_2.json, message_3.json처럼 나뉘어 있으니 같은 폴더의 파일을 모두 함께 고르세요. 서로 다른 대화방의 파일을 섞으면 안 됩니다.</p>
<h2>알아 두면 좋은 점</h2>
<ul>
<li>인스타그램 파일은 한글과 이모지를 특이한 방식으로 저장합니다. 이방뭐야가 읽을 때 원래 글자로 되돌립니다.</li>
<li>내보내기 전에 지운 메시지는 파일에 없습니다.</li>
<li>받은 파일에는 DM 말고도 계정 기록이 들어 있을 수 있습니다. 이방뭐야는 메시지 파일만 읽고 나머지는 건너뜁니다. 분석은 기기 안에서만 이뤄집니다.</li>
</ul>
<h2>파일이 오래 안 와요</h2>
<p>계정 기록이 많을수록 준비가 오래 걸립니다. 메시지만 골라 요청하면 대부분 훨씬 빨리 끝납니다. 요청 상태는 같은 ‘내 정보 다운로드’ 화면에서 확인할 수 있습니다. 준비된 파일은 며칠 안에 받아야 하고, 기간이 지나면 다시 요청해야 합니다.</p>
''' + SCRIPT)

WHATSAPP = (
    '<p>왓츠앱은 대화방마다 <b>채팅 내보내기</b> 기능이 있습니다. 결과는 .txt 파일이나 그것을 담은 .zip으로 나옵니다. 컴퓨터용 왓츠앱과 왓츠앱 웹에는 이 기능이 없어서 휴대폰에서 내보내야 합니다.</p>'
    + facts([('걸리는 시간', '1분쯤'), ('필요한 것', '휴대폰의 왓츠앱'), ('나오는 파일', '.zip 또는 .txt 하나')])
    + INAPP + TABS
    + dev('ios', '아이폰', steps([
        (ill_room('title'), '대화방 맨 위의 <b>대화방 이름</b>을 누릅니다', '내보낼 대화방을 열고 위쪽의 이름 부분을 누르면 대화방 정보가 열립니다.'),
        (ill_rows('대화방 정보', '채팅 내보내기', 3), '아래로 내려 <b>채팅 내보내기</b>를 누릅니다', '목록의 아래쪽에 있습니다.'),
        (ill_sheet(['미디어 없이', '미디어 포함'], 0), '<b>미디어 없이</b>를 고릅니다', '통계에는 글자만 필요합니다. 미디어를 넣으면 파일이 아주 커집니다.'),
        (ill_share('파일에 저장'), '공유 창에서 <b>파일에 저장</b>을 고릅니다', '보이지 않으면 공유 창 아래쪽의 ‘작업 편집’이나 ‘더보기’ 안에 있습니다.'),
        UP_IOS]) + CTA)
    + dev('android', '안드로이드', steps([
        (ill_room('dots'), '대화방 오른쪽 위 <b>점 세 개(⋮) → 더보기</b>', '내보낼 대화방을 열고 오른쪽 위 메뉴를 누른 뒤 더보기를 고릅니다.'),
        (ill_sheet(['', '채팅 내보내기', ''], 1), '<b>채팅 내보내기</b>를 누릅니다', '이어서 <b>미디어 없이</b>를 고릅니다. 통계에는 글자만 필요합니다.'),
        (ill_share('내 파일에 저장', '이방뭐야'), '공유 목록에서 <b>내 파일에 저장</b>을 고릅니다', '이방뭐야를 홈 화면에 추가(앱 설치)해 두었다면 공유 목록에서 <b>이방뭐야</b>를 바로 고를 수 있습니다. 그러면 다음 단계는 필요 없습니다.'),
        UP_AND]) + CTA)
    + dev('pc', 'PC', '<p>컴퓨터용 왓츠앱과 왓츠앱 웹에는 내보내기 기능이 없습니다. 휴대폰에서 위 방법으로 내보낸 뒤, 그 파일을 컴퓨터로 옮겨서(메일 · 클라우드 · 케이블) 올리면 됩니다.</p>'
          + steps([UP_PC]) + CTA)
    + '''
<h2>알아 두면 좋은 점</h2>
<ul>
<li>아주 긴 대화는 왓츠앱이 가장 오래된 메시지 일부를 빼고 내보낼 수 있습니다. 올해 대화는 보통 다 들어갑니다.</li>
<li>휴대폰 언어 설정에 따라 날짜 순서가 다릅니다(일/월/년, 월/일/년). 고를 필요 없이 이방뭐야가 파일에서 알아냅니다. 날이 바뀔 때마다 바뀌는 숫자가 ‘일’이기 때문입니다.</li>
<li>내보낸 파일에는 누가 내보냈는지 적혀 있지 않습니다. 결과에서 내 이름을 찾아 보면 됩니다.</li>
</ul>
<h2>자주 생기는 문제</h2>
<h3>공유 창에 ‘파일에 저장’이 안 보여요</h3>
<p>공유 창 아래쪽의 ‘작업 편집’이나 ‘더보기’에 숨어 있을 수 있습니다. 메일이나 메신저로 나에게 보낸 뒤 그 파일을 저장해도 됩니다. 다만 이 방법은 단계가 많아서 ‘파일에 저장’이 가장 빠릅니다.</p>
<h3>.zip을 열어야 하나요?</h3>
<p>열 필요 없습니다. 왓츠앱이 만든 .zip을 그대로 올리면 이방뭐야가 안에 든 대화 파일을 찾아 읽습니다. 압축을 이미 풀었다면 안의 .txt 파일만 올려도 됩니다.</p>
''' + SCRIPT)

LINE_ = (
    '<p>라인은 대화방 설정에서 대화 내용을 글자 파일(.txt)로 저장할 수 있습니다. 이 파일을 올리면 카카오톡과 같은 방식으로 방 이름, 칭호, 시상식, 통계를 만듭니다.</p>'
    + facts([('걸리는 시간', '1분쯤'), ('필요한 것', '라인 앱(휴대폰 또는 PC)'), ('나오는 파일', '.txt 글자 파일 하나')])
    + INAPP + TABS
    + dev('ios', '아이폰', steps([
        (ill_room('menu'), '대화방에서 오른쪽 위 메뉴(≡)를 누릅니다', '내보낼 대화방을 먼저 엽니다.'),
        (ill_rows('설정', '대화 내용 내보내기', 3), '설정 → <b>대화 내용 내보내기</b>를 고릅니다', '버전에 따라 ‘대화 내용 백업하기’ 안의 텍스트로 저장으로 적혀 있기도 합니다.'),
        (ill_share('파일에 저장'), '공유 창에서 <b>파일에 저장</b>을 고릅니다', '저장할 폴더는 어디든 됩니다. 다음 단계에서 최근 항목으로 찾습니다.'),
        UP_IOS]) + CTA)
    + dev('android', '안드로이드', steps([
        (ill_room('menu'), '대화방에서 오른쪽 위 메뉴(≡)를 누릅니다', '내보낼 대화방을 먼저 엽니다.'),
        (ill_rows('설정', '대화 내용 내보내기', 3), '설정 → <b>대화 내용 내보내기</b>를 고릅니다', '버전에 따라 ‘대화 내용 백업하기’ 안의 텍스트로 저장으로 적혀 있기도 합니다.'),
        (ill_share('내 파일에 저장', '이방뭐야'), '공유 목록에서 <b>내 파일에 저장</b>을 고릅니다', '이방뭐야를 홈 화면에 추가(앱 설치)해 두었다면 공유 목록에서 <b>이방뭐야</b>를 바로 고를 수 있습니다. 그러면 다음 단계는 필요 없습니다.'),
        UP_AND]) + CTA)
    + dev('pc', 'PC', steps([
        (ill_pc_menu(['대화 내용 저장'], 0), '대화방 메뉴 → <b>대화 내용 저장</b>', 'PC 라인에서 대화방을 열고 메뉴를 누릅니다. 바탕화면처럼 찾기 쉬운 곳에 저장합니다.'),
        UP_PC]) + CTA)
    + '''
<h2>잘 안 될 때</h2>
<p>라인의 ‘백업’ 기능 중에는 라인 안에서만 복원할 수 있는 형식도 있습니다. 이 파일은 사람이 읽을 수 있는 글자가 아니어서 이방뭐야도 읽을 수 없습니다. 꼭 <b>텍스트(.txt)</b>로 저장하는 메뉴를 고르세요.</p>
<h2>단체방과 1:1 대화</h2>
<p>단체방이든 1:1 대화든 같은 방법으로 내보냅니다. 단체방이든 1:1 대화든 사람마다 칭호가 나오고, 통계에서 서로를 비교해 볼 수 있습니다. 대화방 이름이나 상대 이름을 라인에서 바꿨다면, 파일에는 내보낸 시점의 이름으로 적힙니다. 같은 사람이 중간에 이름을 바꾼 경우에는 두 사람으로 셀 수 있으니 결과를 볼 때 참고하세요.</p>
<h2>날짜가 이상하게 나올 때</h2>
<p>휴대폰의 언어와 지역 설정에 따라 파일 속 날짜 모양이 달라집니다. 이방뭐야는 여러 모양을 자동으로 알아봅니다. 그래도 날짜가 이상하게 나오면 휴대폰 언어를 한국어로 둔 채 다시 내보내 보세요.</p>
''' + SCRIPT)

BODIES = {'kakaotalk.html': KAKAO, 'instagram.html': INSTAGRAM, 'whatsapp.html': WHATSAPP, 'line.html': LINE_}

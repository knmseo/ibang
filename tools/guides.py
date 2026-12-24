#!/usr/bin/env python3
"""guide/*.html 만들기 · sitemap.xml 다시 쓰기.

사이트가 자주 바뀌므로 안내 페이지의 머리(head) · 머리글 · 바닥글은 여기 한 곳에서만 정함.
- 글을 고치거나 페이지를 더할 때: 아래 PAGES를 고치고 `python3 tools/guides.py` 실행
- 새 공개 페이지(루트 .html)를 만들면 PUBLIC에 넣음 → sitemap에 들어감
- site-pages.test.js가 빠진 태그 · sitemap 누락 · 짧은 안내 글을 막음
예시는 모두 지어낸 것. 실제 대화 줄은 절대 넣지 않음.
"""
import os, html, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://thisbang.com'
CLIENT = 'ca-pub-4991202420947732'
# 검색에 내보낼 루트 페이지 (앱 화면 stats · certs · certificate는 대화가 있어야 보이므로 뺌)
PUBLIC = ['index.html', 'couple.html', 'how.html', 'inside.html', 'devs.html', 'privacy.html', 'terms.html']

HEAD = '''<!DOCTYPE html>
<html lang="ko">
<head>
<script src="../assets/js/core/analytics.js?v=2"></script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · 이방뭐야</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{site}/guide/{slug}">
<meta name="google-adsense-account" content="{client}">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={client}" crossorigin="anonymous"></script>
<link rel="stylesheet" href="guide.css?v=2">
</head>
<body>
<header class="g-hd"><a class="g-brand" href="../index.html">이방뭐야</a><nav><a href="index.html">가이드</a><a href="../index.html">내 대화 분석하기</a></nav></header>
<main class="g-main">
<p class="g-crumb"><a href="index.html">가이드</a> › {title}</p>
<h1>{title}</h1>
'''
FOOT = '''
<aside class="g-more"><h2>다른 가이드</h2><ul>{more}</ul></aside>
</main>
<footer class="g-ft"><a href="../index.html">이방뭐야 홈</a><a href="../terms.html">이용약관</a><a href="../privacy.html">개인정보처리방침</a><a href="../privacy.html#cookies">쿠키</a><a href="../devs.html">개발진</a><small>© 2026 악마컴퍼니<span class="ft-ver" data-site-ver></span></small></footer>
<script src="../assets/js/core/back.js?v=1"></script>
<script>fetch('../version.json',{{cache:'no-cache'}}).then(r=>r.ok?r.json():null).then(j=>{{if(j&&j.version)document.querySelectorAll('[data-site-ver]').forEach(e=>e.textContent=' v'+j.version)}}).catch(()=>{{}});</script>
</body>
</html>
'''

PAGES = [
 ('kakaotalk.html', '카카오톡 대화 내보내기 방법 (아이폰 · 안드로이드 · PC)', '카카오톡 대화방을 .txt 파일로 내보내는 방법을 아이폰, 안드로이드, PC별로 정리했습니다. 파일을 못 찾을 때와 자주 생기는 문제도 함께 담았습니다.', ''),  # 본문은 guide_export.py
 ('instagram.html', '인스타그램 DM 내보내기 방법', '인스타그램 DM 대화를 공식 ‘내 정보 다운로드’ 기능으로 받는 방법과, 받은 파일을 이방뭐야에 올리는 방법입니다.', ''),  # 본문은 guide_export.py
 ('whatsapp.html', '왓츠앱 채팅 내보내기 방법', '왓츠앱 대화를 아이폰과 안드로이드에서 내보내는 방법입니다. 컴퓨터용 왓츠앱에는 내보내기 기능이 없어 휴대폰에서 해야 합니다.', ''),  # 본문은 guide_export.py
 ('line.html', '라인(LINE) 대화 내보내기 방법', '라인 대화방을 글자 파일로 저장하는 방법과 이방뭐야에 올리는 방법입니다.', ''),  # 본문은 guide_export.py
 ('stats.html', '통계 항목은 어떻게 계산하나요', '이방뭐야 통계 페이지에 나오는 항목(대화량, 웃음, 사진, 답장 속도, 시간대, 잠수 등)이 무엇을 세는지 설명합니다.', '''
<p>통계 페이지의 숫자는 모두 올린 대화 파일에서 직접 셉니다. 추측하거나 다른 사람 대화와 섞지 않습니다. 아래는 각 항목이 무엇을 세는지에 대한 설명입니다. 항목은 대화에 따라 보이거나 보이지 않을 수 있고, 순서와 모양은 계속 다듬고 있습니다.</p>
<h2>얼마나, 누가</h2>
<ul>
<li><b>대화량과 글자 수</b> — 올해 보낸 메시지 수와 띄어쓰기를 뺀 글자 수입니다. 글자 수를 책 쪽수 같은 익숙한 단위로 바꿔 보여 주기도 합니다.</li>
<li><b>가장 말이 많은 사람</b> — 메시지 수 기준 순위입니다. 한 줄씩 끊어 보내는 사람과 길게 쓰는 사람의 차이도 따로 봅니다.</li>
<li><b>방 순위</b> — 하루 평균 메시지 수를 여러 대화방의 일반적인 분포와 비교해 ‘상위 몇 %’로 나타냅니다.</li>
</ul>
<h2>언제</h2>
<ul>
<li><b>시간대</b> — 메시지를 시간대별로 모아 이 방이 가장 시끄러운 시간을 찾습니다.</li>
<li><b>가장 바빴던 날</b> — 메시지가 가장 많았던 날과 그날 무슨 일이 있었는지 짐작할 수 있는 대화 흐름입니다.</li>
<li><b>가장 긴 연속 대화</b> — 메시지가 끊기지 않고 이어진 가장 긴 구간입니다.</li>
<li><b>잠수</b> — 한 사람이 가장 오래 말이 없었던 기간입니다.</li>
</ul>
<h2>어떻게</h2>
<ul>
<li><b>웃음</b> — ㅋ, ㅎ 같은 웃음 표현이 들어간 메시지를 셉니다.</li>
<li><b>사진 · 영상</b> — 파일에 ‘사진’ ‘동영상’으로 적힌 줄을 셉니다. 실제 사진은 내보낸 파일에 없으므로 열어 보지 않습니다.</li>
<li><b>답장 속도</b> — 다른 사람 메시지 뒤에 처음 답하기까지 걸린 시간을 사람마다 비교합니다.</li>
<li><b>자주 쓰는 말</b> — 사람마다, 방 전체에서 많이 쓴 낱말입니다.</li>
<li><b>정산</b> — ‘보내드렸습니다’, 금액, 계좌 같은 표현으로 정산 요청을 셉니다. 계좌번호 같은 숫자는 화면에 그대로 보여 주지 않습니다.</li>
</ul>
<h2>숫자가 이상해 보일 때</h2>
<p>대화 파일이 올해 중간부터 시작하면(휴대폰을 바꿨거나 방에 늦게 들어온 경우) 숫자가 실제보다 작게 나옵니다. 여러 사람이 각자 내보낸 파일은 기기마다 남은 기록이 달라 결과가 조금 다를 수 있습니다.</p>
'''),
 ('certificates.html', '칭호와 시상식은 어떻게 정해지나요', '이방뭐야의 사람별 칭호와 시상식이 대화의 어떤 장면과 숫자로 정해지는지, 같은 방을 다시 올리면 어떻게 되는지 설명합니다. 예시는 지어낸 것입니다.', '''
<p>대화 파일을 올리면 방 이름 → 칭호 → 시상식 → 통계 순서로 결과를 보여 줍니다. <b>칭호</b>는 사람마다 하나씩, 올해 그 사람에게 실제로 있었던 장면이나 말버릇을 골라 붙이는 별명 같은 이름입니다. <b>시상식</b>은 방 전체를 놓고 ‘올해의 듀오’ ‘이 방의 방장’처럼 숫자로 가장 두드러진 사람을 뽑습니다.</p>
<h2>칭호는 어떻게 지어지나요</h2>
<p>칭호는 그 사람의 올해 대화에서 세 가지를 찾아 조합합니다. 아래 예시는 모두 지어낸 것입니다.</p>
<ul>
<li><b>방에서 맡은 역할</b> — 말을 가장 많이 한 사람, 답장이 가장 빠른 사람, 사진을 가장 많이 올린 사람, 가끔 들러 읽기만 하는 사람처럼 숫자로 정합니다. 예: ‘리액션 담당’ ‘찍사’.</li>
<li><b>자주 한 이야기</b> — 그 사람이 유독 많이 꺼낸 주제입니다. 예: ‘연애에 진심인’ ‘시험 얘기엔 진지한’.</li>
<li><b>버릇</b> — 입에 붙은 말이나 새벽에만 나타나는 습관 같은 것입니다. 예: ‘ㅇㅋ’ 달고 사는, 새벽 2시에 깨어 있는.</li>
</ul>
<p>셋을 이어 ‘연애에 진심인 찍사 갤러리 관리자’ 같은 이름을 만들고, 너무 길거나 같은 말이 겹치는 이름은 뺍니다. 칭호마다 그 이름이 나온 근거 숫자와, 그 사람이 실제로 한 말 몇 줄이 함께 붙습니다. 이 판단은 모두 휴대폰 안에서 이뤄지며, 외부 AI 서비스에 대화를 보내지 않습니다.</p>
<h2>칭호를 누르면 무엇이 보이나요</h2>
<p>칭호를 누르면 카드 한 장이 크게 열립니다. 카드에는 이름, 한 줄 설명, 그 장면의 짧은 인용, 관련 숫자가 들어갑니다. 전화번호, 링크, 이메일, 긴 숫자는 가려서 보여 줍니다.</p>
<h2>시상식은 어떻게 뽑나요</h2>
<p>상은 세 가지입니다. <b>올해의 듀오</b>는 서로 가장 많이 주고받은 두 사람, <b>이 방의 방장</b>은 대화를 가장 많이 열고 이끈 사람, <b>생사확인 필요</b>는 지금 방에 있는 사람 가운데 가장 오래 조용했던 사람입니다. 올해의 듀오와 생사확인 필요는 세 명 이상인 방에서만 나옵니다. 상마다 그 사람에게 맞는 한 줄 평이 붙습니다.</p>
<h2>같은 방을 다시 올리면요?</h2>
<p>같은 기기에서 같은 대화를 다시 올리면 같은 칭호와 같은 카드 번호가 나옵니다. 다른 방에서는 같은 이름과 문구가 되도록 다시 나오지 않게 기억해 둡니다. 이 기록은 짧은 코드뿐이고 대화 내용은 들어 있지 않습니다.</p>
<h2>공유하면 무엇이 전달되나요</h2>
<p>칭호 카드 한 장을 사진으로 저장하거나 링크로 나누면 그 카드에 보이는 내용(이름, 칭호, 인용 한 줄, 숫자)이 담깁니다. 통계 화면의 ‘공유하기’ 링크에는 방 이름, 통계 숫자, 칭호와 시상식 내용이 담깁니다. 어느 쪽이든 대화 파일 전체나 메시지 목록은 담기지 않습니다. 카드에 보이는 인용이 걱정되면 공유하기 전에 확인하세요.</p>
'''),
 ('privacy-how.html', '대화가 폰 밖으로 나가지 않는 방식', '이방뭐야가 대화 파일을 서버로 보내지 않고 기기 안에서 분석하는 방식과, 밖으로 나가는 정보가 무엇인지 설명합니다.', '''
<p>대화는 아주 사적인 기록입니다. 그래서 이방뭐야는 처음부터 <b>대화 파일을 어떤 서버에도 올리지 않는 구조</b>로 만들었습니다. 이 페이지는 그 방식을 쉽게 풀어 쓴 설명이고, 법적인 내용은 <a href="../privacy.html">개인정보처리방침</a>이 기준입니다.</p>
<h2>파일을 고르면 일어나는 일</h2>
<ol>
<li>파일은 브라우저 안에서만 열립니다. 인터넷으로 전송되지 않습니다.</li>
<li>브라우저의 작업 공간(Web Worker)이 대화를 한 줄씩 읽어 날짜, 보낸 사람, 내용으로 나눕니다.</li>
<li>같은 작업 공간에서 통계를 세고, 칭호와 시상식에 쓸 장면을 찾아 점수를 매깁니다.</li>
<li>결과는 이 브라우저 저장 공간에 잠시(최대 24시간) 보관됩니다. 탭을 닫거나 기록을 지우면 사라집니다.</li>
<li>다시 올리지 않고 고를 수 있게, 분석을 시작한 대화 파일은 올리기 창의 ‘최근 올린 대화’에 이 브라우저에만 최대 30일 남습니다. ×를 누르면 바로 지워집니다.</li>
</ol>
<h2>밖으로 나가는 것</h2>
<ul>
<li><b>공유할 때</b> — 직접 공유 버튼을 누르면 화면에 보이는 내용이 링크나 이미지에 담깁니다. 통계 공유 링크에는 방 이름도 들어갑니다. 짧은 링크는 브라우저에서 암호화한 뒤 저장해 운영자는 읽을 수 없습니다.</li>
<li><b>방문 통계</b> — 방문자 수와 이용 횟수를 세기 위해 Google Analytics를 씁니다. 보내는 것은 페이지 경로, 기기 종류, ‘분석 시작’ ‘카드 수’ 같은 횟수뿐이며 대화 내용, 이름, 인용, 대화방 이름은 보내지 않습니다.</li>
<li><b>광고</b> — 일부 페이지에는 Google 광고가 나옵니다. 광고 요청에 대화나 분석 결과를 붙이지 않습니다.</li>
<li><b>분석 횟수</b> — 서비스 운영을 위해 분석이 몇 번 시작됐는지만 셉니다.</li>
</ul>
<h2>직접 확인하는 방법</h2>
<p>컴퓨터 브라우저의 개발자 도구에서 네트워크 탭을 열어 두고 파일을 올려 보면, 대화 파일이 어디로도 전송되지 않는 것을 확인할 수 있습니다.</p>
<h2>기기에 남은 결과 지우기</h2>
<p>분석 결과는 다음 화면으로 넘기기 위해 브라우저 저장 공간에 잠시 남습니다. 바로 지우고 싶다면 첫 화면 아래쪽의 ‘이 탭에 남은 대화와 분석 결과 지우기’를 누르거나, 브라우저 설정에서 이 사이트의 데이터를 지우면 됩니다. 공용 컴퓨터에서 썼다면 꼭 지워 주세요.</p>
'''),
 ('about.html', '이방뭐야 소개', '이방뭐야가 어떤 서비스인지, 왜 만들었는지, 어떤 원칙으로 운영하는지 안내합니다.', '''
<p>이방뭐야는 단톡방과 1:1 대화를 한 해 단위로 돌아보는 연말결산 서비스입니다. 카카오톡, 인스타그램 DM, 왓츠앱, 라인에서 내보낸 대화 파일을 올리면 그 방에 어울리는 이름, 사람별 칭호, 시상식, 그리고 한 해의 통계를 차례로 보여 줍니다.</p>
<h2>왜 만들었나요</h2>
<p>음악 앱의 연말결산처럼, 매일 쓰는 대화방에도 한 해를 돌아보는 순간이 있으면 좋겠다는 생각에서 시작했습니다. 다만 대화는 음악 기록보다 훨씬 사적이라, 대화를 서버로 보내지 않고 휴대폰 안에서 끝내는 방식을 가장 먼저 정했습니다.</p>
<h2>누가 만드나요</h2>
<p>대학생 여섯 명이 기획, 개발, 디자인, 마케팅을 나눠 맡고 있습니다. 통계 계산, 장면을 찾는 규칙, 카드 디자인을 계속 고치고 있어서 화면과 항목이 자주 바뀝니다. 누가 무엇을 하는지는 <a href="../devs.html">개발진</a> 페이지에 있습니다.</p>
<h2>무엇을 볼 수 있나요</h2>
<p>먼저 대화 내용을 보고 지은 이 방의 이름이 나옵니다. 이어서 사람마다 올해의 장면을 골라 붙인 칭호를 보고, 시상식에서 ‘올해의 듀오’ ‘이 방의 방장’ 같은 상을 받습니다. 마지막 통계에서는 우리 방 전체(언제부터, 얼마나, 언제 가장 시끄러웠는지)와 세부 수치(누가 가장 말이 많았는지, 답장 속도, 말투)를 넘겨 봅니다. 결과는 링크 하나로 친구들과 나눌 수 있습니다.</p>
<h2>운영 원칙</h2>
<ul>
<li>대화 파일은 기기 밖으로 보내지 않습니다.</li>
<li>외부 AI 서비스에 대화를 넘기지 않습니다.</li>
<li>무료로 제공하며, 운영비는 광고로 충당합니다.</li>
<li>잘못 읽히는 대화 형식이나 이상한 칭호 · 통계를 알려 주시면 고칩니다.</li>
</ul>
<h2>문의</h2>
<p>문의는 <a href="../devs.html#contact">개발진</a> 페이지로, 삭제 요청은 <a href="../privacy.html">개인정보처리방침</a>의 연락처로 해 주세요.</p>
'''),
]

INDEX = ('index.html', '이방뭐야 가이드', '대화 파일 내보내는 방법부터 칭호 · 시상식 · 통계가 만들어지는 방식까지, 이방뭐야를 쓰는 데 필요한 안내를 모았습니다.')

# 앱별 내보내기 가이드 4쪽의 본문은 guide_export.py (그림 · 기기 탭이 있는 자세한 판)
import guide_export
PAGES = [(s, t, d, guide_export.BODIES.get(s) or b) for s, t, d, b in PAGES]

def write(slug, title, desc, body, others):
    more = ''.join('<li><a href="%s">%s</a></li>' % (s, html.escape(t)) for s, t, *_ in others if s != slug)
    page = HEAD.format(title=html.escape(title), desc=html.escape(desc), site=SITE, slug=slug, client=CLIENT) + body.strip() + FOOT.format(more=more)
    with open(os.path.join(ROOT, 'guide', slug), 'w', encoding='utf-8', newline='\n') as f: f.write(page)

def main():
    os.makedirs(os.path.join(ROOT, 'guide'), exist_ok=True)
    for slug, title, desc, body in PAGES: write(slug, title, desc, body, PAGES)
    items = ''.join('<li><a href="%s"><b>%s</b><span>%s</span></a></li>' % (s, html.escape(t), html.escape(d)) for s, t, d, _ in PAGES)
    body = '<p>이방뭐야는 내보낸 대화 파일로 그 방의 이름, 사람별 칭호, 시상식, 한 해의 통계를 보여 주는 서비스입니다. 아래 가이드에서 앱별 내보내기 방법과 결과가 만들어지는 방식을 확인하세요.</p><ul class="g-list">' + items + '</ul>'
    write(INDEX[0], INDEX[1], INDEX[2], body, PAGES)
    today = datetime.date.today().isoformat()
    urls = [SITE + '/' if p == 'index.html' else SITE + '/' + p for p in PUBLIC] + [SITE + '/guide/'] + [SITE + '/guide/' + s for s, *_ in PAGES]
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join('  <url><loc>%s</loc><lastmod>%s</lastmod></url>\n' % (u, today) for u in urls) + '</urlset>\n'
    with open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8', newline='\n') as f: f.write(xml)
    print('guides', len(PAGES) + 1, 'sitemap', len(urls))
    import stamp; stamp.stamp()  # ?v= 를 내용 해시로

if __name__ == '__main__':
    main()

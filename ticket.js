/* 이방뭐야 티켓 (디자인 담당)
   IB.ticket(o)      전체 인증서 티켓 HTML (캔버스 Ticket 컴포넌트와 같은 구조)
   IB.issuerLogo()   발급 기관 로고 27종
   IB.noise()        이름 칸 노이즈 패턴 100종
   IB.tilt(root)     3D 기울임: PC는 마우스를 바라보고, 모바일은 터치로 끌면 기울고 놓으면 흔들리며 돌아옴 */
(function () {
  var IB = window.IB = window.IB || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var uid = 0;
  var T = function (k, v) { if (IB.t) return IB.t(k, v); return k.replace(/\{(\w+)\}/g, function (_, x) { return v[x]; }); };
  var C = function (s) { return IB.tc ? IB.tc(s) : s; };

  /* ---------- 발급 기관 로고 ---------- */
  var MARKS = {
    rings: '<g fill="none" stroke-width="2.4"><circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/></g>',
    gavel: '<g fill="none" stroke-width="2.4"><rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M7.5 16.5l9-9"/></g>',
    star: '<path stroke="none" d="M12 2l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.3l7.1-.7z"/>',
    lens: '<g fill="none" stroke-width="2.4"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></g>',
    dots: '<g stroke="none"><circle cx="4.5" cy="12" r="2.8"/><circle cx="12" cy="12" r="2.8"/><circle cx="19.5" cy="12" r="2.8"/></g>',
    eye: '<path fill="none" stroke-width="2.2" d="M2 12c3-5.5 6.5-8 10-8s7 2.5 10 8c-3 5.5-6.5 8-10 8s-7-2.5-10-8z"/><circle stroke="none" cx="12" cy="12" r="3.4"/>',
    arrow: '<g fill="none" stroke-width="2.4"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 15.5l7-7M10 8.5h5.5V14"/></g>',
    moon: '<path stroke="none" d="M15.5 2.5a9.5 9.5 0 1 0 6 16A8.2 8.2 0 0 1 15.5 2.5z"/>',
    smile: '<circle fill="none" stroke-width="2.2" cx="12" cy="12" r="9.5"/><circle stroke="none" cx="8.8" cy="10" r="1.5"/><circle stroke="none" cx="15.2" cy="10" r="1.5"/><path fill="none" stroke-width="2.2" d="M8 14.5c2.2 2.4 5.8 2.4 8 0"/>',
    bolt: '<path stroke="none" d="M13.5 1.5L4 14h7l-1 8.5L20 9h-7z"/>',
    kieuk: '<path fill="none" stroke-width="2.8" d="M5 4.5h13.5V20M5 12h13.5"/>',
    shield: '<path stroke="none" d="M12 1.8l8.5 3.2v6.3c0 5.2-3.6 9.3-8.5 11-4.9-1.7-8.5-5.8-8.5-11V5z"/>',
    sun: '<path stroke="none" d="M4.5 17a7.5 7.5 0 0 1 15 0z"/><path fill="none" stroke-width="2.2" d="M12 3v3M4.4 7.4l2.1 2.1M19.6 7.4l-2.1 2.1M2 20.5h20"/>',
    bars: '<g stroke="none"><rect x="3" y="13" width="5" height="8" rx="1"/><rect x="9.5" y="8" width="5" height="13" rx="1"/><rect x="16" y="3" width="5" height="18" rx="1"/></g>',
    gem: '<path stroke="none" d="M6.5 3h11l4.5 6.5L12 22 2 9.5z"/>',
    scale: '<g fill="none" stroke-width="2.2"><path d="M12 3v18M7 21h10M4 7h16"/><path d="M4 7l-2.5 6h5zM20 7l-2.5 6h5z"/></g>',
    envelope: '<g fill="none" stroke-width="2.2"><rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M3 6l9 7 9-7"/></g>',
    pen: '<path stroke="none" d="M12 2l6 8-6 12-6-12z"/><circle cx="12" cy="11" r="1.8" fill="#FFFFFF" stroke="none" opacity="0.9"/>',
    megaphone: '<path stroke="none" d="M3 9.5h4l10-5.5v16L7 14.5H3z"/><path fill="none" stroke-width="2.2" d="M7 15l1.5 5.5M20 9.5v5"/>',
    medal: '<path stroke="none" d="M7 2h4l1.5 5h-4zM17 2h-4l-1.5 5h4z"/><circle fill="none" stroke-width="2.2" cx="12" cy="15" r="6.8"/><path stroke="none" d="M12 10.8l1.3 2.6 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z"/>',
    pill: '<g fill="none" stroke-width="2.3" transform="rotate(-40 12 12)"><rect x="2.5" y="7.5" width="19" height="9" rx="4.5"/><path d="M12 7.5v9"/><path stroke="none" fill="currentColor" d="M12 7.5H7a4.5 4.5 0 0 0 0 9h5z"/></g>',
    bubble: '<g fill="none" stroke-width="2.2"><path d="M4 3.5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4H4a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2z"/><path d="M7 9h10M7 12.5h6"/></g>',
    spark: '<path stroke="none" d="M12 1.5c.8 5.6 3.4 8.6 9.5 10.5-6.1 1.9-8.7 4.9-9.5 10.5-.8-5.6-3.4-8.6-9.5-10.5 6.1-1.9 8.7-4.9 9.5-10.5z"/>',
    clock: '<g fill="none" stroke-width="2.4"><circle cx="12" cy="13" r="8.5"/><path d="M12 8.5V13l3 2M9 2h6"/></g>',
    clipboard: '<rect fill="none" stroke-width="2.2" x="4" y="4" width="16" height="18" rx="2"/><rect stroke="none" x="8.5" y="2" width="7" height="4" rx="1"/><path fill="none" stroke-width="2.2" d="M8 12l2 2 4-4M8 18h8"/>',
    coin: '<circle fill="none" stroke-width="2.3" cx="12" cy="12" r="9.5"/><path fill="none" stroke-width="2" d="M7.5 7.5l2 9 2.5-7 2.5 7 2-9M6.5 11h11"/>',
    floppy: '<path fill="none" stroke-width="2.2" d="M3.5 4.5a1 1 0 0 1 1-1h12.5l3.5 3.5v12.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z"/><rect stroke="none" x="7" y="3.5" width="8" height="5.5" rx="0.5"/><rect fill="none" stroke-width="2" x="6.5" y="13" width="11" height="7.5" rx="1"/>'
  };
  /* 기관 → 로고. data.js(TD.issuerMark)에 없는 기관도 같은 로고가 나오도록 여기에도 둠 */
  var ISSUER_MARK = { '국립칭호수여원': 'medal', '대화징계위원회': 'gavel', '채팅질병관리청': 'pill', '국립채팅언어원': 'bubble', 'ㅋㅋ학회': 'kieuk', '대화문화진흥원': 'spark', '이모티콘표준원': 'smile', '답장속도측정소': 'bolt', '읽씹피해자연대': 'scale', '선처요청본부': 'pen', '선톡진흥공사': 'arrow', '새벽대화보존회': 'moon', '채팅근로감독청': 'clock', '대화취향조사원': 'clipboard', '다정표창협회': 'star', '관계기상청': 'sun', '감정감정원': 'gem', '말빚청산사무소': 'envelope', '단톡민 청원게시판': 'megaphone', '단톡금융감독원': 'coin', '단톡방 인사처': 'dots', '쌍방인증원': 'rings', '우정보증보험': 'shield', '대화자산운용': 'bars', '디지털기록관리청': 'floppy' };
  var ISSUER_ORDER = Object.keys(ISSUER_MARK);
  IB.issuerMarkOf = function (issuer) { return ISSUER_MARK[issuer] || (window.TD && TD.issuerMark && TD.issuerMark[issuer]) || 'eye'; };
  IB.issuerLogo = function (issuer, size, label) {
    var m = MARKS[IB.issuerMarkOf(issuer)] || MARKS.eye, s = size || 16;
    return '<svg class="ib-logo" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" ' + (label ? 'role="img" aria-label="' + esc(label) + '"' : 'aria-hidden="true"') + '>' + m + '</svg>';
  };

  /* 기관 로고 정사각형 (캔버스 '발급 기관 25곳' 보드): 기관 대표 마감 색 위에 로고 */
  var ISSUER_TAG = {"국립칭호수여원": "칭호를 공식 부여합니다", "대화징계위원회": "채팅 위반 기록을 유머로 고발합니다", "채팅질병관리청": "가상 채팅 질환을 분류합니다", "국립채팅언어원": "채팅 언어를 연구합니다", "ㅋㅋ학회": "ㅋ의 학문적 가치를 연구합니다", "대화문화진흥원": "풍부한 대화문화를 장려합니다", "이모티콘표준원": "비언어적 표현을 표준화합니다", "답장속도측정소": "답장의 속도와 안정성을 측정합니다", "읽씹피해자연대": "답장받지 못한 메시지를 대변합니다", "선처요청본부": "늦은 답장의 설명과 수습을 심사합니다", "선톡진흥공사": "먼저 연락하는 사람을 지원합니다", "새벽대화보존회": "새벽 대화의 기록을 보존합니다", "채팅근로감독청": "채팅 근무 실적을 관리합니다", "대화취향조사원": "대화 소재와 관심사를 조사합니다", "다정표창협회": "다정함을 표창합니다", "관계기상청": "대화의 감정 기후를 관측합니다", "감정감정원": "대화에 드러난 감정 표현을 감정합니다", "말빚청산사무소": "말로 발생한 약속의 이행을 관리합니다", "단톡민 청원게시판": "단톡방의 숙원사업을 처리합니다", "단톡금융감독원": "정산과 금융 표현을 감독합니다", "단톡방 인사처": "채팅방의 숨은 공로자를 발굴합니다", "쌍방인증원": "대화의 상호성을 인증합니다", "우정보증보험": "오래 이어진 교류를 기념합니다", "대화자산운용": "누적 대화량을 자산으로 평가합니다", "디지털기록관리청": "디지털 대화 기록을 보존합니다"};
  IB.issuerTag = function (issuer) { return ISSUER_TAG[issuer] || ''; };
  IB.issuerBadge = function (issuer, size) {
    var s = size || 64, F = (window.TD && TD.finishes) || [], fin = window.TD && TD.issuerFinish && TD.issuerFinish[issuer], f = null;
    for (var i = 0; i < F.length; i++) if (F[i][0] === fin) { f = F[i]; break; }
    var bg = f ? f[1] : '#111111', ink = f ? f[3] : '#FFFFFF';
    return '<span class="ib-badge" style="width:' + s + 'px;height:' + s + 'px;border-radius:' + Math.round(s * 0.22) + 'px;background:' + bg + ';color:' + ink + '">' + IB.issuerLogo(issuer, Math.round(s * 0.53)) + '</span>';
  };

  /* ---------- 노이즈 (Noise 컴포넌트 이식) ---------- */
  IB.noise = function (n, color) {
    n = Math.max(1, Math.min(100, Math.round(n || 1)));
    var kind = (n - 1) % 5, k = Math.floor((n - 1) / 5), id = 'ibn' + (++uid);
    var bands = function (c) { var a = []; for (var i = 0; i < c; i++) a.push(i % 2); return a.join(' '); };
    var p = { ptype: 'fractalNoise', pfreq: '0.01', poct: 1, bands: '0 0', pk: 0, gk: 0.4, op: 0.16 + (k % 3) * 0.03 };
    var extra = '';
    if (kind === 0) Object.assign(p, { pfreq: (0.005 + (k % 10) * 0.0008).toFixed(4), poct: 2, bands: bands(8 + (k % 5) * 2), pk: 0.9, gk: 0.35 });
    else if (kind === 1) Object.assign(p, { pfreq: (0.008 + (k % 10) * 0.001).toFixed(4), poct: 3, bands: bands(16 + (k % 4) * 4), pk: 0.7, gk: 0.35 });
    else if (kind === 2) Object.assign(p, { pfreq: (0.002 + (k % 5) * 0.0005).toFixed(4) + ' ' + (0.02 + (k % 4) * 0.006).toFixed(3), poct: 2, bands: bands(10 + (k % 4) * 2), pk: 0.85, gk: 0.35 });
    else if (kind === 3) Object.assign(p, { ptype: 'turbulence', pfreq: (0.006 + (k % 8) * 0.0012).toFixed(4), poct: 3, bands: bands(4 + (k % 3) * 2), pk: 0.8, gk: 0.35 });
    else {
      var g = k % 5, vv = Math.floor(k / 5), sw = (0.7 + vv * 0.25).toFixed(2), f = function (x) { return x.toFixed(2); };
      var pat = function (w, h, rot, d, fill, stroke, swd) { return '<pattern id="' + id + 'p" width="' + w + '" height="' + h + '" patternUnits="userSpaceOnUse" patternTransform="rotate(' + rot + ')"><path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + swd + '"/></pattern><rect width="100%" height="100%" fill="url(#' + id + 'p)"/>'; };
      if (g === 0) {
        var C = [['50%', '50%'], ['15%', '25%'], ['85%', '75%'], ['0%', '100%']][vv], gap = 8 + vv * 3, rings = '';
        for (var r = gap; r < 420; r += gap) rings += '<circle cx="' + C[0] + '" cy="' + C[1] + '" r="' + r + '"/>';
        extra = '<g fill="none" stroke="' + color + '" stroke-width="' + sw + '">' + rings + '</g>';
      } else if (g === 1) {
        var s = 12 + vv * 5;
        extra = pat(s, s, [0, 15, 30, 0][vv], 'M' + s / 2 + ' 0L' + s + ' ' + s / 2 + 'L' + s / 2 + ' ' + s + 'L0 ' + s / 2 + 'Z', 'none', color, sw);
      } else if (g === 2) {
        var rr = 6 + vv * 2.5, hh = rr * Math.sqrt(3);
        extra = pat(f(3 * rr), f(hh), [0, 30, 90, 15][vv], 'M0 ' + f(hh / 2) + 'L' + f(rr / 2) + ' 0L' + f(1.5 * rr) + ' 0L' + f(2 * rr) + ' ' + f(hh / 2) + 'L' + f(1.5 * rr) + ' ' + f(hh) + 'L' + f(rr / 2) + ' ' + f(hh) + 'ZM' + f(2 * rr) + ' ' + f(hh / 2) + 'L' + f(3 * rr) + ' ' + f(hh / 2), 'none', color, sw);
      } else if (g === 3) {
        var s3 = 7 + vv * 2.5, r3 = s3 * (0.16 + vv * 0.05), c = s3 / 2;
        extra = pat(s3, s3, vv % 2 ? 45 : 0, 'M' + (c - r3) + ' ' + c + 'a' + r3 + ' ' + r3 + ' 0 1 0 ' + 2 * r3 + ' 0a' + r3 + ' ' + r3 + ' 0 1 0 ' + -2 * r3 + ' 0', color, 'none', 0);
      } else {
        var cnt = 28 + vv * 12, X = [0.5, 0.15, 0.85, 0.5][vv] * 308, Y = [0.5, 1.1, -0.1, 1.4][vv] * 150, d = '';
        for (var i = 0; i < cnt; i++) { var a = i / cnt * Math.PI * 2; d += 'M' + X.toFixed(1) + ' ' + Y.toFixed(1) + 'L' + (X + Math.cos(a) * 600).toFixed(1) + ' ' + (Y + Math.sin(a) * 600).toFixed(1); }
        extra = '<path d="' + d + '" stroke="' + color + '" stroke-width="' + (0.6 + vv * 0.2).toFixed(2) + '" fill="none"/>';
      }
    }
    return '<svg class="tk-noise" aria-hidden="true" preserveAspectRatio="none" style="opacity:' + p.op + '"><filter id="' + id + '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="' + n * 7 + '" stitchTiles="stitch" result="gt"/>' +
      '<feColorMatrix in="gt" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.3 0 0 0 -0.5" result="ga"/>' +
      '<feTurbulence type="' + p.ptype + '" baseFrequency="' + p.pfreq + '" numOctaves="' + p.poct + '" seed="' + (n * 13 + 5) + '" stitchTiles="stitch" result="pt"/>' +
      '<feColorMatrix in="pt" type="matrix" values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1" result="pg"/>' +
      '<feComponentTransfer in="pg" result="pb"><feFuncR type="discrete" tableValues="' + p.bands + '"/></feComponentTransfer>' +
      '<feConvolveMatrix in="pb" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" divisor="1" preserveAlpha="true" result="pe"/>' +
      '<feColorMatrix in="pe" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0" result="pa"/>' +
      '<feComposite in="pa" in2="ga" operator="arithmetic" k1="0" k2="' + p.pk + '" k3="' + p.gk + '" k4="0" result="a"/>' +
      '<feFlood flood-color="' + color + '" result="f"/><feComposite in="f" in2="a" operator="in"/></filter>' +
      '<rect width="100%" height="100%" filter="url(#' + id + ')"/>' + extra + '</svg>';
  };

  /* ---------- 마감(색) · 반사광 ---------- */
  var HL = {
    W: ['rgba(255,255,255,.55)', 'rgba(255,255,255,.12)'], R: ['rgba(255,80,160,.32)', 'rgba(255,210,60,.32)', 'rgba(60,255,180,.32)', 'rgba(80,150,255,.32)', 'rgba(180,90,255,.28)'],
    A: ['rgba(80,255,170,.34)', 'rgba(80,200,255,.3)', 'rgba(170,110,255,.24)'], G: ['rgba(255,240,180,.6)', 'rgba(255,200,90,.25)'], C: ['rgba(0,255,230,.32)', 'rgba(140,120,255,.28)', 'rgba(255,0,200,.26)'],
    T: ['rgba(150,255,240,.45)', 'rgba(0,190,210,.2)'], P: ['rgba(255,200,225,.55)', 'rgba(255,120,180,.22)'], B: ['rgba(200,235,255,.55)', 'rgba(120,180,255,.22)'], V: ['rgba(220,190,255,.55)', 'rgba(150,120,255,.22)'],
    E: ['rgba(190,255,215,.5)', 'rgba(60,220,140,.22)'], O: ['rgba(255,205,150,.55)', 'rgba(255,130,60,.22)'], S: ['rgba(255,170,120,.45)', 'rgba(255,90,140,.3)', 'rgba(170,90,255,.2)'],
    F: ['rgba(255,235,130,.5)', 'rgba(255,130,40,.3)', 'rgba(230,40,70,.2)'], K: ['rgba(225,232,255,.55)', 'rgba(150,160,195,.2)'], L: ['rgba(235,255,130,.5)', 'rgba(140,225,40,.2)'],
    Y: ['rgba(255,250,170,.6)', 'rgba(255,220,80,.2)'], Q: ['rgba(255,232,245,.6)', 'rgba(215,232,255,.42)', 'rgba(230,255,242,.28)']
  };
  var HMAP = { '블랙 크롬': 'A', '실버 크롬': 'K', '골드 포일': 'G', '로즈골드': 'P', '코퍼': 'O', '티타늄 블루': 'B', '건메탈': 'T', '바이올렛 크롬': 'V', '홀로그램': 'R', '오일 슬릭': 'C', '펄': 'Q', '크림 페이퍼': 'W', '크라프트': 'O', '민트': 'E', '라일락': 'V', '코발트': 'T', '시그널 오렌지': 'Y', '레드 스탬프': 'F', '네온 그린': 'L', '네온 핑크': 'P', '형광 옐로': 'W', '사선 스트라이프': 'K', '체커보드': 'W', '모눈종이': 'B', '도트': 'O', '기요셰 그린': 'E', '기요셰 블루': 'B', '듀오톤 선셋': 'S', '듀오톤 오션': 'A', '듀오톤 라임': 'L', '프로스트': 'K', '스모크': 'Q', '마블': 'Q', '버건디': 'G', '포레스트': 'L', '네이비 골드': 'G', '신문지': 'W', '블루프린트': 'T', '선플레어': 'F', '무지개 크롬': 'R', '에메랄드 크롬': 'E', '사파이어 크롬': 'B', '루비 크롬': 'F', '샴페인 골드': 'G', '아이스 블루': 'K', '피치 펄': 'S', '라벤더 홀로': 'Q', '카본': 'C', '체리': 'P', '올리브': 'Y', '앤티크 골드': 'G', '화이트 골드': 'Q', '골드 기요셰': 'G', '플래티넘': 'K', '브러시드 실버': 'W', '실버 기요셰': 'K', '실버 펄': 'Q' };
  var PATBG = ['골드 기요셰', '실버 기요셰', '사선 스트라이프', '체커보드', '모눈종이', '도트', '기요셰 그린', '기요셰 블루', '마블', '신문지', '블루프린트'];
  var POOL_AWARD = ['골드 포일', '샴페인 골드', '앤티크 골드', '화이트 골드', '골드 기요셰', '실버 크롬', '플래티넘', '브러시드 실버', '실버 기요셰', '실버 펄'];
  var isLight = function (hex) { var m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return false; var n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 150; };
  var finishIndex = function (name) { var F = (window.TD && TD.finishes) || []; for (var i = 0; i < F.length; i++) if (F[i][0] === name) return i; return 0; };

  /* ---------- 테두리 10종 ---------- */
  var hole = function (x, y, r) { return 'radial-gradient(circle ' + r + 'px at ' + x + ' ' + y + ',#0000 98%,#000 100%)'; };
  var PY = 'calc(100% - 84px)';
  var EDGES = [
    { name: '둥근 홈', radius: '6px', mask: [hole('0', '0', 18), hole('100%', '0', 18), hole('0', '100%', 18), hole('100%', '100%', 18)].join(','), i: true },
    { name: '각진 컷', radius: '0', clip: 'polygon(16px 0,calc(100% - 16px) 0,100% 16px,100% calc(100% - 16px),calc(100% - 16px) 100%,16px 100%,0 calc(100% - 16px),0 16px)' },
    { name: '사이드 반원', radius: '18px', mask: [hole('0', PY, 14), hole('100%', PY, 14)].join(','), i: true },
    { name: '지그재그', radius: '0', mask: 'conic-gradient(from 135deg at top,#0000,#000 1deg 89deg,#0000 90deg) top/16px 51% repeat-x,conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) bottom/16px 51% repeat-x' },
    { name: '스캘럽', radius: '0', mask: 'radial-gradient(circle 8px at 0 50%,#0000 98%,#000 100%) 0 0/51% 22px repeat-y,radial-gradient(circle 8px at 100% 50%,#0000 98%,#000 100%) 100% 0/51% 22px repeat-y' },
    { name: '라운드', radius: '26px' },
    { name: '펀치 홀', radius: '20px', mask: 'radial-gradient(circle 4px at 8px ' + PY + ',#0000 98%,#000 100%) 0 0/16px 100% repeat-x' },
    { name: '홈 + 반원', radius: '0', mask: [hole('0', '0', 16), hole('100%', '0', 16), hole('0', '100%', 16), hole('100%', '100%', 16), hole('0', PY, 12), hole('100%', PY, 12)].join(','), i: true },
    { name: '우표', radius: '0', mask: 'radial-gradient(circle 5px at 50% 0,#0000 98%,#000 100%) 0 0/14px 100% repeat-x,radial-gradient(circle 5px at 50% 100%,#0000 98%,#000 100%) 0 0/14px 100% repeat-x,radial-gradient(circle 5px at 0 50%,#0000 98%,#000 100%) 0 0/100% 14px repeat-y,radial-gradient(circle 5px at 100% 50%,#0000 98%,#000 100%) 0 0/100% 14px repeat-y', i: true },
    { name: 'V컷', radius: '4px', clip: 'polygon(0 0,100% 0,100% calc(100% - 98px),calc(100% - 14px) calc(100% - 84px),100% calc(100% - 70px),100% 100%,0 100%,0 calc(100% - 70px),14px calc(100% - 84px),0 calc(100% - 98px))' }
  ];

  /* ---------- 문서 종류 ---------- */
  var DOCS = {
    '칭호': { name: '칭 호 수 여 증', sub: 'TITLE · 칭호', reason: '수여 사유', stamp: '칭호', kicker: '부여 칭호', rule: '1px solid currentColor', track: '2px', size: 28, award: '칭호 수여 · ' },
    '표창장': { name: '표 창 장', sub: 'COMMENDATION', reason: '공적 사항', stamp: '표창', kicker: '위 사람은 아래 공적으로 표창함', rule: '3px double currentColor', track: '6px', size: 24, award: '표창 대상 · ' },
    '인증서': { name: '인 증 서', sub: 'CERTIFICATE', reason: '인증 내용', stamp: '인증', kicker: '인증 항목', rule: '1px solid currentColor', track: '6px', size: 24, award: '인증 대상 · ' },
    '고발서': { name: '고 발 장', sub: 'COMPLAINT · 가상', reason: '고발 사실', stamp: '고발', kicker: '고발 내용', rule: '2px solid currentColor', track: '6px', size: 22, award: '피고발인 ', red: true, fk: '적용 조항', notice: '※ 오락용 가상 문서이며 실제 법적 효력이나 판정이 없습니다.' },
    '질병': { name: '진 단 서', sub: 'DIAGNOSIS · 가상', reason: '소견', stamp: '진단', kicker: '진단명', rule: '1px dashed currentColor', track: '6px', size: 24, award: '진단 대상 · ', fk: '분류 코드', notice: '※ 오락용 가상 진단이며 실제 의학적 판정이 아닙니다.' }
  };
  var p2 = function (x) { return String(x).padStart(2, '0'); };

  /* 상세보기: 티켓 안에서 아래로 펼쳐지는 부분 (캔버스 Ticket의 full 버전) */
  function full(o, dc, name) {
    var d = o.detail, sc = Number(d.score), has = isFinite(sc) && d.score != null;
    var pct = function (v) { return Math.round(v * 100) + '%'; };
    var notes = (d.stats || o.stats || []).slice();
    return '<div class="tk-more"><div class="tk-more-in">' +
      (d.crit ? '<section><div class="tk-mono tk-k">' + (dc.reason || '발급 기준') + ' · 발급 기준</div><p class="tk-reason">' + esc(d.crit) + '</p></section>' : '') +
      streak(d) + gauge(d) + ranks(d, name) + compose(d, sc, has) +
      (notes.length ? '<section><div class="tk-mono tk-k">특기사항</div><div class="tk-notes">' + notes.map(function (n) { return '<div><span>' + esc(n[0]) + '</span><i></i><b>' + esc(n[1]) + '</b></div>'; }).join('') + '</div></section>' : '') +
      (d.est ? '<p class="tk-est">' + esc(d.est) + '</p>' : '') +
      '<div class="tk-sign"><div><div class="tk-sig">' + esc(C(o.issuer)) + '</div><span>' + T('{issuer}장 (인)', { issuer: esc(C(o.issuer)) }) + '</span></div><div><div class="tk-sig"></div><span>' + T('수령인 {name} (인)', { name: esc(name) }) + '</span></div></div>' +
      '</div></div><button type="button" class="tk-more-btn" aria-expanded="false">상세보기</button>';
  }
  var num = function (v) { var n = Number(v); return isFinite(n) ? n : null; };
  var show = function (v, u) { var n = num(v); if (n == null) return '–'; var r = Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10; return r.toLocaleString('ko-KR') + (u || ''); };
  /* 연속 기록: [ 앞 구간 ] ✕ 쉰 날 [ 최장 구간 ] ✕ 쉰 날 [ 뒤 구간 ]
     d.runs = 시간순 [{ n: 길이, a: '시작', b: '끝' }], d.runUnit = '일' | '주' */
  function streak(d) {
    var R = d.runs; if (!R || !R.length) return '';
    var bi = 0; R.forEach(function (r, k) { if (r.n > R[bi].n) bi = k; });
    var pick = [bi - 1, bi, bi + 1].filter(function (k) { return k >= 0 && k < R.length; });
    var max = Math.max.apply(null, pick.map(function (k) { return R[k].n; })), u = d.runUnit || '일';
    var out = '', prev = null;
    pick.forEach(function (k) {
      var r = R[k];
      if (prev != null) { var gap = r.gapBefore; out += '<div class="tk-x" title="끊긴 기간"><b>✕</b><small>' + (gap != null ? gap + u + ' 쉼' : '쉼') + '</small></div>'; }
      out += '<div class="tk-run' + (k === bi ? ' best' : '') + '" style="flex:' + Math.max(0.32, r.n / max).toFixed(3) + '"><i></i><b>' + r.n + u + '</b><small>' + esc(r.a) + (r.b && r.b !== r.a ? '–' + esc(r.b) : '') + '</small></div>';
      prev = k;
    });
    return '<section><div class="tk-mono tk-k tk-row"><span>연속 기록</span><span>최장 ' + R[bi].n + u + ' · 총 ' + (d.runTotal || R.length) + '번 이어짐</span></div><div class="tk-runs">' + out + '</div></section>';
  }
  /* 기준 대비 반원 게이지: 기준을 몇 배로 넘겼나 */
  function gauge(d) {
    var me = (d.ranks || []).filter(function (x) { return x.me; })[0], thr = num(d.thr), v = me ? num(me.v) : null;
    if (thr == null || v == null || thr === 0) return '';
    var ratio = d.lower ? (v ? thr / v : 3) : v / thr, t = Math.max(0, Math.min(1, ratio / 3)), ang = Math.PI * (1 - t);
    var x = 60 + Math.cos(ang) * 44, y = 58 - Math.sin(ang) * 44, x1 = 60 + Math.cos(Math.PI * 2 / 3) * 44, y1 = 58 - Math.sin(Math.PI * 2 / 3) * 44;
    return '<section class="tk-gauge"><svg viewBox="0 0 120 66" aria-hidden="true"><path d="M16 58A44 44 0 0 1 104 58" class="g0"/><path d="M16 58A44 44 0 0 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + '" class="g1"/>' +
      '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + (60 + Math.cos(Math.PI * 2 / 3) * 34).toFixed(1) + '" y2="' + (58 - Math.sin(Math.PI * 2 / 3) * 34).toFixed(1) + '" class="g2"/>' +
      '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5"/></svg><div><div class="tk-mono tk-k">기준 대비</div><b>' + (ratio >= 10 ? '10배+' : (Math.round(ratio * 10) / 10) + '배') + '</b><span>기준 ' + show(thr, d.unit) + (d.lower ? ' 이하' : ' 이상') + ' · 내 기록 ' + show(v, d.unit) + '</span></div></section>';
  }
  /* 방 안에서의 위치: 모두의 기록 막대, 받는 사람 강조, 기준선 */
  function ranks(d, name) {
    var R = (d.ranks || []).filter(function (x) { return num(x.v) != null; }); if (R.length < 2) return '';
    var max = Math.max.apply(null, R.map(function (x) { return num(x.v); }).concat([num(d.thr) || 0])) || 1;
    var thr = num(d.thr), mePos = 0; R.forEach(function (x, k) { if (x.me) mePos = k + 1; });
    return '<section><div class="tk-mono tk-k tk-row"><span>방 안에서의 위치</span><span>' + R.length + '명 중 ' + mePos + '위</span></div><div class="tk-ranks">' +
      R.slice(0, 8).map(function (x) { return '<div class="' + (x.me ? 'me' : '') + '"><span>' + esc(x.name) + '</span><i><em style="width:' + Math.max(2, num(x.v) / max * 100).toFixed(1) + '%"></em></i><b>' + esc(x.label || show(x.v, d.unit)) + '</b></div>'; }).join('') +
      (thr != null && thr <= max ? '<s style="left:calc(64px + (100% - 124px) * ' + (thr / max).toFixed(3) + ')" title="발급 기준"></s>' : '') + '</div>' +
      (thr != null ? '<div class="tk-row tk-ends"><span>' + (d.lower ? '짧을수록 유리' : '많을수록 유리') + '</span><span>┆ 발급 기준 ' + show(thr, d.unit) + '</span></div>' : '') + '</section>';
  }
  /* 판정 강도 구성: 압도도 · 희귀도 · 재미 (가중치를 곱한 몫) */
  function compose(d, sc, has) {
    if (!has) return '';
    var p = d.parts || {}, w = d.weights || { margin: 0.6, rare: 0.25, fun: 0.15 };
    var seg = [['압도도', (p.margin || 0) * w.margin, 'a'], ['희귀도', (p.rare || 0) * w.rare, 'b'], ['재미', (p.fun || 0) * w.fun, 'c']];
    return '<section><div class="tk-mono tk-k tk-row"><span>판정 강도</span><span>' + sc.toFixed(2) + ' / 1.00</span></div><div class="tk-stack">' +
      seg.map(function (x) { return '<i class="' + x[2] + '" style="width:' + (x[1] * 100).toFixed(1) + '%"></i>'; }).join('') + '</div>' +
      '<div class="tk-legend">' + seg.map(function (x) { return '<span class="' + x[2] + '"><i></i>' + x[0] + ' ' + x[1].toFixed(2) + '</span>'; }).join('') + '</div><div class="tk-row tk-ends"><span>아슬아슬</span><span>압도적</span></div></section>';
  }

  /* o: { look, type, issuer, title, name, room, rid, stats:[[k,v]...], copy, compact, detail:{ crit, score, parts, stats, est } } */
  IB.ticket = function (o) {
    var look = o.look || {}, dc = DOCS[o.type] || DOCS['인증서'], edge = EDGES[Math.max(1, Math.min(10, look.edge || 1)) - 1];
    var fname = look.finish || '블랙 크롬', fx = finishIndex(fname), paper = !!look.paper, ink = look.ink || '#111111', light = isLight(ink);
    var hl = HL[HMAP[fname] || 'W'], ang = 100 + (fx * 7) % 36, st0 = 22 + (fx * 5) % 22, span = 16 + (fx * 3) % 14;
    var stops = hl.map(function (c, i) { return c + ' ' + (st0 + 8 + (i * span) / Math.max(1, hl.length - 1)).toFixed(0) + '%'; }).join(',');
    var sheen = paper ? 'linear-gradient(180deg,rgba(255,255,255,.18),transparent 30%)' : 'linear-gradient(' + ang + 'deg,transparent ' + st0 + '%,' + stops + ',transparent ' + (st0 + span + 18) + '%),repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px)';
    var holo = look.holo || '';
    var bg = paper ? look.bg : PATBG.indexOf(fname) >= 0 && holo ? (/\)\s*[^,]*$/.test(holo) && !/,#[0-9a-f]+$/i.test(holo) ? holo + ',' + look.bg : holo) : look.bg;
    var serial = look.serial || 0, no = String(serial).padStart(7, '0');
    var ii = Math.max(0, ISSUER_ORDER.indexOf(o.issuer)), pool = o.type === '표창장' ? 'A' : paper ? 'P' : 'M';
    var pi = pool === 'A' ? Math.max(0, POOL_AWARD.indexOf(fname)) : pool === 'P' ? Math.max(0, fx - 57) : fx;
    var code = pool + '·I' + p2(ii + 1) + '·F' + p2(pi + 1) + '·N' + String(look.noise || 1).padStart(3, '0') + '·E' + p2(look.edge || 1);
    var name = o.name || '', nameSize = name.length > 6 ? 30 : name.length > 4 ? 36 : 44;
    var stampInk = dc.red ? '#D7263D' : 'currentColor', rid = o.rid || '';
    var field = dc.fk ? (o.type === '고발서' ? '가상 대화법 ' + (look.article || '제1조 제1항') : 'K-CHAT-' + (String(rid).replace(/^R/, '') || '000') + ' · 중증도 ' + '●●●●●'.slice(0, 1 + serial % 5) + '○○○○○'.slice(0, 4 - serial % 5)) : '';
    var micro = (C(o.issuer) + ' · ' + C('제 2026-' + no + '호') + ' · ' + C('이방뭐야') + ' · ').repeat(6);
    var stats = (o.stats || []).slice(0, 4);
    var label = o.issuer + ' 발급 ' + dc.name.replace(/ /g, '') + ' · ' + o.title + ' · ' + name;
    var style = 'border-radius:' + edge.radius + ';background:' + bg + ';color:' + ink + ';' +
      (edge.mask ? '-webkit-mask:' + edge.mask + ';mask:' + edge.mask + ';' + (edge.i ? '-webkit-mask-composite:source-in;mask-composite:intersect;' : '') : '') +
      (edge.clip ? 'clip-path:' + edge.clip + ';' : '');
    var tid = 't' + (++uid); (IB._t = IB._t || {})[tid] = o;
    return '<div class="tk3d' + (o.compact ? ' tk-compact' : '') + '" data-tid="' + tid + '"><i class="tk-sh" aria-hidden="true"></i><div class="tkx" role="img" aria-label="' + esc(label) + '" style="' + style + '">' +
      '<div class="tk-sheen" style="background:' + sheen + '"></div><div class="tk-glare"></div>' +
      '<div class="tk-body">' +
        '<div class="tk-hd"><span class="tk-iss">' + IB.issuerLogo(o.issuer, 16) + esc(o.issuer) + '</span><span class="tk-mono">제 2026-' + no + '호</span></div>' +
        '<div class="tk-doc" style="border-top:' + dc.rule + ';border-bottom:' + dc.rule + '"><span style="letter-spacing:' + dc.track + '">' + dc.name + '</span><span class="tk-mono tk-sub">' + (IB.lang === 'en' ? '' : C(dc.sub) + (rid ? ' · ' : '')) + (rid ? esc(rid) : '') + '</span></div>' +
        '<div class="tk-panel" style="background:' + (light ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.08)') + ';color:' + ink + '">' + IB.noise(look.noise || 1, ink) +
          '<span class="tk-name" style="font-size:' + nameSize + 'px">' + esc(name) + '</span>' +
          '<div class="tk-stamp" style="border-color:' + stampInk + ';box-shadow:inset 0 0 0 3px transparent,inset 0 0 0 4.5px ' + stampInk + ';color:' + stampInk + '"><div><b data-no-i18n>' + (IB.lang && IB.lang !== 'ko' ? T('도장 ' + dc.stamp) : dc.stamp) + '</b><i class="tk-mono">' + esc(rid) + '</i></div></div>' +
          (o.room ? '<span class="tk-room">' + T('{room}에서', { room: esc(o.room) }) + '</span>' : '') +
        '</div>' +
        '<div><div class="tk-mono tk-k">' + dc.kicker + '</div><div class="tk-title" style="font-size:' + dc.size + 'px">' + esc(o.title) + '</div><div class="tk-award">' + dc.award + esc(name) + '</div>' +
          (field ? '<div class="tk-field" style="border-color:' + stampInk + ';color:' + stampInk + '"><span>' + dc.fk + '</span><span>' + esc(field) + '</span></div>' : '') +
          (o.copy && !o.compact ? '<p class="tk-copy">' + esc(o.copy) + '</p>' : '') + '</div>' +
        (stats.length ? '<div class="tk-stats">' + stats.map(function (s) { return '<div><div class="tk-sk">' + esc(s[0]) + '</div><div class="tk-sv">' + esc(s[1]) + '</div></div>'; }).join('') + '</div>' : '') +
        '<div class="tk-micro tk-mono" aria-hidden="true">' + esc(micro) + '</div>' +
        (dc.notice ? '<div class="tk-notice">' + dc.notice + '</div>' : '') +
        (o.detail ? full(o, dc, name) : '') +
      '</div>' +
      '<div class="tk-perf" style="border-top-color:' + (light ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.35)') + '"></div>' +
      '<div class="tk-stub"><div class="tk-seal">' + (IB.mark ? IB.mark(28) : '') + '</div>' +
        '<div class="tk-sinfo"><b>이방뭐야 발급</b><div class="tk-mono">발급 순번 #' + Number(serial).toLocaleString('ko-KR') + '</div><div class="tk-mono">' + code + '</div><div class="tk-mono">425만 종 중 1장</div></div>' +
        '<div class="tk-qr" aria-hidden="true" style="background:repeating-conic-gradient(' + ink + ' 0 25%,transparent 0 50%) 0 0/9px 9px"></div></div>' +
    '</div></div>';
  };

  /* ---------- 3D 기울임 + 흔들림 ----------
     PC: 마우스를 올린 티켓만 움직임 (마우스 쪽을 바라봄). 나가면 흔들리며 제자리.
         크기·위치는 올릴 때 한 번만 읽고, 움직임은 transform만 바꿈.
     모바일: 목록의 티켓은 작게, 손가락에 반응하지 않음(스크롤 방해 없음).
             톡 누르면 크게 열리는 3D 보기(IB.focus)에서만 끌어서 기울임.
             끌기 방향을 먼저 보고, 세로로 움직이면 스크롤, 가로로 움직이면 기울임. */
  var live = [], running = false, reduce = false, fine = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  try { fine = matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  var MAX = 11, K = 0.12, D = 0.78;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wake(c) { if (live.indexOf(c) < 0) { live.push(c); c.el.classList.add('tk-live'); } if (!running) { running = true; requestAnimationFrame(step); } }
  function aim(c, px, py) {
    var r = c.rect || (c.rect = c.el.getBoundingClientRect()), u = clamp((px - r.left) / r.width, 0, 1), v = clamp((py - r.top) / r.height, 0, 1);
    /* 상세보기를 펼친 긴 카드는 조금만 기울임 */
    var m = c.el.classList.contains('tk-open') ? Math.min(c.max, 2.5) : c.max;
    c.ty = (u - 0.5) * 2 * m; c.tx = -(v - 0.5) * 2 * m; c.u = u; c.v = v;
  }
  function release(c) { c.tx = 0; c.ty = 0; c.u = 0.5; c.v = 0.5; c.on = false; c.rect = null; wake(c); }
  function step() {
    for (var i = 0; i < live.length; i++) {
      var c = live[i];
      c.vx = (c.vx + (c.tx - c.x) * K) * D; c.vy = (c.vy + (c.ty - c.y) * K) * D; c.x += c.vx; c.y += c.vy;
      var rest = !c.on && Math.abs(c.x) < 0.05 && Math.abs(c.y) < 0.05 && Math.abs(c.vx) < 0.02 && Math.abs(c.vy) < 0.02;
      if (rest || !c.el.isConnected) {
        c.x = c.y = c.vx = c.vy = 0; c.inner.style.transform = ''; if (c.sh) c.sh.style.transform = ''; if (c.glare) { c.glare.style.opacity = ''; c.glare.style.transform = ''; } if (c.sheen) c.sheen.style.transform = '';
        c.el.classList.remove('tk-live'); live.splice(i--, 1); continue;
      }
      c.inner.style.transform = 'rotateX(' + c.x.toFixed(2) + 'deg) rotateY(' + c.y.toFixed(2) + 'deg)';
      /* 그림자는 카드와 반대쪽으로 살짝 밀려서 같이 기울어 보이게 */
      if (c.sh) c.sh.style.transform = 'translate3d(' + (-c.y * 1.6).toFixed(1) + 'px,' + (c.x * 1.6).toFixed(1) + 'px,0)';
      var amt = Math.min(1, Math.hypot(c.x, c.y) / c.max);
      if (c.glare) { c.glare.style.transform = 'translate3d(' + ((c.u - 0.5) * 60).toFixed(1) + '%,' + ((c.v - 0.5) * 60).toFixed(1) + '%,0)'; c.glare.style.opacity = (0.1 + amt * 0.5).toFixed(2); }
      if (c.sheen) c.sheen.style.transform = 'translate3d(' + (c.y * -1.2).toFixed(1) + '%,0,0)';
    }
    if (live.length) requestAnimationFrame(step); else running = false;
  }
  function card(el, max) {
    var inner = el.querySelector('.tkx'); if (!inner) return null;
    var zone = el.closest && el.closest('[data-ib-tilt]'); if (zone && !max) max = +zone.getAttribute('data-ib-tilt') || MAX;
    return el._tilt || (el._tilt = { el: el, inner: inner, glare: inner.querySelector('.tk-glare'), sh: el.querySelector('.tk-sh'), sheen: inner.querySelector('.tk-sheen'), x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, u: 0.5, v: 0.5, on: false, max: max || MAX });
  }
  /* 손가락으로 끌어 기울이기 (3D 보기, 단독 인증서 페이지) */
  function touchTilt(el) {
    var c = card(el, 16); if (!c || c.touch) return; c.touch = 1;
    var t0 = null, mode = null;
    el.addEventListener('touchstart', function (e) { if (e.target.closest('button,a')) return; var p = e.touches[0]; t0 = { x: p.clientX, y: p.clientY }; mode = null; c.rect = el.getBoundingClientRect(); }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!t0) return; var p = e.touches[0], dx = p.clientX - t0.x, dy = p.clientY - t0.y;
      if (!mode) { if (Math.hypot(dx, dy) < 6) return; mode = Math.abs(dx) > Math.abs(dy) * 0.8 ? 'tilt' : 'scroll'; if (mode === 'tilt') { c.on = true; wake(c); } }
      if (mode !== 'tilt') return;
      e.preventDefault();
      c.ty = clamp(dx / c.rect.width * 60, -c.max, c.max); c.tx = clamp(-dy / c.rect.height * 60, -c.max, c.max);
      c.u = clamp((p.clientX - c.rect.left) / c.rect.width, 0, 1); c.v = clamp((p.clientY - c.rect.top) / c.rect.height, 0, 1);
    }, { passive: false });
    var end = function () { t0 = null; if (mode === 'tilt') release(c); mode = null; };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  }
  function setup(el) {
    if (el._setup) return; el._setup = 1;
    if (el.closest('[data-ib-static]')) return;
    if (fine) {
      var c = card(el); if (!c) return;
      el.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; c.rect = el.getBoundingClientRect(); c.on = true; aim(c, e.clientX, e.clientY); wake(c); });
      el.addEventListener('pointermove', function (e) { if (c.on) aim(c, e.clientX, e.clientY); }, { passive: true });
      el.addEventListener('pointerleave', function () { release(c); });
      return;
    }
    if (el.closest('[data-ib-solo]')) { touchTilt(el); return; }
    tapable(el);
  }
  /* 작은 카드: 키보드로도 열 수 있게 */
  function tapable(el) {
    el.classList.add('tk-tap');
    if (el.hasAttribute('tabindex')) return;
    var o = IB._t && IB._t[el.dataset.tid];
    el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', ((o && o.title) || '인증서') + ' 크게 보기');
  }

  /* ---------- 모바일 3D 보기: 목록의 작은 티켓을 누르면 크게 ---------- */
  var focusEl = null, opener = null;
  IB.focus = function (tid) {
    var o = IB._t && IB._t[tid]; if (!o || focusEl) return;
    opener = document.activeElement;
    focusEl = document.createElement('div'); focusEl.className = 'tk-focus'; focusEl.setAttribute('role', 'dialog'); focusEl.setAttribute('aria-modal', 'true'); focusEl.setAttribute('aria-label', o.title + ' 크게 보기');
    focusEl.innerHTML = '<button type="button" class="tk-focus-x" aria-label="닫기">✕</button><div class="tk-focus-in" data-ib-box data-ib-solo>' + IB.ticket(o) +
      '<div class="tk-focus-acts"><button type="button" data-ib-photo>사진 저장</button><button type="button" data-ib-link>링크 공유</button></div></div>';
    document.body.appendChild(focusEl); document.documentElement.classList.add('tk-noscroll');
    var t = focusEl.querySelector('.tk3d'); IB.fit(focusEl); setup(t);
    requestAnimationFrame(function () { focusEl.classList.add('on'); });
    focusEl.addEventListener('click', function (e) { if (e.target === focusEl || e.target.closest('.tk-focus-x')) history.back(); });
    try { history.pushState({ ibFocus: 1 }, ''); } catch (e) {}
    focusEl.querySelector('.tk-focus-x').focus({ preventScroll: true });
  };
  function closeFocus() { if (!focusEl) return; var f = focusEl; focusEl = null; f.classList.remove('on'); document.documentElement.classList.remove('tk-noscroll'); setTimeout(function () { f.remove(); }, 250);
    if (opener && opener.isConnected) { try { opener.focus({ preventScroll: true }); } catch (e) {} } opener = null; }
  addEventListener('popstate', closeFocus);
  addEventListener('keydown', function (e) {
    if (focusEl && e.key === 'Escape') { history.back(); return; }
    /* 크게 보기 안에서만 Tab이 돌게 */
    if (focusEl && e.key === 'Tab') {
      var f = [].filter.call(focusEl.querySelectorAll('button,a[href],[tabindex]:not([tabindex="-1"])'), function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || !focusEl.contains(document.activeElement))) { z.focus(); e.preventDefault(); }
      else if (!e.shiftKey && (document.activeElement === z || !focusEl.contains(document.activeElement))) { a.focus(); e.preventDefault(); }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('tk-tap')) { e.preventDefault(); IB.focus(e.target.dataset.tid); }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.tk-tap'); if (!t || e.target.closest('button,a')) return;
    IB.focus(t.dataset.tid);
  });

  /* 칸이 360px보다 좁으면 티켓 전체를 비율대로 줄임 (3장 나란히, 모바일 작은 카드) */
  var ro = 'ResizeObserver' in window ? new ResizeObserver(function (es) { es.forEach(function (e) { var w = e.contentRect.width, x = e.target.querySelector('.tkx'); if (x && w) x.style.zoom = Math.min(1, w / 360).toFixed(4); }); }) : null;
  IB.fit = function (root) { if (!ro) return; (root || document).querySelectorAll('.tk3d').forEach(function (el) { if (!el._fit) { el._fit = 1; ro.observe(el); } }); };
  IB.tilt = function (root) {
    IB.fit(root);
    if (reduce) { (root || document).querySelectorAll('.tk3d').forEach(function (el) { if (!fine && !el.closest('[data-ib-static],[data-ib-solo]')) tapable(el); }); return; }
    (root || document).querySelectorAll('.tk3d').forEach(setup);
  };
})();
/* 새로 그려진 티켓에 자동으로 기울임 연결 (화면 스크립트를 건드리지 않도록) */
(function () {
  var go = function () { IB.tilt(document); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  var pend = false;
  new MutationObserver(function () { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; go(); }); }).observe(document.documentElement, { childList: true, subtree: true });
})();
/* 상세보기 펼치기/접기 */
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.tk-more-btn'); if (!b) return;
  var t = b.closest('.tk3d'), open = !t.classList.contains('tk-open');
  t.classList.toggle('tk-open', open); b.setAttribute('aria-expanded', open); b.textContent = open ? '접기' : '상세보기';
});
/* 사진 저장 · 링크 공유 버튼 (data-ib-photo / data-ib-link, 가장 가까운 티켓 대상) */
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-ib-photo],[data-ib-link]'); if (!b) return;
  var box = b.closest('[data-ib-box]') || b.parentElement, t = box && box.querySelector('.tk3d'); if (!t) return;
  var o = IB._t && IB._t[t.dataset.tid]; if (!o) return;
  if (b.hasAttribute('data-ib-photo')) {
    if (!IB.snap) return; b.disabled = true; var txt = b.textContent; b.textContent = '저장 중…';
    IB.snap(t, { width: 360, filename: 'ibangmwoya-' + (o.look && o.look.serial || 'ticket'), title: o.title })
      .then(function (r) { if (r === 'saved') IB.toast('사진을 저장했어요'); })
      .catch(function () { IB.toast('이 브라우저에서는 사진 저장이 안 돼요. 화면을 캡처해 주세요.'); })
      .then(function () { b.disabled = false; b.textContent = txt; });
  } else {
    if (!IB.certLink) return;
    // 짧은 주소: IB.shortenLink(긴 주소)가 있으면 1.5초까지 기다렸다가 짧은 주소로, 아니면 긴 주소로
    var long = IB.certLink(o), wait = IB.shortenLink ? Promise.race([IB.shortenLink(long).catch(function () { return long; }), new Promise(function (r) { setTimeout(function () { r(long); }, 1500); })]) : Promise.resolve(long);
    wait.then(function (url) { return IB.shareLink(url, o.title); })
      .then(function (r) { if (r === 'copied') IB.toast('링크를 복사했어요'); })
      .catch(function () { IB.toast('링크를 만들 수 없어요'); });
  }
});

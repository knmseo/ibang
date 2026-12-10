/* 이방뭐야 통계 카드 인포그래픽 (디자인 담당)
   IB.statViz(card) → 카드 앞면에 넣을 작은 그림 HTML. 카드가 이미 가진 숫자만 씀.
   색은 모두 currentColor라 카드 색을 따라감. */
(function () {
  var IB = window.IB = window.IB || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var wrap = function (h, label) { return '<div class="sv" role="img" aria-label="' + esc(label) + '">' + h + '</div>'; };

  // 100% 막대: 강조 구간 + 나머지
  function meter(share, a, b) {
    share = Math.max(0, Math.min(100, +share || 0));
    return '<div class="sv-meter"><i style="--w:' + share.toFixed(1) + '%"></i></div><div class="sv-ends"><span>' + esc(a) + '</span><span>' + esc(b) + '</span></div>';
  }
  // 점 격자: total개 중 on개 채움
  function dots(on, total, cols, size) {
    var s = '', r = size || 3, gap = r * 2 + 2, rows = Math.ceil(total / cols);
    for (var k = 0; k < total; k++) { var x = (k % cols) * gap + r, y = Math.floor(k / cols) * gap + r; s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (k < on ? '' : ' class="off"') + '/>'; }
    return '<svg class="sv-dots" viewBox="0 0 ' + (cols * gap) + ' ' + (rows * gap) + '" preserveAspectRatio="xMinYMin meet">' + s + '</svg>';
  }

  IB.statViz = function (c) {
    switch (c.kind) {
      case 'opening': { // 1년 365칸 중 지난 날
        var d = Math.min(365, c.dplus || 0);
        return wrap(dots(d, 365, 37, 3.2) + '<div class="sv-ends"><span>1월 1일</span><span>' + d + ' / 365일</span></div>', '1년 365일 중 ' + d + '일');
      }
      case 'peakPeriod': return wrap(meter(c.share, c.label + ' ' + Math.round(c.share) + '%', '나머지 ' + Math.round(100 - c.share) + '%'), '전체 글자 수 중 ' + c.label + ' 비중');
      case 'photoDay': return wrap(meter(c.share, c.label + ' ' + Math.round(c.share) + '%', '나머지'), '전체 사진 중 그날 비중');
      case 'english': return wrap(meter(c.share, esc(c.name) + ' ' + Math.round(c.share) + '%', '나머지'), '전체 영문자 중 비중');
      case 'total': { // 사람 수 만큼 말풍선, 1칸 = 100개
        var per = c.total >= 20000 ? 500 : c.total >= 5000 ? 200 : 50, n = Math.min(120, Math.ceil(c.total / per));
        return wrap(dots(n, Math.max(n, 40), 20, 4) + '<div class="sv-ends"><span>● 1개 = 말풍선 ' + per + '개</span><span>' + c.people + '명</span></div>', '말풍선 ' + fmt(c.total) + '개');
      }
      case 'chars': { // 원고지 더미
        var pages = c.pages || 0, stack = Math.min(14, Math.max(3, Math.round(Math.log2(pages + 1) * 1.6))), s = '';
        for (var k = 0; k < stack; k++) s += '<rect x="' + (12 + (k % 2) * 3) + '" y="' + (86 - k * 6) + '" width="84" height="22" rx="2"/>';
        var h = (pages * 0.1 / 10).toFixed(1); // 원고지 1장 0.1mm 가정
        return wrap('<div class="sv-row"><svg class="sv-pages" viewBox="0 0 110 112">' + s + '<path d="M18 ' + (92 - (stack - 1) * 6) + 'h72M18 ' + (98 - (stack - 1) * 6) + 'h72" class="line"/></svg><div class="sv-note"><b>' + fmt(pages) + '장</b>을 쌓으면<br>약 ' + h + 'cm<br><small>원고지 1장 0.1mm 가정</small></div></div>', '원고지 ' + fmt(pages) + '장');
      }
      case 'laugh': { // 웃음 줄자 vs 랜드마크
        var m = c.meters || 0, marks = [['버스', 12], ['수영장', 50], ['축구장', 105], ['남산타워', 236], ['63빌딩', 250], ['에펠탑', 330], ['롯데타워', 555]];
        var max = Math.max(m, 60) * 1.15, near = marks.filter(function (x) { return x[1] < max; }).slice(-3);
        return wrap('<div class="sv-ruler"><i style="--w:' + (m / max * 100).toFixed(1) + '%"></i>' + near.map(function (x) { return '<span style="left:' + (x[1] / max * 100).toFixed(1) + '%"><b></b>' + x[0] + '</span>'; }).join('') + '</div>', '웃음 길이 ' + m.toFixed(1) + 'm');
      }
      case 'photos': { // 폴라로이드 더미
        var n2 = Math.min(5, Math.max(2, Math.ceil(Math.log10((c.total || 1) + 1) * 2))), s2 = '';
        for (var j = 0; j < n2; j++) s2 += '<g transform="translate(' + (16 + j * 34) + ' ' + (20 + (j % 2) * 8) + ') rotate(' + ((j % 2 ? 7 : -6) + j) + ')"><rect width="58" height="66" rx="3" class="pol"/><rect x="5" y="5" width="48" height="44" class="pic"/></g>';
        return wrap('<svg class="sv-pol" viewBox="0 0 230 110">' + s2 + '</svg>', '사진 ' + fmt(c.total) + '장');
      }
      case 'burst': { // 10분 시계: 1분 1칸, 메시지 점
        var cnt = c.count || 0, per2 = cnt / 10, s3 = '';
        for (var t = 0; t < 10; t++) { var a = (t / 10) * Math.PI * 2 - Math.PI / 2, x1 = 55 + Math.cos(a) * 44, y1 = 55 + Math.sin(a) * 44; s3 += '<circle cx="' + x1.toFixed(1) + '" cy="' + y1.toFixed(1) + '" r="' + (3 + Math.min(8, per2 * 0.9)).toFixed(1) + '"/>'; }
        return wrap('<div class="sv-row"><svg class="sv-clock" viewBox="0 0 110 110"><circle cx="55" cy="55" r="44" class="ring"/>' + s3 + '<path d="M55 55V22M55 55l16 9" class="hand"/></svg><div class="sv-note">10분 동안<br><b>1분에 ' + per2.toFixed(1) + '개</b><br><small>평균 속도</small></div></div>', '10분 동안 ' + cnt + '개');
      }
      case 'drip': { // 반응한 사람 수만큼 웃는 얼굴
        var k2 = Math.min(12, c.count || 0), f = '';
        for (var q = 0; q < k2; q++) f += '<span class="sv-face" style="animation-delay:' + (q * 0.08) + 's">ㅋ</span>';
        return wrap('<div class="sv-faces">' + f + '</div><div class="sv-ends"><span>2분 안에 웃은 사람</span><span>' + c.count + '명</span></div>', c.count + '명 반응');
      }
      case 'continuous': case 'silence': { // 시간 막대 (24시간 기준 눈금)
        var min = c.minutes || 0, days = min / 1440, scale = days > 2 ? Math.ceil(days / 7) * 7 * 1440 : days > 0.5 ? 2880 : 1440;
        var w = Math.min(100, min / scale * 100), lab = scale >= 10080 ? (scale / 10080) + '주' : (scale / 1440) + '일';
        return wrap('<div class="sv-time"><i style="--w:' + w.toFixed(1) + '%"></i></div><div class="sv-ends"><span>0</span><span>' + lab + '</span></div>', '시간 길이');
      }
      case 'longest': case 'median': { // 말풍선 길이 (글자 수만큼 늘어남)
        var v = c.kind === 'longest' ? c.v : c.median, wv = Math.max(14, Math.min(100, v / (c.kind === 'longest' ? 300 : 40) * 100));
        return wrap('<div class="sv-bubble" style="--w:' + wv.toFixed(0) + '%"><span></span></div><div class="sv-ends"><span>0자</span><span>' + (c.kind === 'longest' ? 300 : 40) + '자</span></div>', v + '자');
      }
      case 'echo': case 'word': case 'linker': case 'domain': case 'tagged': { // 횟수 아이콘 줄
        var cnt2 = Math.min(30, c.count || 0), glyph = c.kind === 'tagged' ? '@' : c.kind === 'echo' ? '“' : c.kind === 'word' ? '가' : '↗', g = '';
        for (var z = 0; z < cnt2; z++) g += '<span>' + glyph + '</span>';
        return wrap('<div class="sv-tally">' + g + (c.count > 30 ? '<em>+' + fmt(c.count - 30) + '</em>' : '') + '</div>', fmt(c.count) + '회');
      }
      case 'percentile': return wrap(meter(100 - c.topPercent, '하위', '상위 ' + Math.round(c.topPercent) + '%'), '상위 ' + c.topPercent + '%');
      default: return '';
    }
  };
})();

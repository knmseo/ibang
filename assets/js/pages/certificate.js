(async function () {
  document.getElementById('brand').innerHTML = IB.mark() + '이방뭐야';
  var hash = IB.isShortHash(location.hash) ? await IB.resolveShortLink(location.hash).catch(() => '') : location.hash;
  /* 통계 공유 링크는 통계 페이지에서 엶 */
  if (IB.isStatsHash && IB.isStatsHash(hash)) { location.replace('stats.html' + hash); return; }
  var main = document.getElementById('main');
  /* 팩 링크: 방 전체 인증서를 한 화면에 */
  if (IB.isPackHash(hash)) {
    var pk = await IB.readPackLink(hash);
    if (!pk || !(pk.cards.length || (pk.personal && pk.personal.length))) { main.innerHTML = '<div class="empty">인증서 링크가 올바르지 않아요.<br><br><a href="./">이방뭐야에서 내 인증서 받기 →</a></div>'; return; }
    document.body.classList.add('is-pack');
    document.title = (pk.title || IB.t('인증서 팩')) + ' · ' + IB.t('이방뭐야');
    document.getElementById('kicker').textContent = IB.t('인증서 팩 · {n}장', { n: pk.cards.length + (pk.personal ? pk.personal.length : 0) });
    document.getElementById('headline').textContent = pk.title || IB.t('우리 방 인증서');
    document.querySelector('.cert-grid').outerHTML = '<div class="pack-grid" id="packGrid"' + (pk.cards.length ? '' : ' hidden') + '>' /* 예전 링크의 최고의 순간 카드만 여기에 */ + pk.cards.map(function (c) {
      return '<div class="it" data-ib-box>' + IB.ticket(c) + '<div class="acts acts-s"><button type="button" data-ib-photo>사진 저장</button></div></div>';
    }).join('') + '</div>';
    /* 우리 방 칭호: 이름 고르기 없이 모든 사람의 칭호를 보여 줌 (Hans 12-21) */
    if (pk.personal.length) {
      var me = document.createElement('section'); me.className = 'pk-me'; me.id = 'packMe';
      me.innerHTML = '<h2>' + IB.t('우리 방 칭호') + '</h2><div class="pack-grid" id="packMine">' + pk.personal.map(function (c) { return '<div class="it" data-ib-box>' + IB.ticket(c) + '<div class="acts acts-s"><button type="button" data-ib-photo>사진 저장</button></div></div>'; }).join('') + '</div>';
      document.getElementById('packGrid').after(me);
    }
    var acts = document.getElementById('acts'); acts.querySelector('[data-ib-photo]').remove(); acts.classList.add('acts-pack');
    acts.querySelector('[data-ib-link]').textContent = IB.t('팩 링크 공유');
    document.getElementById('packGrid').after(acts);
    IB.packLinkFor = function () { return location.href; };
    /* 공유받은 방: 방 이름 → 칭호 다음은 세부 수치 (Hans 12-24) */
    var back = null; try { back = sessionStorage.getItem('ibang-shared-stats'); } catch (e) {}
    if (back && /^\/[^?#]*stats\.html\?feed=1#/.test(back)) { var nx = document.createElement('a'); nx.className = 'pk-next'; nx.href = back; nx.textContent = IB.t('세부 수치 보기 →'); acts.after(nx); }
    return;
  }
  var o = IB.readCertLink(hash);
  if (!o) {
    main.innerHTML = '<div class="empty">인증서 링크가 올바르지 않아요.<br><br><a href="./">이방뭐야에서 내 인증서 받기 →</a></div>';
    return;
  }
  document.title = IB.tc(o.title) + ' · ' + o.name + ' · ' + IB.t('이방뭐야');
  document.getElementById('kicker').textContent = IB.t('{issuer} 발급', { issuer: IB.tc(o.issuer) });
  document.getElementById('headline').textContent = IB.t('{name}의 {title}', { name: o.name, title: IB.tc(o.title) });
  var stage = document.getElementById('stage');
  stage.setAttribute('data-ib-box', ''); stage.setAttribute('data-ib-solo', '');
  stage.innerHTML = IB.ticket(o);
  stage.appendChild(document.getElementById('acts'));
  // 수치 · 사유 · 그래프는 카드 옆 정보판에 (링크에 담긴 숫자만 씀)
  var info = document.getElementById('info'); info.innerHTML = IB.ticketInfo(o); IB.infoPlay(info);
})();

(async function(){
  const E = window.Engine, TD = window.TD, esc = IB.esc;
  document.getElementById('brand').innerHTML = IB.mark() + '이방뭐야';
  const st = { room: IB.room() };
  /* 두 화면: main = 시상식 → 최고의 순간(팩) → '다음' / me = 이름 고르기 오버레이 → 내 칭호 (Hans 12-21) */
  const VIEW = new URLSearchParams(location.search).get('view') === 'me' ? 'me' : 'main';
  document.body.classList.toggle('me-view', VIEW === 'me');
  let pool = 'test', R = null, roomCard = null, issuedAll = null, roomCert = null, moments = [], personal = [], awardCards = [], titleCards = {}, fewMoments = false, activePerson = null, privateQuotes = null, privateCitations = null;
  async function exec() {
    if (st.room === 'upload') {
      const row = await IB.readSession();
      if (!row.snapshot) { showRecovery('아직 인증서 심사가 완료되지 않았습니다.', 'stats.html?room=upload', '통계에서 심사 다시 시작'); return false; }
      if (row.snapshot.version !== E.SNAPSHOT_VERSION || !row.snapshot.result) { showRecovery('저장된 분석 버전이 맞지 않습니다. 대화 파일을 다시 올려 주세요.'); return false; }
      pool = IB.issuancePool(st.room, row.pool);
      R = row.snapshot.result; roomCard = (row.snapshot.cards || []).find(c => c.kind === 'roomName') || null;
      // 인용은 이 기기의 분석 세션에만 있음 (24시간 뒤 함께 지워짐)
      privateQuotes = row.local?.quotes || null;
      privateCitations = row.local?.citations || null;
    } else {
      pool = 'test';
      const chat = E.gen(E.ROOMS[st.room] || E.ROOMS.group);
      await IB.withIssuanceDB(pool, ledger => {
        const computed = E.compute(chat);
        R = E.runRecap(chat, TD, ledger, { computed, deadline: performance.now() + 9000, withQuotes: true });
        roomCard = E.statsCards(chat, computed).find(c => c.kind === 'roomName') || null;
        privateQuotes = R.quotes; privateCitations = R.citations;
        if (!IB.saveDB(ledger, pool)) throw Error('발급 기록을 저장할 수 없습니다.');
      });
    }
    activePerson = null;
    return true;
  }
  function inlineTicket(x, name) {
    const m = x.main, rid = m ? m.s.id : x.rid || '';
    const doc = m ? { title: m.s.name, type: m.s.type, issuer: x.issuer, stats: m.stats, copy: m.s.copy } : { title: x.title, type: x.type, issuer: x.issuer, stats: x.stats, copy: x.copy };
    // 상세보기: 판단 기준 · 통계 · 기기 안에서만 보이는 인용과 수여 사유
    const criterion = m ? (m.s.crit || '발급 기준') : (x.reason || '기본 발급');
    const detail = { crit: m?.s.category ? m.s.category + ' · ' + criterion : criterion, score: m && Number.isFinite(m.score) ? m.score : null, stats: doc.stats.map(([k, v]) => [k, E.fmt(v)]), est: m?.it?.est || '' };
    const quoteKey = rid + '/' + (m?.target ?? activePerson?.i);
    if (rid === 'C00') detail.privateTitle = name + '의 대화 참여 인증서';
    if (privateQuotes?.[quoteKey]?.length) detail.quotes = privateQuotes[quoteKey];
    const why = privateCitations?.[quoteKey]; if (Array.isArray(why)) { detail.report = why.filter(r => r.h !== '이름'); const own = why.find(r => r.h === '이름'); if (own) detail.privateTitle = own.t; } else if (why) detail.privateCopy = why;
    if (m?.s.sceneType) { detail.sceneType = m.s.sceneType; detail.steps = m.s.steps; if (m.s.viz) detail.viz = m.s.viz; if (m.s.fact) detail.fact = m.s.fact; if (m.s.carry) detail.carry = m.s.carry; }
    const room = R.chat.room && R.chat.room.name !== name ? R.chat.room.name : '';
    return '<div class="it" data-ib-box>' + IB.ticket({ look: x.look, type: doc.type, issuer: doc.issuer, title: doc.title, name, room, rid, copy: doc.copy, sub: m?.s.sub || x.sub || '', carry: m?.s.carry || '', detail, shareCopy: m?.s.shareCopy,
      titleFirst: true, stats: (doc.stats || []).map(s => [s[0], E.fmt(s[1])]) }) +
      '<div class="r"><button type="button" data-ib-photo>사진 저장</button><button type="button" data-ib-link>링크 공유</button></div></div>';
  }
  function renderTop() {
    const B = document.getElementById('battle');
    if (R.battle) {
      const b = R.battle, n = R.chat.people, bIn = document.getElementById('battleIn'), bKey = [n[0], n[1], b.sa, b.sb, b.combo, R.fp].join('|');
      if (bIn.dataset.key !== bKey) { bIn.dataset.key = bKey; IB.battle(bIn, b, n, { msgs: R.people.map(p => p.msgs) }); }
      B.hidden = false;
    } else B.hidden = true;
  }
  /* 새 흐름: 팩 = 톡방 이름 + 통계적으로 뽑은 최고의 순간(방 전체 3–5장). 그 아래 '나는 누구?'에서 내 인증서 한 장 */
  async function issueAll() {
    const result = R, scope = pool;
    const out = await IB.withIssuanceDB(scope, ledger => {
      if (result !== R) return null;
      const m = E.issueMoments(result, TD, ledger);
      const room = E.issueRoom(result, TD, ledger, roomCard);
      const aw = E.issueAwards(result, TD, ledger, privateQuotes && privateQuotes._awards);
      if (!IB.saveDB(ledger, scope)) throw Error('발급 기록을 저장할 수 없습니다.');
      return { m, room, aw };
    });
    if (!out || result !== R) return;
    issuedAll = out.m.people; moments = out.m.moments; personal = out.m.personal; fewMoments = out.m.few; roomCert = out.room;
    awardCards = out.aw.awards; titleCards = out.aw.titles;
    /* 칭호가 있는 사람만 고를 수 있음 (메시지 1개 이상) */
    personal = R.people.map((p, i) => titleCards[i] ? { i, name: p.name, card: titleCards[i], person: personFor(i) } : null).filter(Boolean);
  }
  const personFor = i => issuedAll.find(p => p.i === i) || null;
  function ticketFor(x, name, person) { activePerson = person; const h = inlineTicket(x, name); activePerson = null; return h; }
  function renderPerson() {
    for (const id of ['awards', 'diagnoses', 'personalExtras']) { document.getElementById(id).replaceChildren(); document.getElementById(id).closest('section').hidden = true; }
    /* 1. 시상식: 카드가 아니라 한 장씩 전체 화면(award-show.js). 처음 한 번 자동으로, 아래에서 다시 보기 */
    const show = IB.awardShow({ awards: R.awards || {}, text: privateQuotes && privateQuotes._awards, people: R.chat.people });
    const awEl = document.getElementById('awards');
    awEl.className = 'aw-replay';
    awEl.innerHTML = show.list.map((p, k) => '<button type="button" class="aw-chip" data-aw="' + k + '">' + esc(p.title) + '<small>' + esc(p.who) + '</small></button>').join('');
    awEl.onclick = ev => { const b = ev.target.closest('[data-aw]'); if (b) show.open(null, Number(b.dataset.aw)); };
    awEl.closest('section').hidden = !show.count;
    awardShow = show;
    document.querySelector('header h1').textContent = moments.length || roomCert || awardCards.length ? '인증서 발급 완료' : '인증서를 준비하고 있어요.';
    const parts = [];
    /* 톡방 이름 카드는 팩에서 뺌 (Hans): 이름은 통계 첫 화면과 팩 겉면에만 */
    for (const it of moments) parts.push(ticketFor(it.x, it.name, personFor(it.i)));
    window.IB_PACK_NAME = roomCert ? roomCert.title : (R.chat.room && R.chat.room.name || '');
    document.getElementById('repLbl').textContent = '통계적으로 뽑은 2026 최고의 순간';
    document.getElementById('repWhy').textContent = fewMoments ? '대화가 길수록 더 좋은 순간이 나와요' : '';
    const rep = document.getElementById('rep'); rep.classList.add('all');
    /* 칭호 화면에서는 팩을 다시 열지 않게 최고의 순간을 그리지 않음 */
    rep.innerHTML = VIEW === 'me' ? '' : parts.join('');
    rep.closest('section').hidden = VIEW === 'me' || !parts.length;
    document.getElementById('me').hidden = VIEW !== 'me' || !personal.length;
    document.getElementById('nextMe').hidden = VIEW === 'me' || !personal.length;
    document.getElementById('nextMeLink').href = '?room=' + encodeURIComponent(st.room) + '&view=me';
    document.getElementById('meBack').href = '?room=' + encodeURIComponent(st.room);
    if (VIEW === 'me') document.querySelector('header h1').textContent = '나의 2026 칭호';
    document.getElementById('packShare').hidden = !(parts.length || personal.length);
    if (VIEW === 'me') renderMine();
  }
  /* 우리 방 칭호: 모든 사람의 칭호를 메시지 많은 순으로 (이름 고르기 없음, Hans 12-21) */
  function renderMine() {
    const list = personal.slice().sort((a, b) => (R.people[b.i].msgs || 0) - (R.people[a.i].msgs || 0));
    document.getElementById('mine').innerHTML = list.map(x => ticketFor(x.card, x.name, x.person)).join('');
  }
  let awardsPlayed = false, awardShow = null;
  /* 팩 전체 링크: 방 이름 + 최고의 순간 + 모든 사람의 인증서 (같은 카드는 한 번) */
  IB.packLinkFor = function () {
    const seen = new Set(), cards = [];
    const add = (x, name, person) => {
      if (!x || seen.has(x)) return; seen.add(x);
      const host = document.createElement('div'); host.innerHTML = ticketFor(x, name, person);
      const t = host.querySelector('.tk3d'), o = t && IB._t[t.dataset.tid]; if (o) cards.push(o);
    };
    for (const it of moments) add(it.x, it.name, personFor(it.i));
    /* 개인 인증서는 따로: 링크를 받은 사람이 자기 이름을 골라야 보임 */
    const mine = personal.map(x => { const host = document.createElement('div'); host.innerHTML = ticketFor(x.card, x.name, x.person); const t = host.querySelector('.tk3d'); return t && IB._t[t.dataset.tid]; }).filter(Boolean);
    return IB.packLink(cards, roomCert ? roomCert.title : '', mine);
  };
  document.getElementById('packLink').addEventListener('click', ev => {
    const b = ev.currentTarget; b.disabled = true;
    IB.sharePack().then(r => { if (r === 'copied') IB.toast('링크를 복사했어요'); }).catch(() => IB.toast('링크를 만들 수 없어요')).then(() => { b.disabled = false; });
  });
  function renderAll() {
    history.replaceState(null, '', '?room=' + st.room + (VIEW === 'me' ? '&view=me' : ''));
    renderTop(); renderPerson();
  }
  function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.style.display = 'block'; }
  // Explicit recovery: never bounce back to stats without user action.
  function showRecovery(msg, url = 'index.html', label = '대화 다시 올리기') {
    R = null; toast(msg);
    const t = document.getElementById('toast'), link = document.createElement('a');
    link.href = url; link.textContent = label; link.style.color = 'inherit'; link.style.display = 'block'; t.appendChild(link);
    document.querySelector('header h1').textContent = '인증서를 불러올 수 없어요';
    document.querySelector('main').hidden = true; document.getElementById('battle').hidden = true;
  }
  function playAwards() { if (awardsPlayed || !awardShow || !awardShow.count) return; awardsPlayed = true; awardShow.open(); }
  try { if (await exec()) { await issueAll(); renderAll(); if (VIEW !== 'me') playAwards(); } } catch (e) { showRecovery(e.message || '분석 결과를 불러올 수 없습니다.'); }
})();

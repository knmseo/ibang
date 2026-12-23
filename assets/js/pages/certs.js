(async function(){
  const E = window.Engine, TD = window.TD, esc = IB.esc;
  document.getElementById('brand').innerHTML = IB.mark() + '이방뭐야';
  const st = { room: IB.room(), aw: /[?&]aw=1(&|$)/.test(location.search) }; /* aw=1: 단계 막대에서 '시상식'을 눌러 옴 */
  /* 흐름(Hans 12-22): 방 이름 → 통계(끝에 최고의 순간) → 여기: 시상식(전체 화면) → 사람별 칭호. 예전 ?view=me 주소도 같은 화면 */
  document.body.classList.add('me-view');
  if (st.room === 'upload' && window.ibTrack) ibTrack('certs_open');
  let pool = 'test', R = null, roomCard = null, issuedAll = null, roomCert = null, personal = [], awardCards = [], titleCards = {}, activePerson = null, privateQuotes = null, privateCitations = null, statsCards = [];
  async function exec() {
    if (st.room === 'upload') {
      const row = await IB.readSession();
      if (!row.snapshot) { showRecovery('아직 인증서 심사가 완료되지 않았습니다.', 'stats.html?room=upload', '통계에서 심사 다시 시작'); return false; }
      if (row.snapshot.version !== E.SNAPSHOT_VERSION || !row.snapshot.result) { showRecovery('저장된 분석 버전이 맞지 않습니다. 대화 파일을 다시 올려 주세요.'); return false; }
      pool = IB.issuancePool(st.room, row.pool);
      R = row.snapshot.result; statsCards = row.snapshot.cards || []; roomCard = statsCards.find(c => c.kind === 'roomName') || null;
      // 인용은 이 기기의 분석 세션에만 있음 (24시간 뒤 함께 지워짐)
      privateQuotes = row.local?.quotes || null;
      privateCitations = row.local?.citations || null;
    } else {
      pool = 'test';
      const chat = E.gen(E.ROOMS[st.room] || E.ROOMS.group);
      await IB.withIssuanceDB(pool, ledger => {
        const computed = E.compute(chat);
        R = E.runRecap(chat, TD, ledger, { computed, deadline: performance.now() + 9000, withQuotes: true });
        statsCards = E.statsCards(chat, computed); roomCard = statsCards.find(c => c.kind === 'roomName') || null;
        privateQuotes = R.quotes; privateCitations = R.citations;
        if (!IB.saveDB(ledger, pool)) throw Error('발급 기록을 저장할 수 없습니다.');
      });
    }
    activePerson = null;
    return true;
  }
  const inlineTicket = (x, name, plain) => IB.issuedTicket(x, name, { R, quotes: privateQuotes, citations: privateCitations, person: activePerson, plain });
  function renderTop() {
    const B = document.getElementById('battle');
    if (R.battle) {
      const b = R.battle, n = R.chat.people, bIn = document.getElementById('battleIn'), bKey = [n[0], n[1], b.sa, b.sb, b.combo, R.fp].join('|');
      if (bIn.dataset.key !== bKey) { bIn.dataset.key = bKey; IB.battle(bIn, b, n, { msgs: R.people.map(p => p.msgs) }); }
      B.hidden = false;
    } else B.hidden = true;
  }
  /* 흐름: 시상식 → 모든 사람의 칭호. 최고의 순간은 뺌(Hans 12-23) */
  async function issueAll() {
    const result = R, scope = pool;
    const out = await IB.withIssuanceDB(scope, ledger => {
      if (result !== R) return null;
      const m = E.issuePeople(result, TD, ledger);
      const room = E.issueRoom(result, TD, ledger, roomCard);
      const aw = E.issueAwards(result, TD, ledger, privateQuotes && privateQuotes._awards);
      if (!IB.saveDB(ledger, scope)) throw Error('발급 기록을 저장할 수 없습니다.');
      return { m, room, aw };
    });
    if (!out || result !== R) return;
    issuedAll = out.m.people; roomCert = out.room;
    awardCards = out.aw.awards; titleCards = out.aw.titles;
    /* 칭호가 있는 사람만 고를 수 있음 (메시지 1개 이상) */
    /* 칭호 상세보기 인용: 칭호의 근거가 된 본인 말 (기기 안 인용, Hans 12-24) */
    const tq = privateQuotes && privateQuotes._awards && privateQuotes._awards.titles;
    if (tq) for (const [i, t] of Object.entries(tq)) if (t && t.quotes && t.quotes.length) privateQuotes['TT/' + i] = t.quotes;
    personal = R.people.map((p, i) => titleCards[i] ? { i, name: p.name, card: titleCards[i], person: personFor(i) } : null).filter(Boolean);
  }
  const personFor = i => issuedAll.find(p => p.i === i) || null;
  function ticketFor(x, name, person, plain) { activePerson = person; const h = inlineTicket(x, name, plain); activePerson = null; return h; }
  function renderPerson() {
    for (const id of ['awards', 'diagnoses', 'personalExtras']) { document.getElementById(id).replaceChildren(); document.getElementById(id).closest('section').hidden = true; }
    /* 1. 시상식: 카드가 아니라 한 장씩 전체 화면(award-show.js). 처음 한 번 자동으로, 아래에서 다시 보기 */
    const show = IB.awardShow({ awards: R.awards || {}, text: privateQuotes && privateQuotes._awards, people: R.chat.people, lastLabel: '세부 수치 보기' });
    const awEl = document.getElementById('awards');
    awEl.className = 'aw-replay';
    awEl.innerHTML = show.list.map((p, k) => '<button type="button" class="aw-chip" data-aw="' + k + '">' + esc(p.title) + '<small>' + esc(p.who) + '</small></button>').join('');
    awEl.onclick = ev => { const b = ev.target.closest('[data-aw]'); if (b) show.open(null, Number(b.dataset.aw)); };
    awEl.closest('section').hidden = !show.count;
    awardShow = show;
    document.querySelector('header h1').textContent = roomCert || awardCards.length ? '인증서 발급 완료' : '인증서를 준비하고 있어요.';
    window.IB_PACK_NAME = roomCert ? roomCert.title : (R.chat.room && R.chat.room.name || '');
    document.getElementById('me').hidden = !personal.length;
    document.querySelector('header h1').textContent = '우리 방 칭호';
    document.getElementById('packShare').hidden = !personal.length;
    renderMine();
  }
  /* 우리 방 칭호: 모든 사람의 칭호를 메시지 많은 순으로 (이름 고르기 없음, Hans 12-21) */
  function renderMine() {
    const list = personal.slice().sort((a, b) => (R.people[b.i].msgs || 0) - (R.people[a.i].msgs || 0));
    /* 사람마다 덮개를 눌러 한 장씩 열기 (Hans 12-22). 카드 앞면은 칭호와 이름만 */
    document.getElementById('mine').innerHTML = list.map((x, k) =>
      '<div class="rv" style="--k:' + k + '"><span class="rv-cover" aria-hidden="true">' +
      '<span class="rv-k">2026 칭호</span><b class="rv-n">' + esc(x.name) + '</b></span>' +
      '<div class="rv-card" inert>' + ticketFor(x.card, x.name, x.person, true) + '</div></div>').join('');
    document.getElementById('revealAll').hidden = true;
    /* 누르지 않아도 한 사람씩 차례로 열림 (Hans 12-23). 다 열리면 오른쪽 아래 '다음 · 시상식' */
    const rvs = [...document.querySelectorAll('#mine .rv')], quick = matchMedia('(prefers-reduced-motion: reduce)').matches; /* 다시 열어도 차례로 공개 (흐름 그대로) */
    rvs.forEach((rv, k) => quick ? reveal(rv, true) : setTimeout(() => reveal(rv), 500 + k * 450));
    showNext(); /* 다음 버튼은 처음부터 (Hans 12-24) */
  }
  /* 덮개를 열기 전에는 아래 카드가 Tab · 화면 읽기에 나오지 않음(inert, 점검 A-02). 열면 풀고 초점을 카드로 */
  function reveal(rv, quiet) {
    if (!rv || rv.classList.contains('open')) return;
    rv.classList.add('open');
    const cov = rv.querySelector('.rv-cover'), card = rv.querySelector('.rv-card'), hadFocus = document.activeElement === cov;
    cov.setAttribute('aria-hidden', 'true'); cov.tabIndex = -1; card.inert = false;
    if (hadFocus) { const f = card.querySelector('[data-ib-box],button,a[href],[tabindex]:not([tabindex="-1"])'); if (f) { if (!f.hasAttribute('tabindex') && !/^(BUTTON|A)$/.test(f.tagName)) f.tabIndex = -1; f.focus({ preventScroll: true }); } }
    const open = [...document.querySelectorAll('#mine .rv')].map((x, k) => x.classList.contains('open') ? k : -1).filter(k => k >= 0); seenSet({ open });
    if (!quiet && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      /* 색종이: 카드 가운데에서 사방으로 */
      const box = document.createElement('i'); box.className = 'rv-burst'; box.setAttribute('aria-hidden', 'true');
      for (let j = 0; j < 18; j++) { const p = document.createElement('i'), a = j / 18 * Math.PI * 2 + Math.random() * .3, d = 90 + Math.random() * 90; p.style.cssText = '--x:' + Math.round(Math.cos(a) * d) + 'px;--y:' + Math.round(Math.sin(a) * d) + 'px;--h:' + (j * 47 % 360) + ';--r:' + Math.round(Math.random() * 360) + 'deg'; box.appendChild(p); }
      rv.appendChild(box); setTimeout(() => box.remove(), 1200);
    }
    document.getElementById('revealAll').hidden = true; /* 저절로 열리므로 '모두 열기'는 없음 */
  }
  document.getElementById('mine').addEventListener('click', ev => { const c = ev.target.closest('.rv-cover'); if (c) reveal(c.closest('.rv')); });
  document.getElementById('revealAll').addEventListener('click', () => {
    [...document.querySelectorAll('#mine .rv:not(.open)')].forEach((rv, k) => setTimeout(() => reveal(rv), k * 220));
  });
  /* 이 탭의 칭호 화면 상태(시상식을 봤는지 · 열어 둔 칭호). 세션이 바뀌면 처음부터 */
  const seenKey = 'ibang-certs:' + st.room + ':' + (IB.sessionId ? IB.sessionId() || '' : '');
  function seenGet() { try { return JSON.parse(sessionStorage.getItem(seenKey) || '{}') || {}; } catch (e) { return {}; } }
  function seenSet(v) { try { sessionStorage.setItem(seenKey, JSON.stringify(Object.assign(seenGet(), v))); } catch (e) {} }
  let awardsPlayed = !!seenGet().aw, awardShow = null;
  /* 팩 전체 링크: 방 이름 + 모든 사람의 칭호 */
  IB.packLinkFor = function () {
    const seen = new Set(), cards = [];
    const add = (x, name, person) => {
      if (!x || seen.has(x)) return; seen.add(x);
      const host = document.createElement('div'); host.innerHTML = ticketFor(x, name, person);
      const t = host.querySelector('.tk3d'), o = t && IB._t[t.dataset.tid]; if (o) cards.push(o);
    };
    /* 개인 인증서는 따로: 링크를 받은 사람이 자기 이름을 골라야 보임 */
    const mine = personal.map(x => { const host = document.createElement('div'); host.innerHTML = ticketFor(x.card, x.name, x.person, true); const t = host.querySelector('.tk3d'); return t && IB._t[t.dataset.tid]; }).filter(Boolean);
    /* 공유 링크는 통계 페이지로 (Hans 12-22): 통계 카드 + 이 팩. 압축을 못 하는 브라우저면 예전 팩 링크 */
    const title = roomCert ? roomCert.title : '';
    return IB.statsLink(statsCards, title, IB.packArray(cards, title, mine)).catch(() => IB.packLink(cards, title, mine));
  };
  document.getElementById('packLink').addEventListener('click', ev => {
    const b = ev.currentTarget; b.disabled = true;
    IB.sharePack().then(r => { if (r === 'copied') IB.toast('링크를 복사했어요'); }).catch(e => IB.toast(IB.shareFailText(e))).then(() => { b.disabled = false; });
  });
  function renderAll() {
    history.replaceState(null, '', '?room=' + st.room);
    renderTop(); renderPerson(); flow();
    if (st.aw && awardShow && awardShow.count) openAwards();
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
  function playAwards() {} /* 시상식은 칭호를 다 본 뒤 버튼으로 (Hans 12-23) */
  /* 흐름: 방 이름 → 칭호 → 시상식 → 세부 수치(stats.html?feed=1) */
  /* 시상식을 닫은 바로 그 순간 칭호 화면이 비치지 않게 화면을 가리고 넘어감 */
  addEventListener('pageshow', () => document.documentElement.classList.remove('leaving')); /* 뒤로 오면 다시 보이게 */
  const toStats = pg2 => { document.documentElement.classList.add('leaving'); location.assign('stats.html?room=' + st.room + '&feed=1' + (pg2 === true ? '&pg=2' : '')); };
  /* 단계 막대 (Hans 12-24): 방 이름 > 칭호 > 시상식 > 통계. 이 페이지에서는 칭호 · 시상식을 페이지 안에서 바꿈 */
  let bar = null, awBar = null;
  const goStep = k => { if (k === 1) { if (awardShow) awardShow.hide(); bar.set(1); return true; } if (k === 2) { if (awardShow && awardShow.count) { openAwards(); return true; } return false; } if (k >= 3) { toStats(k === 4); return true; } return false; };
  function flow() {
    if (bar || !IB.flowBar) return;
    bar = IB.flowBar(1, st.room, { noRoom: !roomCard, go: goStep });
    const nav = document.querySelector('header .tnav'); (nav ? nav.parentNode : document.body).insertBefore(bar, nav ? nav.nextSibling : null);
  }
  function openAwards() {
    seenSet({ aw: 1 }); awardShow.open(toStats); bar && bar.set(2);
    const ov = document.getElementById('awShow');
    awBar = IB.flowBar(2, st.room, { noRoom: !roomCard, go: goStep }); awBar.classList.add('in-aw');
    ov.insertBefore(awBar, ov.firstChild);
  }
  function showNext() {
    let b = document.getElementById('flowGo');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'flowGo'; b.className = 'flow-go'; document.body.appendChild(b); }
    const has = awardShow && awardShow.count;
    b.textContent = has ? '다음 · 시상식 →' : '다음 · 세부 수치 →';
    b.onclick = () => { if (has) openAwards(); else toStats(); };
    requestAnimationFrame(() => b.classList.add('on'));
  }
  try { if (await exec()) { await issueAll(); renderAll(); playAwards(); } } catch (e) { showRecovery(e.message || '분석 결과를 불러올 수 없습니다.'); }
  document.documentElement.classList.remove('aw-wait'); /* certs.html 머리의 가림막: 시상식이 열린 뒤(또는 없으면 바로) 풂 */
})();

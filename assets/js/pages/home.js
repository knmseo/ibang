document.querySelector('.hd .brand').innerHTML = IB.mark() + '<span>이방뭐야</span>';
/* 히어로: 샘플 단톡방(야식 원정대)의 실제 통계 카드 (Hans 12-22, 예전엔 인증서 카드 부채).
   카드는 통계 페이지와 같은 그리기(IB.statCards) · 같은 스타일을 그림자 DOM 안에서 써서 이 페이지 스타일과 섞이지 않음 */
const fan = document.getElementById('fan'), S = window.HOME_STATS;
const CSS = ['assets/css/pages/stats.css?v=5989a27f', 'assets/css/statviz.css?v=ba059efe', 'assets/css/pages/stats-feed.css?v=0e1bf83d'];
fan.innerHTML = S.cards.map(() => '<div class="tk sc"></div>').join('');
[...fan.children].forEach((host, i) => {
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = CSS.map((h) => '<link rel="stylesheet" href="' + h + '">').join('') +
    '<style>:host{display:block;width:340px;height:540px;contain:layout}.card{width:340px!important;margin:0;box-shadow:0 30px 60px rgba(0,14,70,.45)}.save,.flip-btn{display:none!important}.rs,.rs *{transition:none!important;animation:none!important}</style>' +
    IB.statCards.html(S.cards[i], i, S.people);
  if (IB.translate) IB.translate(root);
  const card = root.querySelector('.card');
  if (IB.statCards.fitBig) requestAnimationFrame(() => IB.statCards.fitBig(root)); /* 큰 글자가 두 줄 넘으면 줄임 */
  /* 통계 페이지처럼 카드가 들어오면 그래프 · 숫자가 움직임 */
  setTimeout(() => { card.classList.add('in'); if (IB.viz && IB.viz.mount) IB.viz.mount(root); }, 350 + i * 140);
  host.style.setProperty('--i', i);
});
/* 히어로가 계속 움직이도록: 카드마다 6초마다 그래프 그리기 · 말풍선 쌓기를 처음부터 다시 (Hans 12-22/23), 카드끼리 1.2초씩 엇갈림.
   되감을 때는 전환을 끄고(.rs) 숨긴 상태로 바로 돌린 뒤 다시 켬: 그냥 .in을 뗐다 붙이면 되감기 전환이 섞여 다시 안 그려짐.
   화면 밖이거나 탭이 숨으면 멈춤, 움직임 줄이기 설정이면 안 함 */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let seen = true;
  const replay = (host) => {
    if (!seen || document.hidden || host.hidden) return;
    const card = host.shadowRoot.querySelector('.card');
    card.classList.add('rs'); card.classList.remove('in'); void card.offsetWidth;
    card.classList.remove('rs'); void card.offsetWidth; card.classList.add('in');
  };
  [...fan.children].forEach((host, i) => setTimeout(() => setInterval(() => replay(host), 6000), 3500 + i * 1200));
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; fan.classList.toggle('off', !seen); }).observe(fan);
}
let fanBase = null;
function layFan() {
  const cards = [...fan.children], W = fan.clientWidth; if (!W) return;
  const narrow = W < 700, use = narrow ? [1, 2, 3] : [0, 1, 2, 3, 4];
  const H = cards[2].offsetHeight || 540;
  const free = innerHeight - (fan.getBoundingClientRect().top + scrollY);
  const sW = W < 420 ? .42 : W < 520 ? .46 : W < 900 ? .56 : W < 1280 ? .64 : W < 1800 ? .72 : .8;
  const s = Math.max(narrow ? .38 : .44, Math.min(sW, free / (H * .45)));
  const cw = 340 * s, span = Math.min(W, 1400) - cw - 24, step = Math.min(cw * .78, span / (use.length - 1));
  fanBase = { cards, use, s, H, step, narrow, span };
  /* 상자 높이 = 카드 전체 + 가장자리 카드가 내려간 만큼 → 페이지가 내려가고 카드가 잘리지 않음 */
  const edge = Math.pow((use.length - 1) / 2, 1.5) * 18 * s;
  fan.style.setProperty('--fan-h', Math.round(H * s + edge + 40) + 'px');
  cards.forEach((c) => { c.style.bottom = Math.round(edge + 40) + 'px'; });
  spreadFan();
}
function spreadFan() {
  if (!fanBase) return;
  const { cards, use, s, H, step, narrow, span } = fanBase;
  /* 0 = 첫 화면, 1 = 카드 높이의 절반만큼 내렸을 때 */
  const p = Math.max(0, Math.min(1, scrollY / (H * s * .5)));
  const st = Math.min(step * (1 + .16 * p), span / Math.max(1, use.length - 1) * 1.12);
  cards.forEach((c, i) => {
    const k = use.indexOf(i); c.hidden = k < 0; if (k < 0) return;
    const d = k - (use.length - 1) / 2, a = Math.abs(d);
    c.style.left = 'calc(50% + ' + Math.round(d * st) + 'px)';
    c.style.zIndex = String(10 - Math.round(a * 2) + (d < 0 ? 1 : 0));
    c.style.transform = 'translate(-50%,' + Math.round(Math.pow(a, 1.5) * 18 * s * (1 + .5 * p)) + 'px) rotate(' + (d * (narrow ? 5 : 4) * (1 + .6 * p)).toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')';
  });
}
layFan();
new ResizeObserver(layFan).observe(fan);
let fanTick = 0;
addEventListener('scroll', () => { if (!fanTick) fanTick = requestAnimationFrame(() => { fanTick = 0; spreadFan(); }); }, { passive: true });
addEventListener('load', layFan);
/* 올리기 창을 연 채로 시작: #upload, 또는 인앱 브라우저에서 넘어올 때의 ?go=upload (inapp.js) */
if (location.hash === '#upload' || /[?&]go=upload(&|$)/.test(location.search)) addEventListener('load', () => document.querySelector('[data-open]').click());
(function () {
  const ver = document.getElementById('siteVersion'), st = document.getElementById('siteVersionStatus'), upd = document.getElementById('siteVersionUpdate');
  let timer = 0;
  const sync = () => { ver.classList.toggle('has-new', !upd.hidden); clearTimeout(timer); st.classList.remove('gone'); if (st.textContent && upd.hidden) timer = setTimeout(() => st.classList.add('gone'), 2600); };
  new MutationObserver(sync).observe(st, { childList: true, characterData: true, subtree: true });
  new MutationObserver(sync).observe(upd, { attributes: true, attributeFilter: ['hidden'] });
})();
(function () {
  /* 점선마다 양옆 펀칭: 바깥 층(테두리 색)은 반지름 R, 안쪽 층(크림)은 R+테두리 두께 */
  const up = document.querySelector('#pick .up'), R = 12;
  const circle = (r, x, y) => 'radial-gradient(circle ' + r + 'px at ' + x + ' ' + y + 'px,#0000 ' + (r - .4) + 'px,#000 ' + r + 'px)';
  const draw = () => {
    const box = up.getBoundingClientRect(); if (!box.height) return;
    const bw = parseFloat(getComputedStyle(up).getPropertyValue('--bw')) || 2.5;
    const ys = [...up.querySelectorAll(':scope > .up-step, :scope > .up-go, :scope > .up-sample')].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().top - box.top + 1));
    up.style.setProperty('--cut-out', ys.length ? ys.flatMap((y) => [circle(R, '0', y), circle(R, '100%', y)]).join(',') : 'none');
    up.style.setProperty('--cut-in', ys.length ? ys.flatMap((y) => [circle(R + bw, -bw + 'px', y - bw), circle(R + bw, 'calc(100% + ' + bw + 'px)', y - bw)]).join(',') : 'none');
  };
  new ResizeObserver(draw).observe(up);
  document.getElementById('pick').addEventListener('toggle', draw);
})();
const dlg = document.getElementById('pick');
/* 올리기 열기. 카카오톡 안에서 열린 화면이면 처음 한 번은 기본 브라우저로 옮김(inapp.js): 대화를 내보내려고 채팅방으로 가면
   카카오톡 안 화면은 닫히지만, 브라우저에 열어 둔 화면은 남아 있어서 돌아와 바로 파일을 고를 수 있음.
   옮기기가 안 먹히는 기기도 있으므로 이 화면의 올리기 창도 그대로 엶(창 위쪽에 안내와 버튼) */
document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
  if (window.IB && IB.inApp === 'kakao') { let once = false; try { once = !sessionStorage.getItem('ibang-outside'); sessionStorage.setItem('ibang-outside', '1'); } catch (e) {} if (once) IB.openOutside('./#upload'); }
  if (!dlg.open) dlg.showModal();
}));
document.getElementById('pickClose').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
ChatStorage.prune().catch(()=>{});
document.getElementById('clearAnalysis').addEventListener('click',async()=>{
  const status=document.getElementById('uploadStatus');
  try{await IB.clearSession();status.textContent='이 탭의 대화 및 분석 결과를 삭제했어요.';}catch(e){status.textContent='삭제하지 못했습니다. 브라우저 사이트 데이터 설정을 확인해 주세요.';}
});
document.getElementById('uploadOpen').addEventListener('click',()=>{document.getElementById('uploadForm').hidden=false;});
document.getElementById('uploadGo').addEventListener('click',()=>{
  const files=Array.from(document.getElementById('uploadFiles').files),status=document.getElementById('uploadStatus'),btn=document.getElementById('uploadGo');
  if(window.ibTrack)ibTrack('upload_start',{files:files.length,app:'auto',device:matchMedia('(pointer: coarse)').matches?'mobile':'pc'});
  if(!files.length){status.textContent='파일을 선택해 주세요.';return;}
  btn.disabled=true;document.getElementById('clearAnalysis').disabled=true;
  status.textContent='대화 정리 중…';
  let worker,threads=null;
  /* 인스타그램 ZIP: 방을 고르고, 고른 방이 실패하면 ZIP을 다시 올리지 않고 목록으로 돌아감 */
  const ask=async()=>{status.textContent='';const thread=await IBUpload.chooseThread(threads);if(thread===null){fail('');return;}status.textContent='대화 정리 중…';worker.postMessage({thread});};
  const fail=msg=>{if(msg&&window.ibTrack)ibTrack('upload_error',{app:'auto'});if(worker)worker.terminate();btn.disabled=false;document.getElementById('clearAnalysis').disabled=false;status.textContent=msg;};
  try{
    worker=new Worker('assets/js/parse/parse-worker.js?v=d3fabe04');
    worker.onmessage=async ({data})=>{
      if(data.error&&data.failedThread&&threads){
        const t=threads.find(x=>x.id===data.failedThread);if(t)Object.assign(t,{state:'failed',error:data.error});
        await ask();return;
      }
      if(data.error){fail(data.error);return;}
      if(data.threads){threads=data.threads;await ask();return;}
      try{await IB.storeChat(data.chat);}
      catch(e){fail('대화를 저장할 수 없습니다. 브라우저의 사이트 저장 공간 및 개인정보 보호 설정을 확인해 주세요.');return;}
      worker.terminate();
      location.href='stats.html?room=upload&v=20261216-local1';
    };
    worker.onerror=()=>fail('파일 분석 중 오류가 발생했습니다.');
    worker.postMessage({files,paths:IBUpload.paths(),chooseInstagram:true,format:'auto',order:'auto'});
  }catch(e){fail('이 브라우저에서는 파일 분석을 시작할 수 없습니다.');}
});

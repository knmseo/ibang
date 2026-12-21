document.querySelector('.hd .brand').innerHTML = IB.mark() + '<span>이방뭐야</span>';
const F = (n) => { const f = (TD.finishes.find((x) => x[0] === n) || TD.finishes[0]); return { finish: f[0], bg: f[1], holo: f[2], ink: f[3] }; };
const T = [
  { x: 0, y: 40, r: -7, z: 3, o: { issuer: '디지털기록관리청', type: '인증서', title: '증거자료 과다제출상', name: '지우', rid: 'C03', stats: [['확인된 사진', '124장']], look: Object.assign(F('스모크'), { noise: 23, edge: 3, serial: 38612 }) } },
  { x: 20, y: 110, r: 5, z: 1, o: { issuer: '단톡방 인사처', type: '인증서', title: '잠깐 들렀습니다상', name: '서연', rid: 'C06', stats: [['기록상 체류', '85초']], look: Object.assign(F('라일락'), { noise: 47, edge: 6, serial: 38405 }) } },
  { x: 40, y: 0, r: -3, z: 4, badge: 1, o: { issuer: 'ㅋㅋ학회', type: '인증서', title: '올해의 밈', name: '민준', rid: 'C02', stats: [['같은 표현이 나온 횟수', '31회'], ['사용한 사람', '3명']], look: Object.assign(F('체리'), { noise: 5, edge: 4, serial: 39097, article: '제12조 제3항' }) } },
  { x: 60, y: 90, r: 6, z: 2, o: { issuer: '단톡방 인사처', type: '인증서', title: '순간이동 출석상', name: '지우', rid: 'C11', stats: [['장면 경과', '29초']], look: Object.assign(F('크라프트'), { noise: 61, edge: 1, serial: 38431 }) } },
  { x: 80, y: 30, r: -5, z: 5, o: { issuer: '국립채팅언어원', type: '인증서', title: '두 글자 속기사상', name: '도윤', rid: 'C01', stats: [['초성 단독 응답', '304개'], ['사용일', '88일']], look: Object.assign(F('진료 기록지'), { noise: 89, edge: 10, serial: 38408, paper: true }) } }
];
const fan = document.getElementById('fan');
fan.innerHTML = T.map((t) => '<div class="tk">' + IB.ticket(Object.assign({ room: '야식 원정대', compact: true }, t.o)) + (t.badge ? '<div class="badge">NEW 2026</div>' : '') + '</div>').join('');
/* 히어로 카드: 첫 화면에는 위쪽만 보이고, 내리면 카드 전체가 보이면서 부채가 조금 더 펼쳐짐 (디자인 담당) */
let fanBase = null;
function layFan() {
  const cards = [...fan.children], W = fan.clientWidth; if (!W) return;
  const narrow = W < 700, use = narrow ? [1, 2, 3] : [0, 1, 2, 3, 4];
  const H = cards[2].offsetHeight || 660;
  const free = innerHeight - (fan.getBoundingClientRect().top + scrollY);
  const sW = W < 420 ? .42 : W < 520 ? .46 : W < 900 ? .56 : W < 1280 ? .64 : W < 1800 ? .72 : .8;
  const s = Math.max(narrow ? .38 : .44, Math.min(sW, free / (H * .45)));
  const cw = 360 * s, span = Math.min(W, 1400) - cw - 24, step = Math.min(cw * .78, span / (use.length - 1));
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
if (location.hash === '#upload') addEventListener('load', () => document.querySelector('[data-open]').click());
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
document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => dlg.showModal()));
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
  if(window.ibTrack)ibTrack('upload_start',{files:files.length,app:(document.getElementById('uploadFormat')||{}).value||'',device:matchMedia('(pointer: coarse)').matches?'mobile':'pc'});
  if(!files.length){status.textContent='파일을 선택해 주세요.';return;}
  btn.disabled=true;document.getElementById('clearAnalysis').disabled=true;
  status.textContent='대화 정리 중…';
  let worker,threads=null;
  /* 인스타그램 ZIP: 방을 고르고, 고른 방이 실패하면 ZIP을 다시 올리지 않고 목록으로 돌아감 */
  const ask=async()=>{status.textContent='';const thread=await IBUpload.chooseThread(threads);if(thread===null){fail('');return;}status.textContent='대화 정리 중…';worker.postMessage({thread});};
  const fail=msg=>{if(worker)worker.terminate();btn.disabled=false;document.getElementById('clearAnalysis').disabled=false;status.textContent=msg;};
  try{
    worker=new Worker('assets/js/parse/parse-worker.js?v=179a8098');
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
    worker.postMessage({files,paths:IBUpload.paths(),chooseInstagram:true,format:document.getElementById('uploadFormat').value,order:document.getElementById('dateOrder').value});
  }catch(e){fail('이 브라우저에서는 파일 분석을 시작할 수 없습니다.');}
});

document.querySelector('.hd .brand').innerHTML = IB.mark() + '<span>이방뭐야</span>';
/* 히어로 그림(시안 3 · 쌓인 통계)은 index.html의 정적 그림 + home.css 애니메이션: 여기서 그리는 것 없음 */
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

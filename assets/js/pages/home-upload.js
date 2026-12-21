/* 대화 올리기 화면 동작 (디자인): 업로드·분석 자체는 아래 기존 스크립트가 그대로 함 */
(function(){
  const $=id=>document.getElementById(id),fmt=$('uploadFormat'),input=$('uploadFiles'),drop=$('drop'),list=$('fileList'),warn=$('fileWarn'),go=$('uploadGo'),status=$('uploadStatus');
  /* 기기별 내보내기 단계. 글머리 기호: ≡ 메뉴, ⚙ 설정, ↑ 공유, ▢ 파일 */
  const IG_LINK='https://accountscenter.instagram.com/info_and_permissions/dyi/';
  const caps=()=>window.IBUpload&&IBUpload.caps||{};
  const HOW={
    auto:{acc:'.txt,.csv,.json,.html,.htm,.zip',hint:'.txt · .csv · .json · .html · .zip · 폴더'},
    kakao:{acc:'.txt,.csv,.zip',hint:'.txt · .csv · .zip · 폴더',steps:{
      ios:[['≡','채팅방 오른쪽 위 메뉴'],['⚙','설정 → 대화 내용 내보내기'],['↑','텍스트 메시지만 보내기'],['▢','나의 iPhone › 카카오톡에 저절로 저장됨'],['↓','아래를 눌러 최근 항목 맨 위 파일 고르기']],
      android:[['≡','채팅방 오른쪽 위 메뉴'],['⚙','설정 → 대화 내용 내보내기'],['↑','텍스트만 보내기'],['▢','휴대폰에 저절로 저장됨'],['↓','아래를 눌러 최근 맨 위 파일 고르기']],
      pc:[['≡','채팅방 오른쪽 위 메뉴'],['▢','대화 내용 → 저장'],['↓','저장한 .txt를 여기로']]}},
    instagram:{link:[IG_LINK,'인스타그램 다운로드 페이지 열기'],tip:'준비까지 몇 시간 걸릴 수 있음',steps:{
      all:[['1','정보 일부 다운로드 → 메시지만'],['2','형식 JSON · 기간 전체 → 요청'],['3','알림이 오면 .zip 다운로드'],['zip','받은 .zip 그대로 여기로','압축 풀고 대화방 폴더의 message_1.json']]}},
    whatsapp:{acc:'.txt,.zip',hint:'.txt · .zip',steps:{
      ios:[['☰','채팅방 위쪽 이름'],['↑','채팅 내보내기 → 미디어 없이'],['▢','파일에 저장'],['↓','여기서 .zip 그대로']],
      android:[['⋮','채팅방 메뉴 → 더보기'],['↑','채팅 내보내기 → 미디어 없이'],['share','공유 목록에서 이방뭐야','내 파일에 저장'],['↓','여기서 파일 고르기']],
      pc:[['↓','휴대폰에서 내보낸 .zip이나 .txt를 여기로']]}},
    line:{acc:'.txt',hint:'.txt',steps:{
      ios:[['≡','대화방 오른쪽 위 메뉴'],['⚙','설정 → 대화 내용 내보내기'],['▢','파일에 저장'],['↓','여기서 파일 고르기']],
      android:[['≡','대화방 오른쪽 위 메뉴'],['⚙','설정 → 대화 내용 내보내기'],['share','공유 목록에서 이방뭐야','내 파일에 저장'],['↓','여기서 파일 고르기']],
      pc:[['≡','대화방 메뉴'],['▢','대화 내용 저장'],['↓','저장한 .txt를 여기로']]}}
  };
  const ua=navigator.userAgent;
  let os=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(ua)?'android':'pc';
  function instaAcc(){return caps().instaZip?'.json,.html,.htm,.zip':'.json,.html,.htm';}
  function renderHow(k){
    const h=HOW[k];if(!h.steps){$('howBody').innerHTML='';return;}
    const list=h.steps.all||h.steps[os]||h.steps.ios;
    document.querySelector('.os').hidden=!!h.steps.all;
    document.querySelectorAll('.os button').forEach(b=>b.setAttribute('aria-selected',b.dataset.os===os));
    const shared=caps().share&&installed;
    const row=s=>{
      let icon=s[0],text=s[1];
      if(icon==='share'){icon='↑';text=shared?s[1]:s[2];}
      if(icon==='zip'){icon='↓';text=caps().instaZip?s[1]:s[2];}
      return '<li><i aria-hidden="true">'+IB.esc(icon)+'</i><span>'+IB.esc(text)+'</span></li>';
    };
    $('howBody').innerHTML=(h.link?'<a class="ig-link" href="'+h.link[0]+'" target="_blank" rel="noopener">'+IB.esc(h.link[1])+' ↗</a>':'')+'<ol class="steps">'+list.map(row).join('')+'</ol>'+(h.tip?'<p class="tip">'+IB.esc(h.tip)+'</p>':'');
  }
  document.querySelectorAll('.os button').forEach(b=>b.addEventListener('click',()=>{os=b.dataset.os;renderHow(fmt.value);}));
  function setApp(k){
    document.querySelectorAll('.app').forEach(b=>b.setAttribute('aria-checked',b.dataset.app===k));
    fmt.value=k;const h=HOW[k];
    renderHow(k);
    /* 휴대폰은 내보낸 파일이 저절로 저장되므로, 파일 고르는 창의 '최근'에서 맨 위를 고르면 됨 */
    const tip=$('pickTip'),mobile=os==='ios'||os==='android';
    tip.hidden=!(mobile&&(k==='kakao'||k==='auto'));
    tip.textContent=os==='ios'?'방금 저장한 대화는 최근 항목 맨 위에 있어요':'방금 저장한 대화는 최근 맨 위에 있어요';
    input.accept=k==='instagram'?instaAcc():h.acc;$('dropHint').textContent=k==='instagram'?(caps().instaZip?'.zip · .json · .html':'.json · .html (같은 방, 같은 형식 여러 개 가능)'):h.hint;
    $('orderRow').hidden=!(k==='whatsapp');
    $('how').hidden=k==='auto';if(k!=='auto'&&!matchMedia('(max-width:600px)').matches)$('how').open=true; /* 휴대폰은 접어 둠: 시작 버튼이 스크롤 없이 보이게 */
    $('installApp').hidden=!(deferred&&os==='android'&&(k==='kakao'||k==='whatsapp'||k==='line'));
    check();
  }
  /* 안드로이드 설치 후 지원하는 파일 공유를 받을 수 있습니다. */
  let deferred=null,installed=matchMedia('(display-mode: standalone)').matches;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;setApp(fmt.value);});
  addEventListener('appinstalled',()=>{deferred=null;installed=true;setApp(fmt.value);IB.toast&&IB.toast('설치했어요');});
  $('installApp').addEventListener('click',async()=>{if(!deferred)return;deferred.prompt();try{await deferred.userChoice;}catch(e){}deferred=null;setApp(fmt.value);});
  document.querySelectorAll('.app').forEach(b=>b.addEventListener('click',()=>setApp(b.dataset.app)));
  /* 앱 고르기: 라디오 그룹처럼 화살표로 이동, Tab은 고른 칸 하나만 */
  const appBtns=[...document.querySelectorAll('.app')];
  const rove=()=>appBtns.forEach(b=>b.tabIndex=b.getAttribute('aria-checked')==='true'?0:-1);
  new MutationObserver(rove).observe(document.querySelector('.apps'),{attributes:true,subtree:true,attributeFilter:['aria-checked']});rove();
  document.querySelector('.apps').addEventListener('keydown',e=>{
    const k={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!k&&e.key!=='Home'&&e.key!=='End')return;
    e.preventDefault();const i=appBtns.indexOf(document.activeElement),n=appBtns.length;
    const j=e.key==='Home'?0:e.key==='End'?n-1:((i<0?0:i)+k+n)%n;appBtns[j].focus();setApp(appBtns[j].dataset.app);
  });
  const size=n=>n>1048576?(n/1048576).toFixed(1)+'MB':Math.max(1,Math.round(n/1024))+'KB';
  /* 폴더: 대화 파일만 남기고 사진 · 동영상은 읽지 않음. paths는 input.files와 같은 순서 */
  let paths=[],folderName='';
  const CHAT=/\.(?:txt|csv)$/i,INSTA=/(?:^|\/)message_\d+\.(?:json|html?)$/i;
  /* 카카오톡 내보내기에 딸려 오는 사진 · 동영상 · 파일은 오류 대신 조용히 건너뜀 (Hans) */
  const MEDIA=/\.(?:jpe?g|png|gif|webp|heic|heif|bmp|tiff?|mp4|mov|m4v|avi|3gp|webm|mkv|m4a|aac|mp3|wav|ogg|opus|amr|pdf|docx?|xlsx?|pptx?|hwp|vcf|apk|key|numbers|pages)$/i;
  let skipped=0;
  function dropMedia(files){const all=Array.from(files||[]),keep=all.filter(f=>!MEDIA.test(f.name));skipped=all.length-keep.length;if(!skipped)return files;const dt=new DataTransfer();keep.forEach(f=>dt.items.add(f));return dt.files;}
  function useFolder(items,name){
    skipped=0;
    const ok=items.filter(x=>!/(?:^|\/)(?:\.|__MACOSX\/)/.test(x.path)),pick=ok.filter(x=>CHAT.test(x.path)||INSTA.test(x.path)),zip=ok.filter(x=>/\.zip$/i.test(x.path)),use=pick.length?pick:zip.length===1?zip:[];
    const dt=new DataTransfer();use.forEach(x=>dt.items.add(x.file));input.files=dt.files;paths=use===zip?[]:use.map(x=>x.path);folderName=name||'폴더';check();
    if(!use.length){warn.hidden=false;warn.textContent='이 폴더에는 대화 파일이 없어요. 카카오톡에서 내보낸 폴더인지 확인해 주세요.';}
  }
  /* 폴더 끌어 놓기: 사진이 수만 장이어도 대화 파일을 놓치지 않게, 대화 파일과 ZIP만 모으고 나머지는 이름만 보고 지나감 */
  let walked=0;
  async function walk(entry,out,depth){
    if(walked>300000||depth>8)return;
    if(entry.isFile){walked++;const path=entry.fullPath.replace(/^\//,'');if(!CHAT.test(path)&&!INSTA.test(path)&&!/\.zip$/i.test(path))return;await new Promise(r=>entry.file(f=>{out.push({file:f,path});r();},r));return;}
    const reader=entry.createReader();for(;;){const batch=await new Promise(r=>reader.readEntries(r,()=>r([])));if(!batch.length)break;for(const e of batch)await walk(e,out,depth+1);}
  }
  function check(){
    const fs=Array.from(input.files||[]);let msg='';
    const app=fmt.value,ext=f=>(f.name.match(/\.([^.]+)$/)||[])[1]?.toLowerCase()||'';
    const allowed={auto:['txt','csv','json','html','htm','zip'],kakao:paths.length?['txt','csv','json','html','htm']:['txt','csv','zip'],instagram:caps().instaZip?['json','html','htm','zip']:['json','html','htm'],whatsapp:['txt','zip'],line:['txt']}[app];
    const exts=fs.map(ext),isInsta=x=>['json','html','htm'].includes(x);
    const shown=fs.length>4?fs.slice(0,3):fs;
    list.innerHTML=(paths.length?'<li><b>'+IB.esc(folderName)+'</b><small>대화 파일 '+fs.length+'개</small></li>':'')+shown.map(f=>{const bad=!allowed.includes(ext(f));return '<li class="'+(bad?'bad':'')+'"><b>'+IB.esc(f.name)+'</b><small>'+size(f.size)+'</small></li>';}).join('')+(fs.length>shown.length?'<li><b>외 '+(fs.length-shown.length)+'개</b><small>'+size(fs.slice(shown.length).reduce((n,f)=>n+f.size,0))+'</small></li>':'');
    if(fs.some(f=>!allowed.includes(ext(f))))msg='선택한 앱에서 지원하지 않는 파일 형식입니다. 위 내보내기 방법을 확인해 주세요.';
    else if(fs.length>1&&!paths.length&&!(['auto','kakao'].includes(app)&&exts.every(x=>x==='txt'||x==='csv'))&&(!exts.every(isInsta)||new Set(exts.map(x=>x==='htm'?'html':x)).size!==1))msg='같은 방의 Instagram 메시지 파일만 여러 개 선택할 수 있어요. JSON과 HTML을 섞지 마세요.';
    else if(app==='whatsapp'&&exts[0]==='zip'&&fs[0].size>256*1048576)msg='왓츠앱 ZIP은 256MB까지 읽을 수 있어요.';
    else if(fs.some(f=>ext(f)!=='zip'&&f.size>64*1048576))msg='텍스트 파일은 각각 64MB까지 읽을 수 있어요.';
    else if(!exts.includes('zip')&&!paths.length&&fs.reduce((n,f)=>n+f.size,0)>128*1048576)msg='전체 텍스트 파일은 128MB까지 읽을 수 있어요.';
    $('orderRow').hidden=!(app==='whatsapp'||app==='auto'&&fs.some(f=>ext(f)==='txt'||ext(f)==='zip'));
    warn.hidden=!msg;warn.textContent=msg;
    go.disabled=!fs.length||!!msg;
    if(fs.length&&!msg)status.textContent=skipped?'사진 · 동영상 등 '+skipped+'개는 건너뛰었어요.':'';
  }
  input.addEventListener('change',()=>{const f=dropMedia(input.files);if(f!==input.files)input.files=f;paths=[];folderName='';check();});
  const folder=$('uploadFolder');$('folderRow').hidden=!('webkitdirectory' in folder);
  folder.addEventListener('change',()=>{const fs=Array.from(folder.files||[]);if(!fs.length)return;useFolder(fs.map(f=>({file:f,path:f.webkitRelativePath||f.name})),(fs[0].webkitRelativePath||'').split('/')[0]);folder.value='';});
  ['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('over');}));
  ['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('over');}));
  drop.addEventListener('drop',async e=>{
    const d=e.dataTransfer;if(!d)return;
    const entries=[...(d.items||[])].map(x=>x.webkitGetAsEntry&&x.webkitGetAsEntry()).filter(Boolean),files=d.files;
    if(entries.some(x=>x.isDirectory)){const out=[];walked=0;for(const x of entries)await walk(x,out,0);useFolder(out,entries.length===1?entries[0].name:'폴더 '+entries.length+'개');return;}
    if(files.length){input.files=dropMedia(files);paths=[];folderName='';check();}
  });
  // 분석 중·오류 표시: 기존 스크립트가 버튼 disabled와 상태 글을 바꾸면 모양만 따라감
  let busy=false;
  go.addEventListener('click',()=>{busy=true;go.classList.add('busy');go.textContent='심사 준비 중';status.classList.remove('err');},true);
  new MutationObserver(()=>{if(busy&&!go.disabled){busy=false;go.classList.remove('busy');go.textContent='인증서 심사 시작 →';status.classList.toggle('err',!!status.textContent);}}).observe(go,{attributes:true,attributeFilter:['disabled']});
  /* 기능 연결용 (HANDOFF.md 참고)
     IBUpload.caps.share = true      공유 받기(share_target) 동작 시
     IBUpload.caps.instaZip = true   인스타그램 전체 .zip 읽기 동작 시
     IBUpload.setFiles(files, app)   공유로 받은 파일을 화면에 넣고 대화상자를 엶
     IBUpload.chooseThread(threads)  [{id,title,people,messages,last}] → 고른 id(취소 시 null) Promise */
  window.IBUpload=Object.assign(window.IBUpload||{},{
    caps:Object.assign({share:false,instaZip:false},window.IBUpload&&IBUpload.caps||{}),
    refresh(){setApp(fmt.value);},
    paths(){return paths;},
    setFiles(files,app){
      const dt=new DataTransfer();Array.from(files).forEach(f=>dt.items.add(f));input.files=dt.files;paths=[];folderName='';
      const d=document.getElementById('pick');if(!d.open)d.showModal();
      $('uploadForm').hidden=false;setApp(app||'auto');
    },
    chooseThread(threads){
      /* 방마다 state: ok | unknown(미리보기 생략) | old | solo | empty | bad | failed(골랐는데 실패) */
      const REASON={old:'올해 대화 없음',solo:'올해 한 사람만 말함',empty:'메시지 없음',bad:'파일을 읽을 수 없음',failed:'분석 실패'};
      const RANK={ok:0,unknown:1,failed:2,solo:3,old:4,empty:5,bad:6};
      const fmtN=n=>Number(n||0).toLocaleString('ko-KR'),norm=v=>String(v||'').normalize('NFC').toLowerCase().replace(/\s+/g,'');
      const rows=threads.map((t,i)=>({t,i,st:t.state||'unknown'})).sort((a,b)=>(RANK[a.st]??1)-(RANK[b.st]??1)||(b.t.messages||0)-(a.t.messages||0)||String(b.t.last||'').localeCompare(String(a.t.last||'')));
      return new Promise(res=>{
        const box=$('threads'),ul=$('threadList'),q=$('threadSearch'),empty=$('threadEmpty');
        ul.innerHTML=rows.map(({t,i,st})=>{
          const no=!!REASON[st],title=t.title||'이름 없는 대화';
          const meta=st==='ok'?'<span>메시지 '+fmtN(t.messages)+'개</span> · <span>'+fmtN(t.people)+'명</span>'
            :st==='failed'?'<span>'+IB.esc(t.error||'')+'</span>'
            :t.last?'<span>마지막 '+IB.esc(t.last)+'</span>':'';
          return '<li data-q="'+IB.esc(norm(title+' '+t.id))+'"><button type="button" data-i="'+i+'" class="'+(no?'th-no':'th-'+st)+'"'+(no?' aria-disabled="true"':'')+'>'
            +'<span class="th-av" aria-hidden="true">'+IB.esc(Array.from(title.trim())[0]||'?')+'</span>'
            +'<span class="th-m"><b>'+IB.esc(title)+'</b>'+(meta?'<span class="th-s">'+meta+'</span>':'')+'</span>'
            +(no?'<span class="th-tag">'+REASON[st]+'</span>':st==='unknown'?'<span class="th-tag">미리보기 생략</span>':'')+'</button></li>';
        }).join('');
        const okN=rows.filter(r=>r.st==='ok').length;
        $('threadCount').textContent='대화방 '+fmtN(rows.length)+'개 · 분석 가능 '+fmtN(okN)+'개';
        const filter=()=>{const v=norm(q.value);let shown=0;ul.querySelectorAll('li').forEach(li=>{const hit=!v||li.dataset.q.includes(v);li.hidden=!hit;shown+=hit;});empty.hidden=shown>0;};
        q.oninput=filter;filter();
        box.hidden=false;box.scrollIntoView({block:'nearest'});
        if(rows.length>6&&matchMedia('(hover:hover)').matches)q.focus({preventScroll:true});
        const close=()=>done(null);
        const done=v=>{box.hidden=true;ul.onclick=null;q.oninput=null;$('threadCancel').onclick=null;dlg.removeEventListener('close',close);res(v);};
        dlg.addEventListener('close',close,{once:true});
        ul.onclick=e=>{const b=e.target.closest('button[data-i]');if(!b)return;
          if(b.getAttribute('aria-disabled')==='true'){b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');return;}
          done(threads[+b.dataset.i].id);};
        $('threadCancel').onclick=()=>{q.value='';done(null);};
      });
    }
  });
  IBUpload.caps.instaZip=true;
  setApp('auto');
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('share-worker.js?v=d300f79f').then(()=>navigator.serviceWorker.ready).then(()=>{
      IBUpload.caps.share=true;IBUpload.refresh();
    }).catch(()=>{});
  }
  const current=new URL(location.href),shared=current.searchParams.get('shared');
  if(shared){
    const receipt=current.searchParams.get('receipt');
    current.searchParams.delete('shared');current.searchParams.delete('receipt');
    history.replaceState(history.state,'',current);
    Promise.resolve().then(()=>shared==='1'?ShareInbox.take(receipt):null).then(files=>{
      if(!files?.length)throw Error('Share unavailable');
      IBUpload.setFiles(files,'auto');
    }).catch(()=>{
      if(!dlg.open)dlg.showModal();
      $('uploadForm').hidden=false;
      status.textContent='공유 파일을 열 수 없습니다. 파일을 다시 공유하거나 직접 선택해 주세요.';
    }).finally(()=>ShareInbox.prune().catch(()=>{}));
  }else ShareInbox.prune().catch(()=>{});
})();

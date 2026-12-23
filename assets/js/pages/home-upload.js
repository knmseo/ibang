/* 대화 올리기 화면 동작 (디자인): 업로드·분석 자체는 아래 기존 스크립트가 그대로 함 */
(function(){
  const $=id=>document.getElementById(id),input=$('uploadFiles'),drop=$('drop'),list=$('fileList'),warn=$('fileWarn'),go=$('uploadGo'),status=$('uploadStatus'),dlg=$('pick');
  /* 앱은 고르지 않음: 파일 내용을 보고 카카오톡 · 인스타그램 · 왓츠앱 · 라인을 알아봄 (Hans 12-23). 앱별 내보내기 방법은 가이드로 */
  const ua=navigator.userAgent;
  const os=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(ua)?'android':'pc';
  /* 가이드는 지금 기기 탭이 열린 채로 */
  document.querySelectorAll('.up-guides a').forEach(a=>{a.href=a.getAttribute('href').split('#')[0]+'#'+os;});
  function refresh(){
    /* 휴대폰은 내보낸 파일이 저절로 저장되므로, 파일 고르는 창의 '최근'에서 맨 위를 고르면 됨 */
    const tip=$('pickTip');
    tip.hidden=os==='pc';
    /* 아이폰 파일 창은 다운로드 폴더에서 열리는 일이 많음(Hans 12-23 확인): 아래 탭의 '최근 항목'을 눌러야 방금 저장한 파일이 보임. 여는 위치는 웹에서 정할 수 없음 */
    tip.textContent=os==='ios'?'파일 창 아래 ‘최근 항목’을 누르면 맨 위에 있어요':'방금 저장한 대화는 최근 맨 위에 있어요';
    /* 안드로이드: 설치해 두면 카카오톡 · 왓츠앱 · 라인의 공유 목록에서 이방뭐야로 바로 보낼 수 있음 */
    $('installApp').hidden=!(deferred&&os==='android');
    check();
  }
  let deferred=null;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;refresh();});
  addEventListener('appinstalled',()=>{deferred=null;refresh();IB.toast&&IB.toast('설치했어요');});
  $('installApp').addEventListener('click',async()=>{if(!deferred)return;deferred.prompt();try{await deferred.userChoice;}catch(e){}deferred=null;refresh();});
  /* 인앱 브라우저(카카오톡 · 인스타그램 안): 기본 브라우저로 옮기기. 카카오톡은 올리기를 처음 누를 때 한 번 저절로 옮기고(home.js),
     여기서는 안내와 버튼, 그리고 저절로 안 될 때 손으로 하는 방법을 보여 줌 */
  if(window.IB&&IB.inApp){
    const note=$('inappNote'),can=IB.canOpenOutside('./#upload');
    $('inappTitle').textContent=IB.t('{app} 안에서 열려 있어요',{app:IB.t(IB.inAppName)});
    $('inappGo').hidden=!can;
    $('inappHow').textContent=IB.t(os==='ios'?(can?'안 열리면 화면 아래나 위의 공유 · 더보기(⋯) 버튼 → ‘Safari로 열기’ 또는 ‘외부 브라우저에서 열기’':'화면 아래나 위의 공유 · 더보기(⋯) 버튼 → ‘Safari로 열기’ 또는 ‘외부 브라우저에서 열기’를 눌러 주세요.'):(can?'안 열리면 화면 오른쪽 위 더보기(⋮) → ‘다른 브라우저로 열기’':'화면 오른쪽 위 더보기(⋮) → ‘다른 브라우저로 열기’를 눌러 주세요.'));
    $('inappGo').addEventListener('click',()=>IB.openOutside('./#upload'));
    note.hidden=false;
  }
  const size=n=>!n?'빈 파일':n>1048576?(n/1048576).toFixed(1)+'MB':Math.max(1,Math.round(n/1024))+'KB';
  /* 폴더: 대화 파일만 남기고 사진 · 동영상은 읽지 않음. paths는 input.files와 같은 순서 */
  let paths=[],folderName='';
  const CHAT=/\.(?:txt|csv)$/i,INSTA=/(?:^|\/)message_\d+\.(?:json|html?)$/i;
  /* 카카오톡 내보내기에 딸려 오는 사진 · 동영상 · 파일은 오류 대신 조용히 건너뜀 (Hans) */
  const MEDIA=/\.(?:jpe?g|png|gif|webp|heic|heif|bmp|tiff?|mp4|mov|m4v|avi|3gp|webm|mkv|m4a|aac|mp3|wav|ogg|opus|amr|pdf|docx?|xlsx?|pptx?|hwp|vcf|apk|key|numbers|pages)$/i;
  let skipped=0,skippedNames=[];
  function dropMedia(files){const all=Array.from(files||[]),keep=all.filter(f=>!MEDIA.test(f.name));skipped=all.length-keep.length;skippedNames=all.filter(f=>MEDIA.test(f.name)).map(f=>f.name);if(!skipped)return files;const dt=new DataTransfer();keep.forEach(f=>dt.items.add(f));return dt.files;}
  function useFolder(items,name){
    skipped=0;skippedNames=[];status.textContent='';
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
    const ext=f=>(f.name.match(/\.([^.]+)$/)||[])[1]?.toLowerCase()||'';
    const allowed=['txt','csv','json','html','htm','zip'];
    const exts=fs.map(ext),isInsta=x=>['json','html','htm'].includes(x);
    const shown=fs.length>4?fs.slice(0,3):fs;
    list.innerHTML=(paths.length?'<li><b>'+IB.esc(folderName)+'</b><small>대화 파일 '+fs.length+'개</small></li>':'')+shown.map(f=>{const bad=!allowed.includes(ext(f));return '<li class="'+(bad?'bad':'')+'"><b>'+IB.esc(f.name)+'</b><small>'+size(f.size)+'</small></li>';}).join('')+(fs.length>shown.length?'<li><b>외 '+(fs.length-shown.length)+'개</b><small>'+size(fs.slice(shown.length).reduce((n,f)=>n+f.size,0))+'</small></li>':'');
    /* 읽을 수 없는 파일(사진 · PDF 등)만 골랐으면 조용히 비우지 않고 이유를 말함 (점검 U-02) */
    if(!fs.length&&skippedNames.length)msg=(skippedNames.length===1?skippedNames[0]+'는':skippedNames[0]+' 외 '+(skippedNames.length-1)+'개는')+' 읽을 수 없어요. 대화방에서 ‘대화 내보내기’로 받은 .txt 파일을 골라 주세요.';
    else if(fs.some(f=>!allowed.includes(ext(f))))msg='읽을 수 없는 파일 형식이에요. 앱에서 내보낸 대화 파일(.txt · .csv · .json · .html · .zip)을 올려 주세요.';
    else if(fs.length>1&&!paths.length&&!exts.every(x=>x==='txt'||x==='csv')&&(!exts.every(isInsta)||new Set(exts.map(x=>x==='htm'?'html':x)).size!==1))msg='같은 방의 Instagram 메시지 파일만 여러 개 선택할 수 있어요. JSON과 HTML을 섞지 마세요.';
    else if(exts.includes('zip')&&fs.length>1)msg='ZIP 파일은 하나만 선택해 주세요.';
    else if(fs.some(f=>ext(f)!=='zip'&&f.size>64*1048576))msg='텍스트 파일은 각각 64MB까지 읽을 수 있어요.';
    else if(!exts.includes('zip')&&!paths.length&&fs.reduce((n,f)=>n+f.size,0)>128*1048576)msg='전체 텍스트 파일은 128MB까지 읽을 수 있어요.';
    warn.hidden=!msg;warn.textContent=msg;
    go.disabled=!fs.length||!!msg;
    if(fs.length&&!msg)status.textContent=skipped?'사진 · 동영상 등 '+skipped+'개는 건너뛰었어요.':'';
  }
  input.addEventListener('change',()=>{status.textContent='';status.classList.remove('err');const f=dropMedia(input.files);if(f!==input.files)input.files=f;paths=[];folderName='';check();});
  const folder=$('uploadFolder');$('folderRow').hidden=!('webkitdirectory' in folder);
  folder.addEventListener('change',()=>{const fs=Array.from(folder.files||[]);if(!fs.length)return;useFolder(fs.map(f=>({file:f,path:f.webkitRelativePath||f.name})),(fs[0].webkitRelativePath||'').split('/')[0]);folder.value='';});
  ['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('over');}));
  ['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('over');}));
  drop.addEventListener('drop',async e=>{
    const d=e.dataTransfer;if(!d)return;
    const entries=[...(d.items||[])].map(x=>x.webkitGetAsEntry&&x.webkitGetAsEntry()).filter(Boolean),files=d.files;
    if(entries.some(x=>x.isDirectory)){const out=[];walked=0;for(const x of entries)await walk(x,out,0);useFolder(out,entries.length===1?entries[0].name:'폴더 '+entries.length+'개');return;}
    if(files.length){status.textContent='';input.files=dropMedia(files);paths=[];folderName='';check();}
  });
  // 분석 중·오류 표시: 기존 스크립트가 버튼 disabled와 상태 글을 바꾸면 모양만 따라감
  let busy=false;
  go.addEventListener('click',()=>{busy=true;go.classList.add('busy');go.textContent='심사 준비 중';status.classList.remove('err');},true);
  new MutationObserver(()=>{if(busy&&!go.disabled){busy=false;go.classList.remove('busy');go.textContent='인증서 심사 시작 →';status.classList.toggle('err',!!status.textContent);}}).observe(go,{attributes:true,attributeFilter:['disabled']});
  /* 기능 연결용 (HANDOFF.md 참고)
     IBUpload.caps.share = true      공유 받기(share_target) 동작 시
     IBUpload.caps.instaZip = true   인스타그램 전체 .zip 읽기 동작 시
     IBUpload.setFiles(files)        공유로 받은 파일을 화면에 넣고 대화상자를 엶
     IBUpload.chooseThread(threads)  [{id,title,people,messages,last}] → 고른 id(취소 시 null) Promise */
  window.IBUpload=Object.assign(window.IBUpload||{},{
    caps:Object.assign({share:false,instaZip:false},window.IBUpload&&IBUpload.caps||{}),
    refresh(){refresh();},
    paths(){return paths;},
    setFiles(files,p){
      const dt=new DataTransfer();Array.from(files).forEach(f=>dt.items.add(f));input.files=dt.files;paths=Array.from(p||[]);folderName='';
      if(!dlg.open)dlg.showModal();
      $('uploadForm').hidden=false;refresh();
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
  refresh();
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
      IBUpload.setFiles(files);
    }).catch(()=>{
      if(!dlg.open)dlg.showModal();
      $('uploadForm').hidden=false;
      status.textContent='공유 파일을 열 수 없습니다. 파일을 다시 공유하거나 직접 선택해 주세요.';
    }).finally(()=>ShareInbox.prune().catch(()=>{}));
  }else ShareInbox.prune().catch(()=>{});
})();

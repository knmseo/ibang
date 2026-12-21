(function(){
  const current=document.getElementById('siteVersionNumber').textContent.trim();
  const check=document.getElementById('siteVersionCheck');
  const status=document.getElementById('siteVersionStatus');
  const update=document.getElementById('siteVersionUpdate');
  const format=/^\d+\.\d+\.\d+$/;

  async function checkVersion(showStatus){
    if(check.disabled)return;
    check.disabled=true;
    update.hidden=true;
    status.textContent='';
    try{
      const response=await fetch('version.json',{cache:'no-store',signal:AbortSignal.timeout(5000)});
      if(!response.ok)throw Error('Version unavailable');
      const {version}=await response.json();
      if(typeof version!=='string'||!format.test(version))throw Error('Invalid version');
      const order=version.localeCompare(current,'en',{numeric:true});
      if(order>0){
        update.value=version;
        status.textContent=IB.t('새 버전 {version}',{version});
        update.hidden=false;
      }else if(showStatus){
        status.textContent=IB.t(order===0?'최신 버전입니다.':'버전을 확인할 수 없어요.');
      }
    }catch{
      if(showStatus)status.textContent=IB.t('버전을 확인할 수 없어요.');
    }finally{
      check.disabled=false;
    }
  }
  check.hidden=false;
  check.addEventListener('click',()=>checkVersion(true));
  update.addEventListener('click',()=>{
    const url=new URL(location.href);
    url.searchParams.set('v',update.value);
    location.assign(url.href);
  });
  addEventListener('pageshow',event=>{if(event.persisted)checkVersion(false);});
  checkVersion(false);
})();

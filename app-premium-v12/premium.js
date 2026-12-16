(() => {
  'use strict';
  const q = id => document.getElementById(id);
  const nav=document.querySelector('.topbar .nav');
  const icons=['<path d="M3 5c3-2 6-2 9 1v15c-3-3-6-3-9-1z M21 5c-3-2-6-2-9 1v15c3-3 6-3 9-1z"/>','<path d="M20.8 8.6c0 4.3-8.8 10-8.8 10S3.2 12.9 3.2 8.6C3.2 3 9 2.5 12 7c3-4.5 8.8-4 8.8 1.6z"/>','<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="2"/><path d="m4 18 6-6 4 4 3-3 4 4"/>','<path d="M21 11a9 9 0 0 1-9 9H5l1-4a9 9 0 1 1 15-5z"/><path d="M8 11h.01 M12 11h.01 M16 11h.01"/>'];
  if(nav){ [...nav.querySelectorAll('button')].forEach((b,i)=>{const label=b.textContent; b.replaceChildren(); b.insertAdjacentHTML('beforeend',`<svg aria-hidden="true" viewBox="0 0 24 24">${icons[i]}</svg>`); const s=document.createElement('span');s.textContent=label;b.append(s);}); document.body.append(nav); }
  const p=q('player'), toggle=q('minimizePlayer'), audio=q('bgMusic');
  const updateIcon=()=>{const compact=p.classList.contains('compact');toggle.textContent=compact?'♫':'×';toggle.setAttribute('aria-label',compact?'展開音樂播放器':'收起音樂播放器');};
  new MutationObserver(updateIcon).observe(p,{attributes:true,attributeFilter:['class']});updateIcon();
  const audioState=()=>p.classList.toggle('music-on',!audio.paused);audio.addEventListener('play',audioState);audio.addEventListener('pause',audioState);audioState();
  window.JNBBGarden?.open();
  const tree=q('treeStage');
  const layer=document.createElement('div');layer.id='waterSparkles';layer.setAttribute('aria-hidden','true');tree.append(layer);
  window.addEventListener('jnbb-water-confirmed',e=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    try{navigator.vibrate?.(35)}catch{}
    layer.replaceChildren();
    for(let i=0;i<14;i++){let s=document.createElement('span');s.className=i<6?'water-drop':'water-spark';s.textContent=i<6?'💧':(e.detail?.both?'✧':'♡');s.style.left=(14+(i*19)%73)+'%';s.style.top=(18+(i*11)%35)+'%';s.style.animationDelay=(i%6*70)+'ms';layer.append(s);}
    setTimeout(()=>layer.replaceChildren(),2200);
  });
  const b=document.createElement('button');b.id='appUpdate';b.type='button';b.textContent='↻';b.setAttribute('aria-label','檢查 App 內容更新');document.querySelector('.topbar').prepend(b);
  const note=document.createElement('div');note.id='appUpdateNote';note.hidden=true;note.setAttribute('role','status');document.body.append(note);
  let timer;window.premiumNotice=(msg,persist=false)=>{clearTimeout(timer);note.textContent=msg;note.hidden=false;if(!persist)timer=setTimeout(()=>note.hidden=true,6500);};
  b.onclick=()=>window.JNBBUpdater?.check(true) ?? window.premiumNotice('目前為介面預覽，尚未連接 Android 更新服務。');
})();

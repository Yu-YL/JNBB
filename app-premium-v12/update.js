/* JNBB v1.2: quiet check, explicit consent, native byte progress, verified activation. */
(() => {
 'use strict';
 const plugin=window.Capacitor?.Plugins?.JNBBContent;
 if(!window.Capacitor?.isNativePlatform?.()||!plugin)return;
 const VERSION=window.JNBB_WEB_VERSION||'builtin';
 const q=id=>document.getElementById(id);
 const notice=s=>window.premiumNotice?.(s);
 let busy=false, downloading=false, info=null, lastCheck=0, pending=null, stage='offer', lastProgress={downloaded:0,total:0};
 const panel=document.createElement('dialog'); panel.id='yljnUpdateDialog';panel.setAttribute('aria-labelledby','yljn-update-title');
 panel.innerHTML=`<div class="upd-shell"><div class="upd-mark" aria-hidden="true">♡</div><div class="upd-kicker">OUR LITTLE WORLD</div><h2 id="yljn-update-title"></h2><p id="yljn-update-sub"></p><div id="yljn-update-summary" class="upd-summary"></div><div id="yljn-update-progress" hidden><div class="upd-progress-head"><span id="yljn-update-phase"></span><strong id="yljn-update-percent">0%</strong></div><progress id="yljn-update-meter" max="100" value="0"></progress><div id="yljn-update-bytes"></div></div><button id="yljn-update-primary" type="button"></button><button id="yljn-update-secondary" type="button"></button></div>`;
 document.body.append(panel);
 const primary=q('yljn-update-primary'),secondary=q('yljn-update-secondary');
 const fmt=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':n>=1024?(n/1024).toFixed(0)+' KB':n+' B';
 const open=()=>{if(!panel.open)panel.showModal();}; const close=()=>{if(panel.open)panel.close();};
 function summary(lines){const el=q('yljn-update-summary');el.replaceChildren();for(const [a,b] of lines){const r=document.createElement('div'),label=document.createElement('span'),v=document.createElement('strong');label.textContent=a;v.textContent=b;r.append(label,v);el.append(r);}el.hidden=!lines.length;}
 function offer(){stage='offer';q('yljn-update-title').textContent=info.first?'準備我們的小世界 ♡':'有新的內容 ♡';q('yljn-update-sub').textContent=info.first?'下載照片、音樂與最新內容，之後可以離線使用。':'把最新的回憶帶到你的手機。';const lines=[];if(info.music)lines.push(['音樂資源',`${info.music} 個新增或變更`]);if(info.photos)lines.push(['照片資源',`${info.photos} 個新增或變更`]);if(info.other)lines.push(['介面與互動',`${info.other} 個文件`]);if(info.removed)lines.push(['移除舊內容',`${info.removed} 個文件`]);lines.push(['預計下載',fmt(info.bytes)]);summary(lines);q('yljn-update-progress').hidden=true;primary.textContent=info.first?'下載資源':'立即更新';primary.disabled=false;secondary.textContent='稍後再說';open();}
 function progress(e){lastProgress=e;const n=Number(e.downloaded)||0,t=Number(e.total)||0;const p=e.phase==='complete'?100:t>0?Math.min(100,Math.floor(n/t*100)):0;q('yljn-update-phase').textContent=e.phase==='verify'?'正在驗證資源':e.phase==='complete'?'驗證完成':'下載中';q('yljn-update-percent').textContent=e.phase==='verify'&&t===0?'驗證中':p+'%';q('yljn-update-meter').value=p;q('yljn-update-bytes').textContent=fmt(n)+' / '+fmt(t);const b=q('appUpdate');if(b){b.classList.toggle('updating',downloading);b.setAttribute('aria-label',`更新進度 ${p}%`);}}
 function downloadingView(){stage='downloading';q('yljn-update-title').textContent='正在更新';q('yljn-update-sub').textContent='可以收起視窗，繼續使用目前的內容。';summary([]);q('yljn-update-progress').hidden=false;primary.textContent='下載中…';primary.disabled=true;secondary.textContent='收起，繼續使用';progress(lastProgress);open();}
 function completed(){stage='complete';q('yljn-update-title').textContent='更新完成 ♡';q('yljn-update-sub').textContent='新版已下載並通過完整性驗證。重新載入後即可使用。';summary([]);q('yljn-update-progress').hidden=false;progress({...lastProgress,phase:'complete'});primary.textContent='體驗新版';primary.disabled=false;secondary.textContent='稍後載入';open();}
 async function download(){if(downloading||!info)return;downloading=true;lastProgress={downloaded:0,total:info.bytes,phase:'download'};downloadingView();try{pending=await plugin.download({version:info.version});downloading=false;completed();}catch(e){downloading=false;stage='offer';offer();q('yljn-update-sub').textContent='下載未完成，舊版仍可使用。可以重新嘗試。';primary.textContent='重新下載';}finally{q('appUpdate')?.classList.remove('updating');}}
 primary.addEventListener('click',async()=>{if(stage==='offer')return download();if(stage==='complete'&&pending){primary.disabled=true;try{await plugin.activate({version:pending.version});}catch(e){primary.disabled=false;notice('暫時無法載入新版，請再試一次。');}}});
 secondary.onclick=close;panel.addEventListener('cancel',e=>{e.preventDefault();close();});
 async function check(manual=false){if(downloading){if(manual)downloadingView();return;}if(pending){if(manual)completed();return;}if(busy||panel.open)return;const now=Date.now();if(!manual&&now-lastCheck<15*60*1000)return;busy=true;lastCheck=now;if(manual)notice('正在檢查更新…');try{const r=await plugin.check();if(!r.available){if(manual)notice('目前沒有新的內容 ♡');return;}if(r.previouslyFailed&&!manual)return;info=r;offer();}catch(e){if(manual)notice('暫時無法檢查更新，仍可使用目前內容。');}finally{busy=false;}}
 window.JNBBUpdater={check};
 plugin.addListener('progress',progress);
 if(q('waterButton')&&window.JNBBGarden&&window.LOVE_PLAYLIST&&window.showLovePage&&q('player')&&q('appUpdate')){
  plugin.ready({version:VERSION}).then(()=>{setTimeout(()=>check(),1800);}).catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
 }
})();

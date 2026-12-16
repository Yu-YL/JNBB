/* Self-hosted web bundles from the existing public JNBB GitHub repository. */
(() => {
 'use strict';
 const cap=window.Capacitor;
 const updater=cap?.Plugins?.CapacitorUpdater;
 if(!cap?.isNativePlatform?.()||!updater) return;
 const VERSION=window.JNBB_WEB_VERSION||'builtin';
 const API='https://api.github.com/repos/Yu-YL/JNBB/releases?per_page=20';
 const repo='https://github.com/Yu-YL/JNBB/releases/download/';
 const prefix='yljn-app-';
 const notice=(s,p=false)=>window.premiumNotice?.(s,p);
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 let busy=false, ready=false;
 async function check(manual=false){
   if(!ready||busy)return;
   const now=Date.now();if(!manual&&now-Number(read('yljn-last-check')||0)<6*3600000)return;
   busy=true;save('yljn-last-check',String(now));if(manual)notice('正在檢查更新…',true);
   try{
     const http=cap.Plugins?.CapacitorHttp;
     const r=await http.request({url:API,method:'GET',headers:{Accept:'application/vnd.github+json'},connectTimeout:10000,readTimeout:10000,responseType:'json'});
     if(r.status!==200||!Array.isArray(r.data))throw Error('release unavailable');
     const rel=r.data.find(x=>!x.draft&&!x.prerelease&&typeof x.tag_name==='string'&&/^yljn-app-[a-f0-9]{40}$/.test(x.tag_name));
     if(!rel){if(manual)notice('尚未發布 App 更新包；目前版本可以正常使用。');return;}
     const meta=JSON.parse(rel.body);
     if(meta.schema!==1||meta.version!==rel.tag_name.slice(prefix.length)||!/^[a-f0-9]{64}$/.test(meta.sha256)||meta.minNative!==1)throw Error('invalid update metadata');
     if(meta.version===VERSION){if(manual)notice('目前已是最新內容 ♡');return;}
     const asset=rel.assets?.find(a=>a.name==='yljn-web.zip');
     const url=repo+rel.tag_name+'/yljn-web.zip';
     if(!asset||asset.browser_download_url!==url||asset.size<1||asset.size>300*1024*1024)throw Error('invalid update asset');
     const attempt='yljn-attempt-'+meta.version;
     if(read(attempt)&&!manual)return;
     // Existing queued bundle is not downloaded again on every resume.
     const pending=await updater.getNextBundle();
     if(pending?.version===meta.version){if(manual)notice('新版已下載，下次開啟時套用。');return;}
     const listed=await updater.list();
     let bundle=listed?.bundles?.find(b=>b.version===meta.version&&['success','pending'].includes(b.status));
     if(!bundle){notice('正在下載新版 App 內容（建議 Wi-Fi）…',true);bundle=await updater.download({url,version:meta.version,checksum:meta.sha256});}
     if(!bundle?.id)throw Error('download failed');
     save(attempt,String(Date.now()));
     await updater.next({id:bundle.id});
     notice('新版內容已下載，下次關閉並開啟 App 時套用 ♡');
   }catch(e){if(manual)notice('更新暫時無法完成，繼續使用目前版本。');else console.warn('Update unavailable');}
   finally{busy=false;}
 }
 window.JNBBUpdater={check};
 // No network dependency for readiness. An invalid bundle without its core DOM/JS never confirms.
 if(!document.getElementById('waterButton')||!window.JNBBGarden||!window.LOVE_PLAYLIST||!window.showLovePage) return;
 updater.notifyAppReady().then(()=>{ready=true;setTimeout(()=>check(false),3500);}).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check(false)});
})();

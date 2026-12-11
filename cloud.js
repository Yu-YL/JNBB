'use strict';
(() => {
const API='https://jnbb-api.yu-yl-19970805.workers.dev';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const date=s=>{const d=new Date(s.includes('T')?s:s.replace(' ','T')+'Z');return Number.isNaN(+d)?s:d.toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})};
async function api(path,data){const r=await fetch(API+path,{method:data?'POST':'GET',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined,cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(r.status===429?'操作太頻繁，請稍後再試。':'服務暫時無法使用（'+r.status+'）');return j}
function render(items){const box=$('messages');box.replaceChildren();if(!items.length)box.append(el('p','還沒有公開留言。','muted'));for(const m of items){const n=el('article',null,'entry');n.append(el('strong',m.nickname),el('p',m.message),el('small',date(m.created_at)));for(const r of m.replies||[]){const q=el('div',null,'cloud-reply');q.append(el('strong',r.nickname),el('p',r.reply),el('small',date(r.created_at)));n.append(q)}box.append(n)}}
let seq=0;
async function refresh(){const n=++seq;try{const [s,m]=await Promise.all([api('/stats'),api('/messages')]);if(n!==seq)return;$('total').textContent=s.total;$('today').textContent=s.today;$('messageCount').textContent=s.messages;render(m)}catch(e){if(n!==seq)return;$('messages').replaceChildren(el('p','無法載入雲端留言。請重新整理或稍後再試。','muted'))}}
$('messageForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button[type=submit]');if(b.disabled)return;const message=$('message').value.trim();if(!message)return;b.disabled=true;$('status').textContent='正在送出…';try{const priv=$('private').checked;await api('/messages',{nickname:$('nickname').value.trim(),message,is_private:priv});e.target.reset();$('status').textContent=priv?'私人留言已送達管理員 ♡':'留言已儲存，等待管理員審核 ♡';refresh()}catch(e){$('status').textContent=e.message+'；留言尚未確認送達。'}finally{b.disabled=false}});
const key='jnbb-analytics-consent-v1';let choice;try{choice=localStorage.getItem(key)}catch{}let visited=false, sending=false;
async function visit(){if(choice!=='yes'||visited||sending)return;sending=true;try{const page=['story','photo','guestbook'].find(p=>!$(p).hidden)||'story';await api('/visit',{page,consent:true});visited=true;if(!$('guestbook').hidden)refresh()}catch{}finally{sending=false}}
function choose(v){choice=v;try{localStorage.setItem(key,v)}catch{}$('consentBox').hidden=true;if(v==='yes')visit()}
$('consentYes').onclick=()=>choose('yes');$('consentNo').onclick=()=>choose('no');$('privacySettings').onclick=()=>{$('consentBox').hidden=false};if(!choice)$('consentBox').hidden=false;else visit();
new MutationObserver(()=>{if(!$('guestbook').hidden)refresh()}).observe($('guestbook'),{attributes:true,attributeFilter:['hidden']});if(!$('guestbook').hidden)refresh();
})();

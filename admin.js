'use strict';
(() => {
    const API = 'https://jnbb-api.yu-yl-19970805.workers.dev';
    const $ = id => document.getElementById(id);
    let token = '', timer, serial = 0;
    try {
        document.body.classList.toggle('night', JSON.parse(localStorage.getItem('yljn-v3-night')) === true);
    }
    catch {
    }
    const el = (tag, text, cls) => {
        const n = document.createElement(tag);
        if (text != null)
            n.textContent = text;
        if (cls)
            n.className = cls;
        return n;
    };
    const status = s => $('adminStatus').textContent = s;
    const date = s => {
        const d = new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z');
        return Number.isNaN(+d) ? s : d.toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' });
    };
    function reset() {
        serial++;
        token = '';
        clearTimeout(timer);
        $('adminDashboard').hidden = true;
        $('loginPanel').hidden = false;
        $('visitorList').replaceChildren();
        $('adminMessages').replaceChildren();
        for (const id of ['adminTotal', 'adminToday', 'adminCount'])
            $(id).textContent = '—';
        $('password').value = '';
    }
    async function api(path, data, secured = true) {
        const headers = {};
        if (data)
            headers['Content-Type'] = 'application/json';
        if (secured && token)
            headers.Authorization = 'Bearer ' + token;
        const r = await fetch(API + path, { method: data ? 'POST' : 'GET', headers, body: data ? JSON.stringify(data) : undefined, cache: 'no-store' });
        const j = await r.json();
        if (!r.ok) {
            if (secured && r.status === 401)
                reset();
            throw Error(r.status === 401 ? '密碼錯誤或登入已過期。' : r.status === 429 ? '操作過於頻繁，請稍後再試。' : '請求失敗（' + r.status + '）');
        }
        return j;
    }
    async function refresh() {
        if (!token)
            return;
        const n = ++serial;
        const d = await api('/admin/dashboard');
        if (!token || n !== serial)
            return;
        $('adminTotal').textContent = d.stats.total;
        $('adminToday').textContent = d.stats.today;
        $('adminCount').textContent = d.stats.messages;
        const v = $('visitorList');
        v.replaceChildren();
        for (const r of d.visitors)
            v.append(el('div', `${date(r.visit_time)} · ${r.country || 'Unknown'} · ${r.device || 'Other'} · ${r.browser || 'Other'} · ${r.page || ''}`));
        if (!d.visitors.length)
            v.append(el('p', '尚無訪問紀錄。'));
        const box = $('adminMessages');
        box.replaceChildren();
        if (!d.messages.length)
            box.append(el('p', '尚無留言。'));
        for (const m of d.messages) {
            const n = el('article', null, 'entry');
            n.append(el('strong', m.nickname), el('small', date(m.created_at) + ' · ' + (m.is_private ? '私人' : m.approved ? '公開' : '舊版未公開')), el('p', m.message));
            for (const r of m.replies || []) {
                const q = el('div', null, 'cloud-reply');
                q.append(el('strong', r.nickname), el('p', r.reply), el('small', date(r.created_at)));
                n.append(q);
            }
            const actions = el('div', null, 'admin-actions');
            function button(label, action, reply = false) {
                const b = el('button', label);
                b.type = 'button';
                b.onclick = async () => {
                    let data = { id: m.id, action };
                    if (reply) {
                        const text = prompt('輸入回覆（最多500字）');
                        if (text === null || !text.trim())
                            return;
                        data.reply = text.trim();
                        if (data.reply.length > 500) {
                            status('回覆不可超過500字。');
                            return;
                        }
                    }
                    if (action === 'delete' && !confirm('確定永久刪除這則留言及回覆？'))
                        return;
                    b.disabled = true;
                    try {
                        await api('/admin/message', data);
                        status('操作成功。');
                        await refresh();
                    }
                    catch (e) {
                        status(e.message);
                    }
                    finally {
                        b.disabled = false;
                    }
                };
                actions.append(b);
            }
            button('刪除', 'delete');
            n.append(actions);
            box.append(n);
        }
    }
    $('loginForm').onsubmit = async (e) => {
        e.preventDefault();
        const b = e.target.querySelector('button');
        if (b.disabled)
            return;
        b.disabled = true;
        const password = $('password').value;
        $('password').value = '';
        try {
            const d = await api('/admin/login', { password }, false);
            token = d.token;
            timer = setTimeout(() => {
                reset();
                status('登入已過期，請重新登入。');
            }, Math.max(0, d.expires_at * 1000 - Date.now()));
            $('loginPanel').hidden = true;
            $('adminDashboard').hidden = false;
            status('登入成功。');
            await refresh();
        }
        catch (e) {
            status(e.message);
        }
        finally {
            b.disabled = false;
        }
    };
    for (const person of ['YL', 'JN'])
        $('revoke' + person).onclick = async () => {
            if (!confirm('撤銷 ' + person + ' 所有裝置的登入？'))
                return;
            try {
                const d = await api('/admin/couple/revoke', { person });
                status('已撤銷 ' + d.revoked + ' 個登入憑證。');
            }
            catch (e) {
                status(e.message);
            }
        };
    $('reload').onclick = () => refresh().catch(e => status(e.message));
    $('logout').onclick = async () => {
        try {
            await api('/admin/logout', {});
            reset();
            status('已登出。');
        }
        catch (e) {
            reset();
            status('已清除本頁登入資料，但伺服器登出未確認；原憑證最遲一小時過期。');
        }
    };
})();

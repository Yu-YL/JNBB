'use strict';
(() => {
    const $ = id => document.getElementById(id), API = 'https://jnbb-api.yu-yl-19970805.workers.dev/couple/', KEY = 'jnbb-v5-couple-token';
    let token = '', state = null, busy = false, syncing = false, epoch = 0, lastMagic = '', cooldown = 0;
    try {
        token = localStorage.getItem(KEY) || '';
    }
    catch {
    }
    const dateFmt = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
    function save(t) {
        token = t;
        try {
            if (t)
                localStorage.setItem(KEY, t);
            else
                localStorage.removeItem(KEY);
        }
        catch {
            note('coupleStatus', '此裝置不允許儲存登入，關閉後可能需要重新登入。', true);
        }
    }
    function note(id, text, error = false) {
        $(id).textContent = text;
        $(id).dataset.error = String(error);
    }
    async function call(path, data) {
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
        try {
            const h = {};
            if (token)
                h.Authorization = 'Bearer ' + token;
            if (data !== undefined)
                h['Content-Type'] = 'application/json';
            const r = await fetch(API + path, { method: data === undefined ? 'GET' : 'POST', headers: h, body: data === undefined ? undefined : JSON.stringify(data), cache: 'no-store', signal: ctl.signal });
            const d = await r.json();
            if (!r.ok) {
                const e = Error(r.status === 401 ? '登入已失效或密碼不正確。' : r.status === 429 ? '操作太頻繁，請稍後再試。' : r.status === 503 ? '雙人雲端尚未設定完成。' : '雲端暫時無法使用。');
                e.code = r.status;
                throw e;
            }
            return d;
        }
        finally {
            clearTimeout(timer);
        }
    }
    function fail(e, id) {
        if (e.code === 401 && token) {
            save('');
            render(null);
        }
        note(id, e.code ? e.message : '無法確認雲端同步，請檢查網路再試。', true);
    }
    function render(s) {
        state = s;
        const member = !!s;
        $('coupleLogin').hidden = member;
        $('coupleMember').hidden = !member;
        $('coupleIdentity').textContent = member ? 'Hi, ' + s.person + ' ♡' : 'YL ♡ JN';
        for (const p of ['YL', 'JN']) {
            const count = s?.today_counts?.[p] || 0;
            $('heart' + p).classList.toggle('lit', !!s?.hearts?.[p]);
            $('heart' + p + 'Text').textContent = member ? count + ' 次想念' + (count === 0 && s.hearts[p] ? ' · 已點亮' : '') : '等待心意';
        }
        const both = !!(s?.hearts?.YL && s?.hearts?.JN);
        $('heartOrbit').classList.toggle('mutual', both);
        $('heartHeadline').textContent = both ? '原來，今天我們都在想著彼此。' : '兩顆心，同一份想念';
        $('heartDescription').textContent = both ? '相隔再遠，也有彼此的心意。' : '把今天的一份想念，留給最重要的人。';
        if (s?.magic_at && Date.now() / 1000 - s.magic_at <= 300 && String(s.magic_at) !== lastMagic) {
            lastMagic = String(s.magic_at);
            $('heartOrbit').classList.remove('magic');
            void $('heartOrbit').offsetWidth;
            $('heartOrbit').classList.add('magic');
            $('heartHeadline').textContent = '心有靈犀 ♡';
            $('heartDescription').textContent = '五分鐘內，我們剛好都想起了彼此。';
        }
        else if (!s || !s.magic_at || Date.now() / 1000 - s.magic_at > 300) {
            $('heartOrbit').classList.remove('magic');
        }
        else if ($('heartOrbit').classList.contains('magic')) {
            $('heartHeadline').textContent = '心有靈犀 ♡';
            $('heartDescription').textContent = '五分鐘內，我們剛好都想起了彼此。';
        }
        window.JNBBGarden?.grow(s?.waters || 0, s?.mutual_days || 0);
        $('waterCount').textContent = member ? `共同澆水 ${s.waters} 次 · 共同想念 ${s.mutual_days} 天` : '登入後一起養成愛情樹';
        $('waterButton').disabled = busy || !!s?.watered?.[s.person];
        $('waterButton').textContent = s?.watered?.[s.person] ? '今天已澆水 ♡' : member ? '為我們的樹澆水 ♡' : '登入一起種樹 ♡';
        if (!s) {
            $('heartHistory').replaceChildren();
            $('heartCalendar').replaceChildren();
            lastMagic = '';
            return;
        }
        $('sendHeart').textContent = s.person === 'YL' ? '想妳了 ♡' : '想你了 ♡';
        $('sendHeart').disabled = busy || Date.now() < cooldown;
        $('heartToday').textContent = (s.today_counts.YL || 0) + (s.today_counts.JN || 0);
        $('heartMutual').textContent = s.mutual_days;
        $('heartStreak').textContent = s.streak;
        const cal = $('heartCalendar');
        cal.replaceChildren();
        for (const d of s.calendar || []) {
            const n = document.createElement('div');
            n.className = 'v5-day' + (d.YL && d.JN ? ' both' : d.YL || d.JN ? ' one' : '') + (d.day === s.day ? ' today' : '');
            n.title = d.day + ' · ' + (d.YL && d.JN ? '共同想念' : d.YL || d.JN ? '一份想念' : '尚未想念');
            const a = document.createElement('span');
            a.textContent = d.day.slice(5).replace('-', '/');
            const b = document.createElement('b');
            b.textContent = d.YL && d.JN ? '♥' : d.YL || d.JN ? '♡' : '·';
            n.append(a, b);
            cal.append(n);
        }
        const history = $('heartHistory');
        history.replaceChildren();
        for (const e of s.recent || []) {
            const row = document.createElement('div');
            row.className = 'v5-event';
            const a = document.createElement('span');
            a.textContent = e.person + '  ♡  送出了一份想念';
            const b = document.createElement('time');
            b.textContent = dateFmt.format(new Date(e.created_at * 1000));
            row.append(a, b);
            history.append(row);
        }
        if (!history.children.length) {
            const n = document.createElement('p');
            n.className = 'v5-note';
            n.textContent = '還沒有想念紀錄，留下一份心意吧。';
            history.append(n);
        }
    }
    async function sync() {
        if (!token || busy || syncing || document.hidden)
            return;
        syncing = true;
        const e = epoch;
        try {
            const s = await call('state');
            if (e === epoch && !busy) {
                render(s);
                note('coupleStatus', '已同步 · UTC+8');
            }
        }
        catch (err) {
            if (e === epoch && !busy)
                fail(err, 'coupleStatus');
        }
        finally {
            syncing = false;
        }
    }
    $('coupleLogin').onsubmit = async (e) => {
        e.preventDefault();
        if (busy)
            return;
        busy = true;
        epoch++;
        const b = e.target.querySelector('button');
        b.disabled = true;
        const pw = $('couplePassword');
        try {
            if (!/^[0-9]{4}$/.test(pw.value)) {
                note('coupleStatus', '請輸入四位數字 PIN。', true);
                return;
            }
            const d = await call('login', { person: $('coupleRole').value, password: pw.value });
            save(d.token);
            render(d.state);
            note('coupleStatus', '登入成功 ♡ 此手機將記住你的身分。');
        }
        catch (err) {
            fail(err, 'coupleStatus');
        }
        finally {
            pw.value = '';
            busy = false;
            b.disabled = false;
            if (state)
                render(state);
        }
    };
    async function act(action) {
        if (busy || !state || !token)
            return;
        busy = true;
        epoch++;
        render(state);
        const id = action === 'water' ? 'waterStatus' : 'coupleStatus';
        try {
            const data = { action };
            if (action === 'heart')
                data.event_id = crypto.randomUUID();
            const s = await call('action', data);
            if (action === 'heart')
                cooldown = Date.now() + 10000;
            render(s);
            note(id, action === 'water' ? '已澆水，愛情樹又長大了一點 ♡' : '你的想念已儲存在雲端 ♡');
        }
        catch (err) {
            fail(err, id);
        }
        finally {
            busy = false;
            if (state)
                render(state);
        }
    }
    $('waterButton').onclick = () => {
        if (!state) {
            window.showLovePage('miss');
            $('coupleRole').focus();
            return;
        }
        window.JNBBGarden?.open();
        act('water');
    };
    $('sendHeart').onclick = () => act('heart');
    $('coupleLogout').onclick = async () => {
        if (busy)
            return;
        busy = true;
        epoch++;
        try {
            await call('logout', {});
            save('');
            render(null);
            note('coupleStatus', '已登出此裝置。');
        }
        catch (err) {
            fail(err, 'coupleStatus');
            if (token)
                note('coupleStatus', '雲端登出未確認，請連線後再試。', true);
        }
        finally {
            busy = false;
            if (state)
                render(state);
        }
    };
    render(null);
    sync();
    setInterval(sync, 20000);
    setInterval(() => {
        if (state && !busy && Date.now() >= cooldown)
            $('sendHeart').disabled = false;
    }, 1000);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden)
            sync();
    });
    window.addEventListener('focus', sync);
    window.addEventListener('hashchange', sync);
    window.addEventListener('storage', e => {
        if (e.key === KEY) {
            epoch++;
            token = e.newValue || '';
            render(null);
            sync();
        }
    });
})();

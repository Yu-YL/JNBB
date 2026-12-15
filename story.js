'use strict';
(() => {
    const ns = 'http://www.w3.org/2000/svg', by = id => document.getElementById(id);
    const tree = by('loveTree'), branches = by('treeBranches'), blooms = by('treeBlooms'), floats = by('treeFloat'), start = by('treeStart'), letter = by('letterWords');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function svg(tag, attrs, parent) {
        const n = document.createElementNS(ns, tag);
        Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
        parent.append(n);
        return n;
    }
    const branchPaths = [['M310 530 C307 465 332 382 311 293 C301 246 290 208 306 164', 23], ['M316 427 C280 355 217 312 167 253 C143 225 134 200 131 171', 12], ['M317 378 C360 326 415 290 456 220 C475 188 477 164 486 136', 11], ['M305 303 C274 257 246 207 209 157', 8], ['M314 326 C345 274 368 227 380 168', 8], ['M263 341 C205 326 163 314 112 272', 5], ['M365 313 C420 309 459 296 504 255', 5], ['M209 293 C183 255 181 216 175 185', 4], ['M407 275 C431 230 430 200 435 178', 4], ['M306 229 C324 193 342 176 354 132', 4]];
    branchPaths.forEach(([d, w], i) => {
        const n = svg('path', { d, fill: 'none', stroke: 'url(#branchTone)', 'stroke-width': w, 'stroke-linecap': 'round', class: 'tree-branch', pathLength: 1 }, branches);
        n.style.setProperty('--delay', `${i ? 350 + i * 70 : 0}ms`);
    });
    let rng = 945;
    function rnd() {
        rng = (rng * 1664525 + 1013904223) >>> 0;
        return rng / 4294967296;
    }
    const colors = ['#bd7883', '#d28b98', '#df9eab', '#e9b7bf', '#efc7c4', '#d9a497', '#f2d3c3', '#c68c91'];
    // Stable heart-shaped crown, no fluorescent colors or overflowing particles.
    const pts = [];
    while (pts.length < 420) {
        const x = rnd() * 2.24 - 1.12, y = rnd() * 2.3 - 1.12;
        if ((x * x + y * y - 1) ** 3 - x * x * y * y * y < 0)
            pts.push([x, y]);
    }
    pts.sort((a, b) => a[1] - b[1]);
    pts.forEach(([x, y], i) => {
        const px = 310 + x * 217, py = 273 - y * 178;
        const g = svg('g', { transform: `translate(${px.toFixed(2)} ${py.toFixed(2)})` }, blooms);
        const n = svg('use', { href: '#petalShape', fill: colors[Math.floor(rnd() * colors.length)], opacity: (.78 + rnd() * .22).toFixed(2), class: 'tree-petal' }, g);
        n.style.setProperty('--angle', `${rnd() * 80 - 40}deg`);
        n.style.setProperty('--size', `${.54 + rnd() * .69}`);
        n.style.setProperty('--delay', `${800 + i * 6 + rnd() * 240}ms`);
    });
    for (let i = 0; i < 12; i++) {
        const g = svg('g', { transform: `translate(${155 + rnd() * 310} ${230 + rnd() * 120})` }, floats);
        const n = svg('use', { href: '#petalShape', fill: colors[i % colors.length], class: 'floating-petal' }, g);
        n.style.setProperty('--drift', `${rnd() * 100 - 50}px`);
        n.style.setProperty('--duration', `${7 + rnd() * 8}s`);
        n.style.setProperty('--delay', `${3 + rnd() * 12}s`);
    }
    // Keep the original HTML text intact. Never hide individual characters
    // behind a CSS animation, which can be suspended on mobile browsers.
    const paragraphs = [...letter.querySelectorAll('p')];
    letter.style.visibility = 'hidden';
    function revealLetter() {
        letter.classList.add('revealed');
        letter.style.visibility = 'visible';
        for (const p of paragraphs) {
            p.style.opacity = '1';
            p.style.transform = 'none';
            p.style.animation = 'none';
        }
        if (!reduced && typeof letter.animate === 'function') {
            try {
                letter.animate([{ opacity: .65, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 600, easing: 'ease-out' });
            }
            catch (e) {
            }
        }
    }
    function openStory() {
        if (tree.classList.contains('grown')) {
            revealLetter();
            return;
        }
        tree.classList.add('grown');
        revealLetter();
        start.hidden = true;
        try {
            window.startLoveMusicOnce?.();
        }
        catch (e) {
        }
    }
    start.addEventListener('click', openStory);
    if (reduced)
        openStory();
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && tree.classList.contains('grown'))
            revealLetter();
    });
    const since = new Date('2024-05-10T19:14:00+08:00'); // One anniversary instant for both devices.
    function tick() {
        let seconds = Math.max(0, Math.floor((Date.now() - since.getTime()) / 1000));
        by('clockDays').textContent = Math.floor(seconds / 86400);
        by('clockHours').textContent = String(Math.floor(seconds % 86400 / 3600)).padStart(2, '0');
        by('clockMinutes').textContent = String(Math.floor(seconds % 3600 / 60)).padStart(2, '0');
        by('clockSeconds').textContent = String(seconds % 60).padStart(2, '0');
    }
    tick();
    setInterval(tick, 1000);
    const palettes = { spring: ['#bd7883', '#d28b98', '#df9eab', '#e9b7bf', '#efc7c4', '#d9a497', '#f2d3c3', '#c68c91'], summer: ['#719d80', '#9ab89a', '#b5c5a0', '#ced3ae', '#a7c3ac', '#e6d4a0', '#d6a9ad', '#88a88a'], autumn: ['#bb825e', '#d2a078', '#e5bd8d', '#d0a78e', '#b87972', '#c98f7d', '#f0d5ab', '#ac795f'], winter: ['#9aaec6', '#b8c8da', '#d7dce7', '#e8e6e8', '#b7a5c2', '#d4b1c0', '#f2efed', '#9daec1'] };
    const names = { spring: ['春 · 春日花信', '春天的花，和妳一樣溫柔。'], summer: ['夏 · 盛夏微光', '想和妳一起，把夏天過得慢一點。'], autumn: ['秋 · 秋日私語', '秋天的風，也想替我抱抱妳。'], winter: ['冬 · 冬日星雪', '冬天很冷，但想到妳就很暖。'] };
    const petals = [...blooms.children].map(g => g.querySelector('use'));
    const floating = [...floats.querySelectorAll('use')];
    const order = petals.map((_, i) => i).sort((a, b) => ((a * 197) % 420) - ((b * 197) % 420));
    let season = '', shown = 0;
    function paintSeason() {
        const m = new Date(Date.now() + 8 * 3600000).getUTCMonth() + 1;
        const s = m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
        if (s === season)
            return;
        season = s;
        const p = palettes[s];
        by('seasonLabel').textContent = names[s][0];
        by('seasonLine').textContent = names[s][1];
        by('gardenDock').style.setProperty('--season-color', p[0]);
        tree.querySelector('#treeHalo stop').setAttribute('stop-color', p[1]);
        [...petals, ...floating].forEach((n, i) => n.setAttribute('fill', p[(i * 7 + Math.floor(i / 7)) % p.length]));
    }
    function grow(waters, mutual) {
        const total = Math.max(0, Number(waters) || 0) + Math.max(0, Number(mutual) || 0);
        const count = Math.min(420, 280 + total);
        order.forEach((index, rank) => {
            const n = petals[index];
            n.parentElement.style.display = rank >= count ? 'none' : '';
            if (shown && rank >= shown && rank < count && tree.classList.contains('grown')) {
                n.style.animationDelay = '0ms';
            }
        });
        shown = count;
        by('growthBar').style.width = (count / 420 * 100) + '%';
        by('growthCount').textContent = Math.round(count / 420 * 100) + '%';
    }
    function alignSeed() {
        if (tree.clientHeight)
            start.style.top = (tree.offsetTop + tree.clientHeight * .48) + 'px';
    }
    alignSeed();
    if (typeof ResizeObserver !== 'undefined')
        new ResizeObserver(alignSeed).observe(tree);
    window.addEventListener('resize', alignSeed);
    window.JNBBGarden = { grow, open: openStory, paintSeason };
    paintSeason();
    grow(0, 0);
    setInterval(paintSeason, 60000);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden)
            paintSeason();
    });
})();

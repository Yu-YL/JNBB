'use strict';
const $ = id => document.getElementById(id), audio = $('bgMusic'), list = window.LOVE_PLAYLIST;
const get = (k, d) => {
    try {
        return JSON.parse(localStorage.getItem('yljn-v3-' + k)) ?? d;
    }
    catch {
        return d;
    }
};
const put = (k, v) => {
    try {
        localStorage.setItem('yljn-v3-' + k, JSON.stringify(v));
        return true;
    }
    catch {
        return false;
    }
};
let songIndex = 0, manualPause = false, dragging = false, playAttempt = 0;
const fmt = t => Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '0:00';
function updatePlayer() {
    $('currentTime').textContent = fmt(audio.currentTime);
    $('duration').textContent = fmt(audio.duration);
    if (!dragging)
        $('seekBar').value = audio.duration > 0 ? audio.currentTime / audio.duration * 100 : 0;
}
function renderQueue() {
    const box = $('tracks');
    box.replaceChildren();
    list.forEach((s, i) => {
        const b = document.createElement('button');
        b.textContent = (i === songIndex ? '♫  ' : '') + s.name;
        b.classList.toggle('active', i === songIndex);
        b.onclick = () => {
            manualPause = false;
            loadSong(i, true);
        };
        box.append(b);
    });
}
function play() {
    const attempt = ++playAttempt;
    return audio.play().then(() => {
        if (attempt === playAttempt) {
            $('playPauseBtn').title = '';
            document.querySelector('.player-label').textContent = 'OUR SOUNDTRACK';
        }
        return true;
    }).catch(() => {
        if (attempt === playAttempt && !manualPause) {
            $('playPauseBtn').title = '瀏覽器限制自動播放，點擊愛心或播放鍵即可';
            document.querySelector('.player-label').textContent = '點擊播放音樂';
        }
        return false;
    });
}
function loadSong(i, autoplay = false) {
    songIndex = (i + list.length) % list.length;
    const s = list[songIndex];
    audio.src = s.src;
    $('currentSong').textContent = s.name;
    $('coverImg').src = s.cover;
    updatePlayer();
    renderQueue();
    if (autoplay)
        play();
}
function toggleMusic() {
    if (audio.paused) {
        manualPause = false;
        play();
    }
    else {
        manualPause = true;
        playAttempt++;
        audio.autoplay = false;
        audio.pause();
    }
}
window.startLoveMusicOnce = () => {
    if (!manualPause && audio.paused)
        play();
};
$('playPauseBtn').onclick = toggleMusic;
$('prev').onclick = () => {
    manualPause = false;
    loadSong(songIndex - 1, true);
};
$('next').onclick = () => {
    manualPause = false;
    loadSong(songIndex + 1, true);
};
$('queueToggle').onclick = () => {
    $('queue').hidden = !$('queue').hidden;
    $('queueToggle').setAttribute('aria-expanded', String(!$('queue').hidden));
};
for (const event of ['play', 'pause', 'ended'])
    audio.addEventListener(event, () => {
        $('playPauseBtn').textContent = audio.paused ? '▶' : '⏸';
        $('playPauseBtn').setAttribute('aria-label', audio.paused ? '播放' : '暫停');
    });
audio.addEventListener('ended', () => loadSong(songIndex + 1, true));
for (const ev of ['timeupdate', 'loadedmetadata', 'durationchange'])
    audio.addEventListener(ev, updatePlayer);
$('seekBar').addEventListener('input', () => {
    if (Number.isFinite(audio.duration)) {
        audio.currentTime = +$('seekBar').value / 100 * audio.duration;
        updatePlayer();
    }
});
// 預設收合：不影響播放，也不因切換頁面而展開。
function setPlayerCompact(compact) {
    $('player').classList.toggle('compact', compact);
    const button = $('minimizePlayer');
    const label = compact ? '展開播放器' : '收合播放器';
    button.textContent = compact ? '⌃' : '⌄';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-expanded', String(!compact));
    if (compact) {
        $('queue').hidden = true;
        $('queueToggle').setAttribute('aria-expanded', 'false');
    }
}
$('minimizePlayer').onclick = () => {
    setPlayerCompact(!$('player').classList.contains('compact'));
};
// On every fresh page load, collapse on desktop and mobile alike.
setPlayerCompact(true);
window.addEventListener('pageshow', event => {
    if (event.persisted)
        setPlayerCompact(true);
});
loadSong(0);
play();
// Browsers may reject audible autoplay. Retry only on a real user gesture.
function resumeOnGesture(e) {
    if (!e.isTrusted || manualPause || !audio.paused)
        return;
    if (e.target.closest?.('#player,#queue, input, textarea, select'))
        return;
    window.startLoveMusicOnce();
}
document.addEventListener('click', resumeOnGesture, true);
document.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ')
        resumeOnGesture(e);
}, true);
// Only views change. The single audio element is never removed or reloaded by navigation.
const pages = ['story', 'photo', 'miss', 'guestbook'];
function showPage(page, writeHash = true) {
    if (!pages.includes(page))
        page = 'story';
    for (const p of pages)
        $(p).hidden = p !== page;
    document.querySelectorAll('[data-page]').forEach(b => {
        b.classList.toggle('active', b.dataset.page === page);
        b.setAttribute('aria-current', b.dataset.page === page ? 'page' : 'false');
    });
    if (writeHash && location.hash !== `#${page}`)
        history.pushState(null, '', `#${page}`);
    if (page === 'photo') {
        const g = $('photo');
        g.classList.remove('arrive');
        void g.offsetWidth;
        g.classList.add('arrive');
    }
    window.scrollTo(0, 0);
}
window.showLovePage = showPage;
document.querySelectorAll('[data-page]').forEach(b => b.onclick = () => {
    window.startLoveMusicOnce();
    showPage(b.dataset.page);
});
window.addEventListener('popstate', () => showPage(location.hash.slice(1), false));
window.addEventListener('hashchange', () => showPage(location.hash.slice(1), false));
let night = get('night', new Date().getHours() >= 18 || new Date().getHours() < 6);
function theme() {
    document.body.classList.toggle('night', night);
    $('theme').textContent = night ? '☼' : '☾';
    $('stars').replaceChildren();
    if (night)
        for (let i = 0; i < 100; i++) {
            const s = document.createElement('div');
            s.className = 'star';
            s.style.top = Math.random() * 100 + '%';
            s.style.left = Math.random() * 100 + '%';
            $('stars').append(s);
        }
}
$('theme').onclick = () => {
    night = !night;
    put('night', night);
    theme();
};
theme();
showPage(location.hash.slice(1), false);
// Scrapbook gallery: scattered polaroids instead of a strict grid.
const gallery = $('gallery');
const tapeStyles = ['warm', 'rose', 'peach', 'cream'];
function decorateGallery(order = [...document.querySelectorAll('.photo-wrapper')]) {
    order.forEach((b, i) => {
        const rotate = (Math.random() * 12 - 6).toFixed(2) + 'deg';
        const driftX = (Math.random() * 12 - 6).toFixed(1) + 'px';
        const driftY = (Math.random() * 16 - 8).toFixed(1) + 'px';
        b.style.setProperty('--rotate', rotate);
        b.style.setProperty('--drift-x', driftX);
        b.style.setProperty('--drift-y', driftY);
        b.style.setProperty('--i', i);
        b.dataset.tape = tapeStyles[i % tapeStyles.length];
        if (!b.querySelector('.photo-caption')) {
            const cap = document.createElement('span');
            cap.className = 'photo-caption';
            cap.textContent = `Our memories · ${String([...gallery.querySelectorAll('.photo-wrapper')].indexOf(b) + 1).padStart(2, '0')}`;
            b.append(cap);
        }
    });
}
function shuffleGallery() {
    const cards = [...gallery.querySelectorAll('.photo-wrapper')];
    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    cards.forEach(c => gallery.append(c));
    photoButtons = cards;
    decorateGallery(cards);
    gallery.classList.remove('reshuffle');
    void gallery.offsetWidth;
    gallery.classList.add('reshuffle');
}
// Photo viewer: one persistent dialog, no navigation or audio reload.
let photoButtons = [...document.querySelectorAll('.photo-wrapper')];
const lb = $('lightbox'), stage = $('lightStage'), large = $('lightImage');
decorateGallery(photoButtons);
$('shuffleGallery')?.addEventListener('click', () => {
    window.startLoveMusicOnce();
    shuffleGallery();
});
let activePhoto = 0, zoom = 1, panX = 0, panY = 0, lastFocus = null, pointers = new Map(), gesture = null;
function paintZoom() {
    large.style.transform = `translate(${panX}px,${panY}px) scale(${zoom})`;
    $('zoomReset').textContent = Math.round(zoom * 100) + '%';
    stage.classList.toggle('zoomed', zoom > 1);
}
function clampPan() {
    const x = Math.max(0, (large.clientWidth * zoom - stage.clientWidth) / 2), y = Math.max(0, (large.clientHeight * zoom - stage.clientHeight) / 2);
    panX = Math.max(-x, Math.min(x, panX));
    panY = Math.max(-y, Math.min(y, panY));
}
function changeZoom(z) {
    zoom = Math.max(1, Math.min(5, z));
    if (zoom === 1) {
        panX = panY = 0;
    }
    clampPan();
    paintZoom();
}
function displayPhoto(i) {
    activePhoto = (i + photoButtons.length) % photoButtons.length;
    const img = photoButtons[activePhoto].querySelector('img');
    large.src = img.src;
    large.alt = img.alt;
    $('lightCounter').textContent = `${String(activePhoto + 1).padStart(2, '0')} / ${String(photoButtons.length).padStart(2, '0')}`;
    panX = panY = 0;
    changeZoom(1);
    pointers.clear();
    gesture = null;
}
photoButtons.forEach((b, i) => {
    b.style.setProperty('--i', i);
    b.setAttribute('aria-label', `放大相片 ${i + 1}`);
    b.onclick = () => {
        window.startLoveMusicOnce();
        lastFocus = b;
        lb.showModal();
        document.body.classList.add('viewer-open');
        displayPhoto(photoButtons.indexOf(b));
        $('lightClose').focus();
    };
});
$('lightClose').onclick = () => lb.close();
lb.addEventListener('close', () => {
    document.body.classList.remove('viewer-open');
    pointers.clear();
    gesture = null;
    lastFocus?.focus({ preventScroll: true });
});
$('lightPrev').onclick = () => displayPhoto(activePhoto - 1);
$('lightNext').onclick = () => displayPhoto(activePhoto + 1);
$('zoomIn').onclick = () => changeZoom(zoom + .5);
$('zoomOut').onclick = () => changeZoom(zoom - .5);
$('zoomReset').onclick = () => changeZoom(1);
large.addEventListener('load', () => {
    clampPan();
    paintZoom();
});
window.addEventListener('resize', () => {
    clampPan();
    paintZoom();
});
lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') {
        e.preventDefault();
        displayPhoto(activePhoto - 1);
    }
    if (e.key === 'ArrowRight') {
        e.preventDefault();
        displayPhoto(activePhoto + 1);
    }
    if (e.key === '+')
        changeZoom(zoom + .5);
    if (e.key === '-')
        changeZoom(zoom - .5);
});
stage.addEventListener('wheel', e => {
    e.preventDefault();
    changeZoom(zoom * Math.exp(-e.deltaY * .002));
}, { passive: false });
stage.addEventListener('dblclick', () => changeZoom(zoom > 1 ? 1 : 2.5));
function distance() {
    const [a, b] = [...pointers.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}
stage.addEventListener('pointerdown', e => {
    if (e.button !== 0)
        return;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture = { distance: distance(), zoom, x: panX, y: panY, startX: e.clientX, startY: e.clientY };
});
stage.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId) || !gesture)
        return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && gesture.distance > 0) {
        changeZoom(gesture.zoom * distance() / gesture.distance);
    }
    else if (pointers.size === 1 && zoom > 1) {
        panX = gesture.x + e.clientX - gesture.startX;
        panY = gesture.y + e.clientY - gesture.startY;
        clampPan();
        paintZoom();
    }
});
function endPointer(e) {
    if (!pointers.has(e.pointerId))
        return;
    const swipe = gesture && pointers.size === 1 && zoom === 1 ? e.clientX - gesture.startX : 0;
    pointers.delete(e.pointerId);
    if (pointers.size) {
        const a = [...pointers.values()][0];
        gesture = { distance: distance(), zoom, x: panX, y: panY, startX: a.x, startY: a.y };
    }
    else {
        gesture = null;
        if (e.type === 'pointerup' && Math.abs(swipe) > 65)
            displayPhoto(activePhoto + (swipe > 0 ? -1 : 1));
    }
}
stage.addEventListener('pointerup', endPointer);
stage.addEventListener('pointercancel', endPointer);
stage.addEventListener('lostpointercapture', endPointer);
audio.addEventListener('play', () => $('player').classList.add('playing'));
audio.addEventListener('pause', () => $('player').classList.remove('playing'));

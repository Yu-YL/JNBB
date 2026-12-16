#!/usr/bin/env python3
"""Create an Android-only bundle from the public JNBB site. No website files changed."""
import argparse, json, re, shutil
from pathlib import Path
p=argparse.ArgumentParser(); p.add_argument('source',type=Path);p.add_argument('output',type=Path);p.add_argument('--version',required=True);a=p.parse_args()
src=a.source.resolve();out=a.output.resolve();overlay=Path(__file__).resolve().parent
if not re.fullmatch(r'[a-f0-9]{40}|builtin',a.version):raise SystemExit('Invalid version')
if out==src or out in src.parents or out.exists():raise SystemExit('Use an empty new output directory')
files=['index.html','admin.html','style.css','cloud.css','photo.css','couple.css','playlist.js','photos.js','gallery.js','app.js','story.js','cloud.js','couple.js','admin.js']
for f in files:
    if not (src/f).is_file():raise SystemExit('Missing website file: '+f)
out.mkdir(parents=True)
for f in files:shutil.copy2(src/f,out/f)
for folder in ['music','photo']:
    if not (src/folder).is_dir():raise SystemExit('Missing '+folder)
    dest=out/folder;dest.mkdir()
    for f in (src/folder).rglob('*'):
        if f.is_symlink():raise SystemExit('Symlink not allowed: '+str(f))
        if f.is_file() and f.suffix.lower() in {'.mp3','.m4a','.aac','.ogg','.wav','.flac','.jpg','.jpeg','.png','.webp','.gif','.avif','.svg','.mp4'}:
            d=dest/f.relative_to(src/folder);d.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(f,d)
for f in ['native-api.js','premium.css','premium.js','update.js']:shutil.copy2(overlay/f,out/f)
(out/'web-version.js').write_text('window.JNBB_WEB_VERSION = '+json.dumps(a.version)+';\n',encoding='utf-8')
for f in ['index.html','admin.html']:
    h=(out/f).read_text(encoding='utf-8')
    h=re.sub(r'<link\b[^>]*\brel=["\'](?:manifest|apple-touch-icon)["\'][^>]*>','',h,flags=re.I)
    h=re.sub(r'<script\b[^>]*\bsrc=["\'](?:pwa|native-api)\.js(?:\?[^"\']*)?["\'][^>]*>\s*</script>','',h,flags=re.I)
    h=h.replace('width=device-width,initial-scale=1','width=device-width,initial-scale=1,viewport-fit=cover')
    h=h.replace('</head>','    <script src="native-api.js"></script>\n'+('    <link rel="stylesheet" href="premium.css">\n' if f=='index.html' else '')+'</head>')
    if f=='index.html':
        for x in ['id="loveTree"','id="waterButton"','id="player"','id="minimizePlayer"','class="nav"']:
            if x not in h:raise SystemExit('Unsupported website layout: '+x)
        h=h.replace('</body>','    <script src="web-version.js"></script>\n    <script src="premium.js"></script>\n    <script src="update.js"></script>\n</body>')
    (out/f).write_text(h,encoding='utf-8')
# Do not fake state. Keep original D1 API and update only on confirmed writes.
c=out/'couple.js';s=c.read_text(encoding='utf-8')
old="        window.JNBBGarden?.grow(s?.waters || 0, s?.mutual_days || 0);"
new="""        // Offline display of the last confirmed tree totals (not a writable state).
        let cachedGarden = null;
        try {
            if (s) localStorage.setItem('yljn-confirmed-garden', JSON.stringify({waters:s.waters,mutual_days:s.mutual_days}));
            if (token && !s) cachedGarden=JSON.parse(localStorage.getItem('yljn-confirmed-garden')||'null');
            if (!token) localStorage.removeItem('yljn-confirmed-garden');
        } catch {}
        window.JNBBGarden?.grow(s?.waters ?? cachedGarden?.waters ?? 0, s?.mutual_days ?? cachedGarden?.mutual_days ?? 0);"""
if old not in s:raise SystemExit('Unsupported garden sync source; review couple.js')
s=s.replace(old,new,1)
s=s.replace(" : '登入後一起養成愛情樹';", " : cachedGarden ? `上次同步：共同澆水 ${cachedGarden.waters} 次` : '登入後一起養成愛情樹';",1)
# A real server response, and not repeated rendering, triggers watering particles.
old="            render(s);\n            note(id, action === 'water'"
new="            render(s);\n            if (action === 'water' && s.watered?.[s.person]) window.dispatchEvent(new CustomEvent('jnbb-water-confirmed', {detail:{both:!!(s.watered.YL && s.watered.JN)}}));\n            note(id, action === 'water'"
if old not in s:raise SystemExit('Unsupported watering action source')
s=s.replace(old,new,1)
# Hide browser-only push settings on native app, retaining browser/PWA service.
s=s.replace("        if (!('serviceWorker' in navigator)", "        if (window.Capacitor?.isNativePlatform?.()) {\n            note('reminderStatus', 'Android 原生推播尚未整合；每天 10:00 提醒請保留原本 PWA 訂閱。');\n            $('reminderToggle').textContent = '原生通知 · 尚未開放';\n            $('reminderToggle').disabled = true;\n            $('reminderTest').hidden = true;\n            return;\n        }\n        if (!('serviceWorker' in navigator)",1) if 'APK V1.0 尚未整合' not in s else s.replace('APK V1.0 尚未整合','APK 尚未整合')
c.write_text(s,encoding='utf-8')
print('Prepared',len(list(out.rglob('*'))),'entries')

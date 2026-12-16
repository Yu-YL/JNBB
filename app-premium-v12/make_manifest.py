#!/usr/bin/env python3
"""Publish a verified, immutable content manifest plus deduplicated file assets."""
import argparse, hashlib, json, re, shutil
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);p.add_argument('--version',required=True);a=p.parse_args()
assert re.fullmatch('[a-f0-9]{40}',a.version),'invalid commit version'
source=a.source.resolve();out=a.output.resolve()
if out.exists() or out==source or source in out.parents or out in source.parents:raise SystemExit('Use a fresh output directory outside source')
required=set('index.html admin.html style.css cloud.css photo.css couple.css playlist.js photos.js gallery.js app.js story.js cloud.js couple.js admin.js native-api.js premium.css premium.js update.js web-version.js'.split())
entries=[];total=0;out.mkdir(parents=True)
for f in sorted(source.rglob('*')):
    if f.is_symlink():raise SystemExit('Symlink not allowed')
    if not f.is_file():continue
    name=f.relative_to(source).as_posix();parts=name.split('/')
    if name not in required and not (len(parts)>1 and parts[0] in ('photo','music') and f.suffix.lower() in ('.mp3','.m4a','.aac','.ogg','.wav','.flac','.jpg','.jpeg','.png','.webp','.gif','.avif','.svg','.mp4')):raise SystemExit('Unexpected file: '+name)
    if len(name)>240 or '\\' in name or ':' in name or any(x.startswith('.') for x in parts):raise SystemExit('Unsupported file name: '+name)
    size=f.stat().st_size;total+=size
    if total>300*1024*1024 or len(entries)>=990:raise SystemExit('Content exceeds 300 MiB / 990 files')
    with f.open('rb') as h: digest=hashlib.file_digest(h,'sha256').hexdigest()
    dest=out/(digest+'.bin')
    if not dest.exists():shutil.copyfile(f,dest)
    entries.append({'path':name,'sha256':digest,'size':size})
if not required.issubset(x['path'] for x in entries):raise SystemExit('Missing core assets')
raw=json.dumps({'schema':2,'version':a.version,'files':entries},ensure_ascii=False,separators=(',',':')).encode('utf-8');(out/'manifest.json').write_bytes(raw)
print(json.dumps({'schema':2,'version':a.version,'minNative':2,'manifestSha256':hashlib.sha256(raw).hexdigest()},separators=(',',':')))

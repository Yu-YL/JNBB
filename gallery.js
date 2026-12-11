/* Gallery rendering. Keep the photo list in photos.js. */
(() => {
  'use strict';
  const gallery = document.getElementById('gallery');
  const lightImage = document.getElementById('lightImage');
  const lightCaption = document.getElementById('lightCaption');
  const captions = new Map();
  const photos = Array.isArray(window.JNBB_PHOTOS) ? window.JNBB_PHOTOS : [];
  const fragment = document.createDocumentFragment();
  for (const photo of photos) {
    if (!photo || typeof photo.file !== 'string' || !photo.file.trim() || /[\\/]/.test(photo.file) || !/\.(?:jpe?g|png|webp|gif|avif)$/i.test(photo.file)) continue;
    const file = photo.file;
    const caption = typeof photo.caption === 'string' ? photo.caption.trim() : '';
    const src = new URL('photo/' + encodeURIComponent(file), document.baseURI).href;
    if (captions.has(src)) continue;
    captions.set(src, caption);
    const card = document.createElement('button');
    card.className = 'photo-wrapper';
    card.type = 'button';
    card.setAttribute('aria-label', '放大相片：' + caption);
    const image = document.createElement('img');
    image.src = src;
    image.alt = typeof photo.alt === 'string' ? photo.alt : '我們的回憶相片';
    image.loading = 'lazy';
    image.decoding = 'async';
    const expand = document.createElement('span');
    expand.className = 'photo-expand';
    expand.setAttribute('aria-hidden', 'true');
    expand.textContent = '↗';
    const note = document.createElement('span');
    note.className = 'photo-caption';
    note.textContent = caption;
    card.append(image, expand, note);
    fragment.append(card);
  }
  gallery.replaceChildren(fragment);
  if (!captions.size) {
    gallery.textContent = '相簿準備中 ♡';
    document.getElementById('shuffleGallery').hidden = true;
  }
  function updateCaption() { lightCaption.textContent = captions.get(lightImage.src) || ''; }
  new MutationObserver(updateCaption).observe(lightImage, {attributes:true, attributeFilter:['src']});
  updateCaption();
})();

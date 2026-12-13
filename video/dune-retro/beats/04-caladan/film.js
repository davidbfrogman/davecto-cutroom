/* film.js (dune-retro): play a movie clip inside a beat as a strip of frames, on twos.
   The clips are pre-cut with ffmpeg into f/<name>-000.jpg … at 15 fps (already retimed to the beat), so the
   preview, lint, frames and render all show the same picture on the same frame: no <video> element to sync.
   Every frame is stacked in one box and loaded up front; R.every shows one at a time.

   R.film(name, n, a, b, { x, y, w, h, parent, layer, fit, pos, hold })
     name/n  f/<name>-000.jpg … f/<name>-(n-1).jpg
     a, b    absolute video times: frame 0 shows at a, the strip runs at 15 fps and holds its last frame to b
     fit     'cover' (default) or 'contain'; pos = object-position
   Returns the box (start it hidden with R.show/R.open on the parent window, or pass cls 'h'). */
(function () {
  const css = document.createElement('style');
  css.textContent = `.film { overflow: hidden; background: var(--ink); }
    .film > img { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; display: block; }`;
  document.head.append(css);
  R.film = (name, n, a, b, { fit = 'cover', pos = '50% 50%', cls = '', ...g } = {}) => {
    const box = R.box(`film ${cls}`, g);
    const imgs = [];
    for (let i = 0; i < n; i++) {
      const im = document.createElement('img');
      im.decoding = 'sync';
      im.src = `f/${name}-${String(i).padStart(3, '0')}.jpg`;
      im.style.objectFit = fit; im.style.objectPosition = pos;
      box.append(im); imgs.push(im);
    }
    imgs[0].style.opacity = 1;
    let cur = 0;
    R.every(a, b, t => {
      const k = Math.max(0, Math.min(n - 1, Math.floor((t - a) * R.FPS2 + 1e-6)));
      if (k === cur) return;
      imgs[cur].style.opacity = 0; imgs[k].style.opacity = 1; cur = k;
    });
    return box;
  };
})();

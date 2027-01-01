/* pd.js: this video's helpers (pred: three AI predictions for 2027, each backed by a stat on screen).
   Loads after retro.js, sw.js, rebels.js, crew.js, chewie.js, falcon.js, np.js. Master copy at the project root;
   ./sync.sh copies it into each beat folder that names it.
   Cast through the video: stormtroopers = the AI bros (they always miss), R2 = your pocket demo, Mando = the hiring
   bounty, the Falcon = open weights vs the Star Destroyer = the big labs, Chewie = the engineer tuning the GPUs.
   PD.stars(parent, { w, h, n, seed, a, b, speed, streak })  a star field drifting left a→b (streak: from this time the
                                  stars stretch into hyperspace lines)
   PD.land(el, at, { sfx, vol, layer })  start hidden, show at `at` with a sound
   PD.spr(rows, o)                NP.spr that lands at o.at
   PD.cast(poses, fn, o)          TK.box of several poses (fn(pose) → rows), lands at o.at; TK.pose picks them
   PD.tag(cls, html, t, o)        a tag / stamp / line of type that lands at t with a sound (default pop)
   PD.proof(parent, src, t, o)    the receipt for a stat: an ink "(Proof)" chip + the source in mono, lands with a tick
                                  (t null = shown with its parent; o.dark on ink; o.col = source under the chip)
   PD.hbar(parent, { x, y, w, h, a, b, to, max, label, fmt, cls })  a bar filling 0→to (of max) from a to b with its
                                  number counting beside it (on twos); returns { el, fill, num }
   PD.route(parent, pts, a, b, { cls, th })  a line drawn along pts (u) from a to b, stays drawn
   PD.walk(el, pts, a, b, { ox, oy })  move el along pts at an even speed from a to b (ox/oy = el's centre offset)
   PD.TITLE / PD.title(at)        the video's title (beats 01 and 02, layer 'title', in front, lower half). Change the
                                  words in PD.TITLE, then ./sync.sh: both beats pick it up. <b> = pink. */
(() => {
  function stars(parent, { w, h, n = 36, seed = 5, a, b, speed = 2, streak = null }) {
    R.seed(seed);
    const S = Array.from({ length: n }, () => ({ x: R.rnd() * w, y: R.rnd() * h, v: .4 + R.rnd() }));
    S.forEach(s => { s.el = R.box('st', { parent, x: s.x, y: s.y, w: .45 }); s.el.dataset.bleed = ''; s.el.style.opacity = (.3 + s.v * .4).toFixed(2); });
    R.every(a, b, t => S.forEach(s => {
      const k = streak != null && t > streak ? Math.min(1, (t - streak) / .5) : 0;
      const sp = speed * (1 + k * 9);
      const x = ((s.x - (t - a) * sp * s.v) % w + w) % w;
      s.el.style.left = R.u(x.toFixed(2));
      s.el.style.width = R.u((.45 + k * 7 * s.v).toFixed(2));
    }));
  }
  const land = (el, at, { sfx, vol = -9, layer } = {}) => { if (at == null) return el; el.classList.add('h'); R.show(el, at); if (sfx) R.sfx(sfx, at, { vol, layer: layer || el._layer }); return el; };
  const spr = (rows, o) => land(NP.spr(rows, o), o.at, o);
  function cast(poses, fn, o) {
    const el = TK.box(poses.map(p => fn(p)), o);
    el._names = poses.map(String);
    return land(el, o.at, o);
  }
  const tag = (cls, html, t, o = {}) => land(R.box(cls, { ...o, html }), t, { sfx: 'pop', ...o });
  function proof(parent, src, t, { x, y, layer, vol = -14, sfx = 'tick', dark = false, col = false } = {}) {
    const el = R.box('proof' + (dark ? ' dk' : '') + (col ? ' col' : ''), { parent, x, y, layer, html: `<b>(Proof)</b><span>${src}</span>` });
    return land(el, t, { sfx, vol, layer });
  }
  function hbar(parent, { x, y, w, h = 4, a, b, to, max = 100, label = '', fmt = v => Math.round(v) + '%', cls = '', layer }) {
    const el = R.box('hbar ' + cls, { parent, x, y, w, h, layer });
    const fill = R.box('fill', { parent: el, x: 0, y: 0, w: 0, h });
    const num = R.box('hnum', { parent, x: x + 1, y: y + h + .9, html: label ? `<i>${label}</i> ${fmt(0)}` : fmt(0), layer });
    R.every(a, b + R.F, t => {
      const k = R.clamp((t - a) / (b - a), 0, 1), v = to * k;
      fill.style.width = R.u((w * v / max).toFixed(2));
      num.innerHTML = label ? `<i>${label}</i> ${fmt(v)}` : fmt(v);
    });
    return { el, fill, num };
  }
  function route(parent, pts, a, b, { cls = 'seg2', th = .8, layer } = {}) {
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = d[d.length - 1] || 1;
    const segs = pts.slice(1).map((p, i) => {
      const q = pts[i], el = R.box(cls, { parent, x: Math.min(p[0], q[0]) - th / 2, y: Math.min(p[1], q[1]) - th / 2, w: th, h: th, layer });
      el.style.display = 'none';
      return { el, q, p, d0: d[i], d1: d[i + 1] };
    });
    const draw = t => {
      const k = R.clamp((t - a) / (b - a), 0, 1) * L;
      segs.forEach(s => {
        if (k <= s.d0) { s.el.style.display = 'none'; return; }
        const f = Math.min(1, (k - s.d0) / (s.d1 - s.d0 || 1)), ex = s.q[0] + (s.p[0] - s.q[0]) * f, ey = s.q[1] + (s.p[1] - s.q[1]) * f;
        s.el.style.display = '';
        s.el.style.left = R.u((Math.min(s.q[0], ex) - th / 2).toFixed(2)); s.el.style.top = R.u((Math.min(s.q[1], ey) - th / 2).toFixed(2));
        s.el.style.width = R.u((Math.abs(ex - s.q[0]) + th).toFixed(2)); s.el.style.height = R.u((Math.abs(ey - s.q[1]) + th).toFixed(2));
      });
    };
    R.every(a, b + R.F, draw);
    return segs.map(s => s.el);
  }
  function walk(el, pts, a, b, { ox = 0, oy = 0 } = {}) {
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = d[d.length - 1] || 1, ts = d.map(v => a + (b - a) * v / L);
    R.path(el, pts.map((p, i) => [ts[i], p[0] - ox, p[1] - oy]));
    return ts;
  }
  const TITLE = ['3 AI Predictions', 'I’m Betting on in <b>2027</b>'];
  const title = at => land(R.box('ttl', { x: 9, y: 122, layer: 'title',
    html: TITLE.map((t, i) => `<span class="${i ? 'b' : 'a'}">${t}</span>`).join('') }), at);
  window.PD = { stars, land, spr, cast, tag, proof, hbar, route, walk, TITLE, title };
})();

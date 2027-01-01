/* rt.js: this video's helpers and props (Rattle: Anthropic's own language that proves code correct). Loads after
   retro.js, sw.js, rebels.js, crew.js, chewie.js, np.js. Master copy at the project root; sync.sh copies it into
   each beat folder that names it.
   RT.stars(parent, { w, h, n, seed, a, b, warp, speed, dir })  a star field running a→b; warp(t) 0..1 stretches the
                                 stars into streaks; dir 'x' (default, flowing left) or 'y' (flowing down)
   RT.land(el, at, { sfx, vol, layer })  start hidden, show at `at` with a sound
   RT.spr(rows, o)              NP.spr that lands at o.at (if given)
   RT.cast(poses, fn, o)        TK.box of several poses (TK.pose checks the names), lands at o.at
   RT.tag(cls, html, t, o)      a tag / stamp that lands at t with a sound (default pop)
   Props (rows for R.pix; palette: kit k p n w + sw.js H J U Q):
   RT.pump()      22 × 46  an old petrol pump: pink globe, dial window, hose hook
   RT.bridge()    84 × 28  a stone arch bridge, side on: railing, deck, three arches, four piers
   RT.tree()      15 × 20  a Christmas tree, ink and greys with pink baubles (icon: draw lowres)
   RT.lock()      12 × 15  a padlock, pink body (icon)
   RT.coin()       9 × 9   a coin (icon)
   RT.sun()        9 × 9   a sun disc (icon) */
(() => {
  function grid(W, H) {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (r, c, v) => { r = Math.round(r); c = Math.round(c); if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = v; };
    const rect = (r0, c0, r1, c1, v) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(r, c, v); };
    const disc = (cr, cc, rad, v) => { for (let r = -rad; r <= rad; r++) for (let c = -rad; c <= rad; c++) if (r * r + c * c <= rad * rad + rad * .6) put(cr + r, cc + c, v); };
    const rows = () => g.map(r => r.join(''));
    return { g, put, rect, disc, rows };
  }

  function stars(parent, { w, h, n = 40, seed = 5, a, b, warp = () => 0, speed = 3, dir = 'x' }) {
    R.seed(seed);
    const S = Array.from({ length: n }, () => ({ x: R.rnd() * w, y: R.rnd() * h, v: .4 + R.rnd() }));
    S.forEach(s => { s.el = R.box('st', { parent, x: s.x, y: s.y, w: .45 }); s.el.dataset.bleed = ''; s.el.style.opacity = (.35 + s.v * .45).toFixed(2); });
    R.every(a, b, t => {
      const k = warp(t);
      S.forEach(s => {
        const L = .45 + k * 30 * s.v;
        if (dir === 'y') {
          const span = h + L, y = ((s.y + (t - a) * speed * s.v * (1 + k * 14)) % span + span) % span - L;
          s.el.style.top = R.u(y.toFixed(2)); s.el.style.height = R.u(L.toFixed(2)); s.el.style.width = R.u(.45);
        } else {
          const span = w + L, x = ((s.x - (t - a) * speed * s.v * (1 + k * 14)) % span + span) % span - L;
          s.el.style.left = R.u(x.toFixed(2)); s.el.style.width = R.u(L.toFixed(2));
        }
      });
    });
  }
  const land = (el, at, { sfx, vol = -9, layer } = {}) => { if (at == null) return el; el.classList.add('h'); R.show(el, at); if (sfx) R.sfx(sfx, at, { vol, layer: layer || el._layer }); return el; };
  const spr = (rows, o) => land(NP.spr(rows, o), o.at, o);
  function cast(poses, fn, o) {
    const el = TK.box(poses.map(p => o.flip ? TK.flipH(fn(p)) : fn(p)), o);
    el._names = poses.map(String);
    return land(el, o.at, o);
  }
  const pose0 = TK.pose;
  TK.pose = (el, plan, end) => {
    for (const [, w] of plan) for (const n of String(w).split('|')) if (!el._names.includes(n)) throw new Error(`TK.pose: no pose "${n}" (${el._names.join(' ')})`);
    pose0(el, plan, end);
  };
  const tag = (cls, html, t, o = {}) => land(R.box(cls, { ...o, html }), t, { sfx: 'pop', ...o });

  /* ---------- props ---------- */
  function pump() {
    const { put, rect, disc, rows } = grid(22, 46);
    disc(6, 9, 6, 'k'); disc(6, 9, 5, 'n'); rect(3, 6, 4, 8, 'p'); rect(5, 5, 5, 5, 'p');          // the globe
    rect(12, 7, 13, 11, 'k');                                                                         // its neck
    rect(14, 2, 42, 16, 'k'); rect(15, 3, 41, 15, 'w');                                               // the body
    rect(17, 5, 23, 13, 'k'); rect(18, 6, 22, 12, 'p');                                               // dial window
    [[19, 7], [19, 9], [19, 11], [21, 7], [21, 9], [21, 11]].forEach(([r, c]) => put(r, c, 'k'));       // digits
    rect(26, 3, 27, 15, 'n');                                                                         // pink band
    rect(30, 5, 38, 13, 'H'); rect(30, 5, 30, 13, 'U'); rect(34, 5, 34, 13, 'U');                     // panel
    rect(43, 0, 45, 18, 'k');                                                                         // plinth
    rect(18, 17, 26, 18, 'k'); rect(20, 19, 24, 19, 'U');                                             // hose hook
    for (let r = 27; r <= 44; r++) put(r, 18 + Math.round(Math.sin(r / 3) * 1.5), 'k');               // hose down the side
    return rows();
  }
  function bridge() {
    const W = 84, H = 28, { put, rect, rows } = grid(W, H);
    for (let c = 0; c < W; c += 3) rect(0, c, 3, c, 'k');                                             // railing posts
    rect(0, 0, 0, W - 1, 'k');                                                                        // rail
    rect(4, 0, 7, W - 1, 'k'); rect(5, 0, 6, W - 1, 'J');                                             // deck
    const piers = [0, 27, 55, W - 4];
    piers.forEach(p => rect(8, p, H - 1, p + 3, 'U'));
    for (let s = 0; s < 3; s++) {                                                                     // spandrels over each arch
      const a = piers[s] + 4, b = piers[s + 1] - 1, cx = (a + b) / 2, half = (b - a + 1) / 2;
      for (let c = a; c <= b; c++) {
        const k = (c - cx) / half, top = 8 + Math.round(15 * Math.sqrt(Math.max(0, 1 - k * k)));
        for (let r = 8; r < Math.min(top, H); r++) put(r, c, (r + c) % 4 === 0 ? 'J' : 'w');
        put(Math.min(top, H - 1), c, 'k');
      }
    }
    piers.forEach(p => { for (let r = 9; r < H; r += 3) put(r, p + 1 + (r % 2), 'k'); });             // stone courses
    return rows();
  }
  function tree() {
    const { put, rect, rows } = grid(15, 20);
    for (let r = 1; r <= 16; r++) { const hw = Math.floor((r % 5 + r / 2.4) * .9); rect(r, 7 - hw, r, 7 + hw, r % 5 === 0 ? 'U' : 'k'); }
    put(0, 7, 'n'); rect(1, 6, 1, 8, 'n');
    [[5, 6], [8, 9], [10, 4], [13, 10], [14, 5], [11, 7]].forEach(([r, c]) => put(r, c, 'n'));
    rect(17, 6, 19, 8, 'J');
    return rows();
  }
  function lock() {
    const { put, rect, rows } = grid(12, 15);
    rect(0, 3, 0, 8, 'k'); rect(1, 2, 6, 2, 'k'); rect(1, 9, 6, 9, 'k');
    rect(6, 0, 14, 11, 'k'); rect(7, 1, 13, 10, 'n'); rect(9, 5, 11, 6, 'k'); put(12, 5, 'k'); put(12, 6, 'k');
    return rows();
  }
  function coin() {
    const { rect, disc, rows } = grid(9, 9);
    disc(4, 4, 4, 'k'); disc(4, 4, 3, 'n'); rect(2, 4, 6, 4, 'k'); rect(2, 3, 2, 5, 'k'); rect(6, 3, 6, 5, 'k');
    return rows();
  }
  function sun() { const { disc, rows } = grid(9, 9); disc(4, 4, 4, 'n'); return rows(); }

  window.RT = { stars, land, spr, cast, tag, pump, bridge, tree, lock, coin, sun };
})();

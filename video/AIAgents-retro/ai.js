/* ai.js: this video's helpers and props (AIAgents: "three AI agents to build before you hire anyone" = three crew
   members you hire: a Jawa trader (content strategist), Mando (lead hunter), Chewie (co-founder / co-pilot)).
   Loads after retro.js, sw.js, rebels.js, crew.js, chewie.js, np.js. Master copy at the project root; sync.sh copies
   it into each beat folder that names it.
   AI.stars(parent, { w, h, n, seed, a, b, warp, speed, dir })  a star field running a→b; warp(t) 0..1 stretches the
                                 stars into streaks; dir 'x' (default, flowing left) or 'y' (flowing down)
   AI.land(el, at, { sfx, vol, layer })  start hidden, show at `at` with a sound
   AI.spr(rows, o)              NP.spr that lands at o.at (if given)
   AI.cast(poses, fn, o)        TK.box of several poses (TK.pose checks the names), lands at o.at
   AI.tag(cls, html, t, o)      a tag / stamp that lands at t with a sound (default pop)
   AI.hire(parent, n, { x, y, layer })  the HIRE 0n chip
   AI.TITLE / AI.title(at, { sfx })   the video's title (beats 01 and 02, layer 'title', in front, below the chest).
                                 Change the words in AI.TITLE, then ./sync.sh: both beats pick it up.
   Props (rows for R.pix; palette: kit k p n w + sw.js H J U Q):
   AI.fob()       16 × 30  Mando's tracking fob: grey body, antenna, a pink lamp row (icon)
   AI.saber()     8 × 40   a lightsaber standing up: grey hilt, pink blade
   AI.folder()    22 × 16  a manila folder, ink outline, pink tab (icon)
   AI.plug()      10 × 16  a power plug, prongs up (icon)
   AI.crate()     14 × 12  a cargo crate (icon)
   AI.planet(v)   18 × 18  a planet disc in v with a ring band (icon) */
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
  function fob() {
    const { rect, put, rows } = grid(16, 30);
    rect(0, 7, 9, 8, 'k'); rect(0, 6, 1, 9, 'k');                         // antenna
    rect(10, 1, 29, 14, 'k'); rect(11, 2, 28, 13, 'J');
    rect(13, 4, 19, 11, 'k'); rect(14, 5, 18, 10, 'Q');                   // screen
    rect(22, 3, 23, 4, 'n'); rect(22, 7, 23, 8, 'n'); rect(22, 11, 23, 12, 'n');
    rect(26, 4, 26, 11, 'U');
    put(16, 7, 'n'); put(16, 8, 'n');
    return rows();
  }
  function saber() {
    const { rect, rows } = grid(8, 40);
    rect(0, 2, 27, 5, 'n'); rect(0, 3, 27, 4, 'p');
    rect(28, 1, 29, 6, 'k'); rect(30, 2, 39, 5, 'J'); for (const r of [31, 33, 35]) rect(r, 2, r, 5, 'k'); rect(37, 1, 39, 6, 'k');
    return rows();
  }
  function folder() {
    const { rect, rows } = grid(22, 16);
    rect(0, 1, 2, 9, 'k'); rect(1, 2, 2, 8, 'n');
    rect(3, 0, 15, 21, 'k'); rect(4, 1, 14, 20, 'H'); rect(6, 1, 6, 20, 'J');
    return rows();
  }
  function plug() {
    const { rect, rows } = grid(10, 16);
    rect(0, 2, 4, 3, 'k'); rect(0, 6, 4, 7, 'k');
    rect(5, 0, 11, 9, 'k'); rect(6, 1, 10, 8, 'J'); rect(12, 3, 15, 6, 'k');
    return rows();
  }
  function crate() {
    const { rect, put, rows } = grid(14, 12);
    rect(0, 0, 11, 13, 'k'); rect(1, 1, 10, 12, 'H');
    for (let i = 0; i < 10; i++) { put(1 + i, 2 + i, 'k'); put(1 + i, 1 + i, 'J'); }
    rect(1, 1, 1, 12, 'J');
    return rows();
  }
  function planet(v = 'J') {
    const { disc, rect, put, rows } = grid(18, 18);
    disc(9, 9, 7, v);
    for (let c = 0; c < 18; c++) { put(9 + Math.round((c - 9) * .28), c, 'k'); }
    rect(4, 5, 5, 7, 'p');
    return rows();
  }
  const TITLE = ['<b>3</b> AI agents', 'you can run today'];   // every line but the last is big (l1), the last is l2
  const title = (at, { sfx = false, vol = -12 } = {}) => land(R.box('hdl ttl h', { x: 9, y: 113, layer: 'title',
    html: TITLE.map((s, i) => `<span class="${i < TITLE.length - 1 ? 'l1' : 'l2'}">${s}</span>`).join('') }), at, { sfx, vol, layer: 'title' });
  const hire = (parent, n, o = {}) => R.box('tag inv', { parent, ...o, html: `HIRE 0${n}` });
  window.AI = { TITLE, title, stars, land, spr, cast, tag, hire, fob, saber, folder, plug, crate, planet };
})();

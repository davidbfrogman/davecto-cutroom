/* cg.js: this video's helpers and props (cgtennis: "code-base archaeology". The AI is a stormtrooper searching
   Mos Eisley door to door for one building; codegraph is R2 with the plans: a map, then one direct route).
   Loads after retro.js, sw.js, rebels.js, crew.js, chewie.js, np.js. Master copy at the project root; sync.sh copies
   it into each beat folder that names it.
   CG.stars(parent, { w, h, n, seed, a, b, speed })  a star field drifting left from a to b
   CG.land(el, at, { sfx, vol, layer })  start hidden, show at `at` with a sound
   CG.spr(rows, o)                NP.spr that lands at o.at (if given)
   CG.cast(poses, fn, o)          TK.box of several poses (TK.pose checks the names), lands at o.at
   CG.tag(cls, html, t, o)        a tag / stamp that lands at t with a sound (default pop)
   CG.city(parent, { x, y, w, h, cols, rows, holo, tgt: [c, r], layer })  top-down Mos Eisley: sand, roads, square huts
                                  with a round dome and a door. Returns { el, huts: [{ el, c, r, dx, dy }], ry(r), vx(c),
                                  door(c, r) → [x, y] } (points in the parent's u, on the road in front of each door).
   CG.walk(el, pts, a, b, { size })  move a marker along pts (u) at an even speed from a to b; returns the time it
                                  reaches each point
   CG.route(parent, pts, a, b, { cls, th })  draw a line along pts from a to b (on twos), stays drawn
   CG.marker(parent, x, y, o)     the AI dot (pink square, paper rim), centred on x, y
   CG.TITLE / CG.title(at)        the video's title (beats 01 and 02, layer 'title', in front, below the chest). Change
                                  the words in CG.TITLE, then ./sync.sh: both beats pick it up. <b> = pink.
   Props (rows for R.pix; palette: kit k p n w + sw.js H J): CG.doc() 10 × 12 document icon, CG.map() 16 × 12 folded map
   icon with a pink route. */
(() => {
  function grid(W, H) {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (r, c, v) => { r = Math.round(r); c = Math.round(c); if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = v; };
    const rect = (r0, c0, r1, c1, v) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(r, c, v); };
    return { g, put, rect, rows: () => g.map(r => r.join('')) };
  }

  function stars(parent, { w, h, n = 36, seed = 5, a, b, speed = 2 }) {
    R.seed(seed);
    const S = Array.from({ length: n }, () => ({ x: R.rnd() * w, y: R.rnd() * h, v: .4 + R.rnd() }));
    S.forEach(s => { s.el = R.box('st', { parent, x: s.x, y: s.y, w: .45 }); s.el.dataset.bleed = ''; s.el.style.opacity = (.3 + s.v * .4).toFixed(2); });
    R.every(a, b, t => S.forEach(s => { const x = ((s.x - (t - a) * speed * s.v) % w + w) % w; s.el.style.left = R.u(x.toFixed(2)); }));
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

  /* ---------- the city ---------- */
  function city(parent, { x, y, w, h, cols = 7, rows = 3, holo = false, tgt = null, layer } = {}) {
    const el = R.box('sandf' + (holo ? ' holo' : ''), { parent, x, y, w, h, layer });
    const cw = w / cols, ch = h / rows;
    const ry = r => r * ch + ch * .86, vx = c => c * cw;
    for (let r = 0; r < rows; r++) R.box('rd', { parent: el, x: 0, y: ry(r) - ch * .1, w, h: ch * .2 });
    for (let c = 0; c <= cols; c++) R.box('rd', { parent: el, x: vx(c) - cw * .09, y: 0, w: cw * .18, h });
    const huts = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const hut = R.box('hut', { parent: el, x: c * cw + cw * .17, y: r * ch + ch * .1, w: cw * .66, h: ch * .58, html: '<i></i><b></b>' });
      if (tgt && tgt[0] === c && tgt[1] === r) hut.classList.add('tgt0');
      huts.push({ el: hut, c, r, dx: x + c * cw + cw / 2, dy: y + ry(r) });
    }
    const door = (c, r) => [x + c * cw + cw / 2, y + ry(r)];
    return { el, huts, cw, ch, ry: r => y + ry(r), vx: c => x + vx(c), door, hut: (c, r) => huts[r * cols + c] };
  }
  function marker(parent, x, y, o = {}) { return R.box('ai', { parent, x: x - 1.55, y: y - 1.55, ...o }); }
  function walk(el, pts, a, b) {
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = d[d.length - 1] || 1, ts = d.map(v => a + (b - a) * v / L);
    R.path(el, pts.map((p, i) => [ts[i], p[0] - 1.55, p[1] - 1.55]));
    return ts;
  }
  function route(parent, pts, a, b, { cls = 'seg', th = .8, layer } = {}) {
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

  /* ---------- props ---------- */
  function doc() {
    const { rect, put, rows } = grid(10, 12);
    rect(0, 0, 11, 9, 'k'); rect(1, 1, 10, 8, 'p');
    rect(0, 7, 2, 9, '.'); put(0, 6, 'k'); put(1, 7, 'k'); put(2, 8, 'k'); put(2, 9, 'k'); put(1, 6, 'k'); put(2, 7, 'k');
    for (const r of [4, 6, 8]) rect(r, 2, r, r === 8 ? 5 : 7, 'w');
    rect(4, 2, 4, 4, 'n');
    return rows();
  }
  function map() {
    const { rect, put, rows } = grid(16, 12);
    rect(0, 0, 11, 15, 'k'); rect(1, 1, 10, 4, 'p'); rect(1, 6, 10, 9, 'H'); rect(1, 11, 10, 14, 'p');
    [[8, 2], [7, 3], [6, 4], [6, 6], [5, 7], [4, 8], [4, 9], [3, 11], [3, 12], [2, 13]].forEach(([r, c]) => put(r, c, 'n'));
    rect(1, 13, 2, 14, 'n');
    return rows();
  }
  const TITLE = ['How to Stop Wasting', 'Your <b>AI Tokens</b>'];
  const title = at => land(R.box('hdl ttl2 h', { x: 9, y: 112, layer: 'title',
    html: TITLE.map((s, i) => `<span class="${i ? 'b' : 'a'}">${s}</span>`).join('') }), at, { layer: 'title' });
  window.CG = { TITLE, title, stars, land, spr, cast, tag, city, marker, walk, route, doc, map };
})();

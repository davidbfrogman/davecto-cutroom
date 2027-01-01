/* mt.js: this video's helpers (mtechlong, "six crew members"). Loads after np.js. Master copy at the project root.
   MT.crew(P, n, t)            the crew strip at the foot of a tool card: six slots, 1..n-1 filled, the nth lands at t
   MT.stars(parent, { w, h, n, seed, a, b, warp, speed })
       a star field running from a to b; warp(t) 0..1 stretches the stars into hyperspace streaks
   MT.spr(rows, opts)          NP.spr that starts hidden unless { at } is missing: shown at `at` (with sfx if given)
   MT.cast(poses, fn, opts)    TK.box of several poses, shown at `at`
   MT.tag(cls, html, t, opts)  a tag / stamp / say box that lands at t, with a sound */
(() => {
  function crew(P, n, t, y = 127.5) {
    for (let i = 1; i <= 6; i++) {
      const s = R.box('slot', { parent: P, x: 11 + (i - 1) * 13.2, y, w: 12, h: 6, html: String(i) });
      if (i > n) continue;
      const b = R.box(i === n ? 'now h' : '', { parent: s }); b.remove();
      const f = document.createElement('b'); f.textContent = i === n ? `${i} ✓` : '✓'; if (i === n) f.className = 'now h'; s.append(f);
      if (i === n) { R.show(f, t); R.sfx('coin', t, { vol: -12, layer: 'card' }); }
    }
  }
  function stars(parent, { w, h, n = 40, seed = 5, a, b, warp = () => 0, speed = 3 }) {
    R.seed(seed);
    const S = Array.from({ length: n }, () => ({ x: R.rnd() * w, y: R.rnd() * h, v: .4 + R.rnd() }));
    S.forEach(s => { s.el = R.box('st', { parent, x: s.x, y: s.y, w: .45 }); s.el.dataset.bleed = ''; s.el.style.opacity = (.35 + s.v * .45).toFixed(2); });
    R.every(a, b, t => {
      const k = warp(t);
      S.forEach(s => {
        const L = .45 + k * 34 * s.v, span = w + L;
        const x = ((s.x - (t - a) * speed * s.v * (1 + k * 14)) % span + span) % span - L;
        s.el.style.left = R.u(x.toFixed(2)); s.el.style.width = R.u(L.toFixed(2));
      });
    });
  }
  const land = (el, at, { sfx, vol = -9, layer }) => { if (at == null) return el; el.classList.add('h'); R.show(el, at); if (sfx) R.sfx(sfx, at, { vol, layer: layer || el._layer }); return el; };
  const spr = (rows, o) => land(NP.spr(rows, o), o.at, o);
  function cast(poses, fn, o) {
    const el = TK.box(poses.map(p => o.flip ? TK.flipH(fn(p)) : fn(p)), o);
    el._names = poses.map(String);   // so TK.pose can ask for them by name
    return land(el, o.at, o);
  }
  // a pose that doesn't exist would draw nobody: fail the build instead
  const pose0 = TK.pose;
  TK.pose = (el, plan, end) => {
    for (const [, w] of plan) for (const n of String(w).split('|')) if (!el._names.includes(n)) throw new Error(`TK.pose: no pose "${n}" (${el._names.join(' ')})`);
    pose0(el, plan, end);
  };
  const tag = (cls, html, t, o = {}) => land(R.box(cls, { ...o, html }), t, { sfx: 'pop', ...o });
  window.MT = { crew, stars, spr, cast, tag };
})();

/* sw.js: this video's Star Wars cast, drawn tall and stretched like chewie.js (Chewie and the Falcon come from
   chewie.js / falcon.js, copied from minirant). Master copy at the project root; copy it into each beat folder that
   uses it after changing it (the build copies a beat's own files only).
   Palette: the kit's k ink, p paper, n pink, w grey, plus
     B hair, A hair shine, S skin, T skin shade, L leather, V navy trousers, H light grey, J mid grey, U mask grey,
     Q dark suit grey.
   TK.han({ pose })    44 × 82. Han Solo: swept hair, smirk, white shirt, black vest, holster on his hip, navy trousers
                       with the pink Corellian bloodstripe, boots. pose: 'stand' | 'blast' (blaster out to the right) |
                       'point' | 'frozen' (the carbonite pose, hands up) | 'shrug'. Body is the left 30 columns.
                       Draw at cell .3 → 13 × 24.6u.
   TK.carbon(rows)     the same rows as a carbonite relief (greys only).
   TK.vader({ pose })  46 × 88. Darth Vader: helmet with the flare, mask, grille, chest box with pink lights, belt,
                       cape. pose: 'stand' | 'choke' (arm out, fingers pinched) | 'saber' (pink blade up and right).
                       Body is the left 32 columns.
   TK.tie()            46 × 36. A TIE fighter, front three-quarter: hex wing panels with spokes, ball cockpit.
   TK.deathstar({ built }) 56 × 56. built 0..1: how much of the sphere is plated (the rest is lattice).
   TK.box(poses, { x, y, cell, parent, layer, fn }) all poses in one sprite; TK.pose(el, [[t, pose], ...], end) picks
   one through time ('a|b' alternates the two at 4 fps). */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .pix i.B{background:#3B2416}.pix i.A{background:#6B4429}.pix i.S{background:#E2B08A}.pix i.T{background:#B9825E}
    .pix i.L{background:#5A3A22}.pix i.V{background:#2B3550}.pix i.H{background:#DCDCDC}.pix i.J{background:#8A8A8A}
    .pix i.U{background:#5E5E5E}.pix i.Q{background:#3A3A3A}
  </style>`);
  const grid = (W, H) => {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (r, c, v) => { r = Math.round(r); c = Math.round(c); if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = v; };
    const rect = (r0, c0, r1, c1, v) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(r, c, v); };
    const line = (r0, c0, r1, c1, v, wd = 1) => {
      const n = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0)) * 2 || 1;
      for (let i = 0; i <= n; i++) { const r = r0 + (r1 - r0) * i / n, c = c0 + (c1 - c0) * i / n; for (let d = 0; d < wd; d++) put(r, c + d, v); }
    };
    const outline = (skip = 'k') => {
      const out = g.map(r => r.slice());
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
        if (g[r][c] !== '.') continue;
        if ([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => g[a]?.[b] && g[a][b] !== '.' && !skip.includes(g[a][b]))) out[r][c] = 'k';
      }
      return out.map(r => r.join(''));
    };
    return { g, put, rect, line, outline };
  };

  /* ---------- Han Solo ---------- */
  function han({ pose = 'stand' } = {}) {
    const { put, rect, line, outline } = grid(44, 82);
    // hair, swept back, with a shine
    [[10, 19], [8, 21], [7, 22], [7, 22]].forEach(([a, b], r) => rect(r, a, r, b, 'B'));
    rect(1, 11, 1, 17, 'A'); rect(2, 9, 2, 12, 'A');
    // face
    rect(4, 10, 16, 19, 'S');
    rect(4, 7, 6, 9, 'B'); rect(4, 20, 6, 22, 'B'); rect(4, 10, 4, 14, 'B'); put(5, 10, 'B');   // fringe swept over
    rect(7, 8, 12, 9, 'B'); rect(7, 20, 12, 21, 'B');                                       // sideburns
    rect(8, 7, 10, 7, 'S'); rect(8, 22, 10, 22, 'S');                                       // ears
    rect(7, 11, 7, 13, 'B'); rect(7, 16, 7, 18, 'B');                                       // brows
    rect(8, 12, 9, 13, 'k'); rect(8, 16, 9, 17, 'k'); put(8, 12, 'p'); put(8, 16, 'p');     // eyes, a glint each
    rect(10, 14, 12, 15, 'S'); put(12, 14, 'T'); put(12, 15, 'T');                          // nose
    rect(13, 10, 15, 10, 'T'); rect(13, 19, 15, 19, 'T');                                   // cheek shade
    rect(14, 13, 14, 16, 'T'); put(13, 17, 'T');                                            // the lopsided smirk
    rect(17, 12, 17, 17, 'S');                                                              // chin
    rect(18, 12, 19, 17, 'S');                                                              // neck
    // torso: vest over a white shirt, open collar
    rect(20, 5, 45, 24, 'p');
    rect(20, 5, 45, 9, 'k'); rect(20, 20, 45, 24, 'k');
    rect(20, 12, 20, 17, 'S'); rect(21, 13, 21, 16, 'S'); rect(22, 14, 22, 15, 'S');
    rect(20, 10, 21, 11, 'H'); rect(20, 18, 21, 19, 'H');
    rect(25, 14, 44, 14, 'H');                                                              // placket
    // belt + buckle
    rect(45, 5, 47, 24, 'L'); rect(45, 13, 47, 16, 'w'); put(46, 14, 'H'); put(46, 15, 'H');
    // legs: navy, pink bloodstripe down the outer seams, boots
    rect(48, 6, 50, 23, 'V');
    rect(51, 6, 72, 13, 'V'); rect(51, 16, 72, 23, 'V');
    rect(50, 6, 71, 6, 'n'); rect(50, 23, 71, 23, 'n');
    rect(72, 5, 79, 13, 'k'); rect(72, 16, 79, 24, 'k'); rect(72, 5, 72, 13, 'Q'); rect(72, 16, 72, 24, 'Q');
    // holster on his right hip (our left), tied to the thigh
    rect(47, 2, 60, 5, 'L'); rect(58, 5, 59, 7, 'L');
    const gun = pose !== 'blast';
    if (gun) { rect(43, 1, 48, 3, 'k'); put(44, 2, 'w'); }
    // arms
    const armL = () => { rect(21, 1, 44, 4, 'p'); rect(21, 4, 44, 4, 'H'); rect(45, 1, 48, 4, 'S'); };
    const armR = () => { rect(21, 25, 44, 28, 'p'); rect(21, 25, 44, 25, 'H'); rect(45, 25, 48, 28, 'S'); };
    if (pose === 'frozen') {
      // both hands up by the face, the carbonite pose
      rect(21, 1, 30, 4, 'p'); rect(8, 0, 22, 3, 'p'); rect(4, 0, 8, 4, 'S');
      rect(21, 25, 30, 28, 'p'); rect(8, 26, 22, 29, 'p'); rect(4, 25, 8, 29, 'S');
    } else if (pose === 'shrug') {
      rect(21, 1, 30, 4, 'p'); line(30, 2, 24, -2, 'p', 3); rect(20, 0, 23, 2, 'S');
      rect(21, 25, 30, 28, 'p'); line(30, 27, 24, 31, 'p', 3); rect(20, 30, 23, 33, 'S');
    } else {
      armL();
      if (pose === 'stand') armR();
      else {
        // right arm straight out at the shoulder
        rect(21, 25, 25, 34, 'p'); rect(25, 25, 25, 34, 'H'); rect(21, 35, 25, 37, 'S');
        if (pose === 'blast') {
          rect(18, 36, 21, 43, 'k'); rect(19, 41, 19, 43, 'Q');   // DL-44: body + barrel
          rect(17, 37, 17, 40, 'w'); rect(22, 37, 26, 38, 'k');   // scope, grip
        } else rect(22, 38, 22, 41, 'S');                          // a pointing finger
      }
    }
    return outline();
  }
  const carbon = rows => rows.map(s => s.replace(/[BLVQk]/g, 'U').replace(/[ASTn]/g, 'J').replace(/[pH]/g, 'H').replace(/w/g, 'J'))
    .map((s, r, all) => s.split('').map((c, i) => c === '.' ? '.' : (all[r - 1]?.[i] === '.' || s[i - 1] === '.') ? 'H' : (all[r + 1]?.[i] === '.' || s[i + 1] === '.') ? 'Q' : c).join(''));

  /* ---------- Darth Vader ---------- */
  function vader({ pose = 'stand' } = {}) {
    const { put, rect, line, outline } = grid(46, 88);
    const cx = 15;
    // cape first, widening to the floor
    for (let r = 22; r <= 86; r++) { const hw = 13 + (r - 22) * 0.06; rect(r, Math.round(cx - hw), r, Math.round(cx + hw), 'k'); }
    // helmet dome + flare
    [5, 7, 8, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 11, 12, 13, 14, 14, 15, 15, 14].forEach((w, r) => rect(r, cx - w, r, cx + w, 'k'));
    rect(2, cx - 6, 5, cx - 5, 'U'); rect(1, cx - 3, 1, cx, 'U');                              // shine on the dome
    // mask
    for (let r = 6; r <= 21; r++) { const w = r < 15 ? 7 : r < 19 ? 6 : 4; rect(r, cx - w, r, cx + w, 'U'); }
    rect(6, cx - 7, 6, cx + 7, 'k');                                                           // brow ridge
    rect(8, cx - 6, 9, cx - 2, 'k'); rect(10, cx - 5, 10, cx - 2, 'k');                        // the lenses
    rect(8, cx + 2, 9, cx + 6, 'k'); rect(10, cx + 2, 10, cx + 5, 'k');
    put(8, cx - 6, 'J'); put(8, cx + 6, 'J');
    line(11, cx - 7, 16, cx - 4, 'k'); line(11, cx + 7, 16, cx + 4, 'k');                    // cheek lines
    for (let r = 15; r <= 20; r++) { const w = r - 13; rect(r, cx - w, r, cx + w, 'k'); }      // mouth grille
    for (let r = 16; r <= 19; r++) for (let c = cx - 4; c <= cx + 4; c += 2) put(r, c, 'J');
    // chest armour, chest box with the pink lights, belt
    rect(23, cx - 11, 26, cx + 11, 'Q');
    rect(27, cx - 8, 42, cx + 8, 'Q');
    rect(29, cx - 5, 35, cx + 5, 'k');
    [['n', 'n', 'w', 'n'], ['w', 'p', 'n', 'w']].forEach((row, i) => row.forEach((v, j) => put(31 + i * 2, cx - 3 + j * 2, v)));
    rect(43, cx - 9, 46, cx + 9, 'J'); for (let c = cx - 8; c <= cx + 8; c += 3) rect(44, c, 45, c + 1, 'k');
    rect(44, cx - 1, 45, cx + 1, 'H');
    // legs inside the cape, boots
    rect(47, cx - 7, 72, cx - 1, 'Q'); rect(47, cx + 1, 72, cx + 7, 'Q');
    rect(73, cx - 8, 86, cx - 1, 'k'); rect(73, cx + 1, 86, cx + 8, 'k');
    rect(60, cx - 6, 61, cx - 3, 'U'); rect(60, cx + 3, 61, cx + 6, 'U');                     // knees
    // arms
    rect(24, cx - 13, 48, cx - 10, 'Q'); rect(49, cx - 13, 52, cx - 10, 'k');
    if (pose === 'stand') { rect(24, cx + 10, 48, cx + 13, 'Q'); rect(49, cx + 10, 52, cx + 13, 'k'); }
    if (pose === 'choke') {
      rect(24, cx + 10, 28, cx + 24, 'Q');
      rect(22, cx + 25, 29, cx + 28, 'k');                                                     // hand
      rect(17, cx + 26, 21, cx + 26, 'k'); rect(18, cx + 28, 21, cx + 28, 'k');                // pinching fingers
      put(16, cx + 27, 'k');
    }
    if (pose === 'saber') {
      line(24, cx + 11, 38, cx + 9, 'Q', 4);                                                   // upper arm down to the hand at the chest
      rect(34, cx + 6, 38, cx + 12, 'k');
      line(36, cx + 9, 33, cx + 12, 'w', 2);                                                   // hilt
      line(32, cx + 13, 2, cx + 30, 'n', 3);                                                   // the blade, pink
      line(31, cx + 14, 3, cx + 30, 'p', 1);                                                   // its hot core
    }
    return outline('kn');
  }

  /* ---------- TIE fighter ---------- */
  function tie() {
    const { g, put, rect, line, outline } = grid(46, 36);
    const wing = c0 => {
      // a tall hexagon seen at an angle: pointed top and bottom, dark panels, ink frame and spokes
      for (let r = 0; r < 36; r++) {
        const h = r < 9 ? r / 9 : r > 26 ? (35 - r) / 9 : 1, w = Math.round(1 + h * 5);
        rect(r, c0 - w, r, c0 + w, 'J');
        put(r, c0 - w, 'k'); put(r, c0 + w, 'k');
      }
      rect(0, c0 - 1, 0, c0 + 1, 'k'); rect(35, c0 - 1, 35, c0 + 1, 'k');
      line(0, c0, 35, c0, 'k'); line(9, c0 - 6, 26, c0 + 6, 'k'); line(9, c0 + 6, 26, c0 - 6, 'k');
      line(17, c0 - 6, 17, c0 + 6, 'k');
      rect(15, c0 - 1, 19, c0 + 1, 'k');
    };
    wing(6); wing(39);
    rect(16, 12, 19, 33, 'w'); rect(16, 12, 16, 33, 'H');                                     // pylons
    // ball cockpit + its window
    for (let r = -9; r <= 9; r++) for (let c = -9; c <= 9; c++) {
      const d = Math.hypot(r, c); if (d > 9.2) continue;
      put(18 + r, 22.5 + c, d > 8.2 ? 'k' : r < -4 && c < -2 ? 'H' : 'w');
    }
    for (let r = -5; r <= 5; r++) for (let c = -5; c <= 5; c++) {
      const d = Math.max(Math.abs(r), Math.abs(c), (Math.abs(r) + Math.abs(c)) * 0.75); if (d > 5.4) continue;
      put(18 + r, 22.5 + c, d > 4.6 ? 'k' : r === 0 || Math.abs(c) < .6 || Math.abs(r) === Math.abs(Math.round(c)) ? 'k' : 'Q');
    }
    put(16, 21, 'J'); put(16, 20, 'J');
    return outline();
  }

  /* ---------- the Death Star ---------- */
  function deathstar({ built = 1 } = {}) {
    const { put, outline } = grid(56, 56);
    const c0 = 27.5, R0 = 27;
    for (let r = 0; r < 56; r++) for (let c = 0; c < 56; c++) {
      const y = r - c0, x = c - c0, d = Math.hypot(x, y);
      if (d > R0) continue;
      // the edge of the plating wobbles; past it is open lattice
      const edge = -R0 + built * 2 * R0 + Math.sin(r * 0.7) * 3;
      if (x > edge) { if (r % 4 === 0 || c % 4 === 0 || d > R0 - 1) put(r, c, 'J'); continue; }
      let v = (Math.floor(c / 6) + Math.floor(r / 4)) % 4 === 0 ? 'J' : 'w';
      if (x + y < -26) v = 'H';
      if (Math.abs(y) <= 0.6) v = 'k';                                                         // the trench
      if (Math.abs(y) < 1.6 && Math.abs(y) > .6) v = 'Q';
      const dd = Math.hypot(x + 9, y + 10);                                                    // the superlaser dish
      if (dd <= 7.5) v = dd > 6.5 ? 'Q' : dd < 1.5 ? 'n' : (Math.round(dd) % 2 ? 'J' : 'U');
      put(r, c, v);
    }
    return outline();
  }

  /* ---------- poses through time ---------- */
  function box(poses, { x, y, cell = .3, parent, layer, fn }) {
    const el = R.box('', { parent, x, y, layer, html: R.pixAnim(poses.map(p => typeof p === 'string' ? fn({ pose: p }) : p), cell) });
    el._fr = [...el.querySelector('.flip').children];
    el._names = poses.map((p, i) => typeof p === 'string' ? p : String(i));
    return el;
  }
  function pose(el, plan, end) {
    const show = k => el._fr.forEach((c, i) => { c.style.display = i === k ? '' : 'none'; });
    plan.forEach(([t, what], i) => {
      const b = i + 1 < plan.length ? plan[i + 1][0] : end;
      const ks = String(what).split('|').map(w => el._names.indexOf(w));
      R.every(t, b, tt => show(ks[Math.floor((tt - t) * 4 + 1e-6) % ks.length]));
    });
  }
  window.TK = Object.assign(window.TK || {}, { han, carbon, vader, tie, deathstar, box, pose });
})();

/* rebels.js: this video's new cast (notepad1), drawn tall and stretched like sw.js's Han and chewie.js. Load after
   sw.js (uses TK.box / TK.pose). Master copy at the project root; copy into each beat folder that uses it.
   Colours that are the character (like the TMNT bandanas): R2's blue panels, C-3PO's gold, Leia's white gown and
   brown buns. Everything around them stays pink + ink + greys.
   Palette: the kit's k ink, p paper, n pink, w grey; sw.js's B hair, A hair shine, S skin, T skin shade, H light grey,
     J mid grey, U mask grey, Q dark grey; plus C R2 blue, E deep blue, Y gold, Z gold shade, X gold shine.
   TK.leia({ pose })  40 × 84. Princess Leia: side buns, white gown with folds, silver belt. pose: 'stand' | 'point'
                      (right arm out) | 'blaster' (arm out with a blaster) | 'give' (holding out a pink data card) |
                      'write' (pen in hand at her chest). Body is the left 28 columns. Cell .3 → 12 × 25u.
   TK.r2({ light })   31 × 46. R2-D2: domed head with blue panels and the eye, white body, two legs + the middle one.
                      light: 0 | 1 | 2 (which dome light is pink: flip them for beeping) | 'holo' (projector lit).
   TK.c3po({ pose })  36 × 84. C-3PO: gold, round eyes, midriff wires, the silver right shin. pose: 'stand' |
                      'panic' (both arms up: "we're doomed") | 'point' | 'calm' (hands together).
   TK.holo(rows)      the same rows as a pink hologram (pink / paper / clear).
   TK.flipH(rows)     mirrored. */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .pix i.C{background:#2F5DA8}.pix i.E{background:#1D3B70}.pix i.Y{background:#D8A532}.pix i.Z{background:#A2731C}
    .pix i.X{background:#F2D27A}
  </style>`);
  const grid = (W, H) => {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (r, c, v) => { r = Math.round(r); c = Math.round(c); if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = v; };
    const rect = (r0, c0, r1, c1, v) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(r, c, v); };
    const line = (r0, c0, r1, c1, v, wd = 1) => {
      const n = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0)) * 2 || 1;
      for (let i = 0; i <= n; i++) { const r = r0 + (r1 - r0) * i / n, c = c0 + (c1 - c0) * i / n; for (let d = 0; d < wd; d++) put(r, c + d, v); }
    };
    const disc = (r0, c0, rad, f) => {
      for (let r = Math.floor(r0 - rad); r <= Math.ceil(r0 + rad); r++) for (let c = Math.floor(c0 - rad); c <= Math.ceil(c0 + rad); c++) {
        const d = Math.hypot(r - r0, c - c0); if (d <= rad) put(r, c, typeof f === 'function' ? f(d, r, c) : f);
      }
    };
    const outline = (skip = 'k') => {
      const out = g.map(r => r.slice());
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
        if (g[r][c] !== '.') continue;
        if ([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => g[a]?.[b] && g[a][b] !== '.' && !skip.includes(g[a][b]))) out[r][c] = 'k';
      }
      return out.map(r => r.join(''));
    };
    return { g, put, rect, line, disc, outline };
  };

  /* ---------- Princess Leia ---------- */
  function leia({ pose = 'stand' } = {}) {
    const { put, rect, line, disc, outline } = grid(40, 84);
    const cx = 14;
    // the buns: coiled, a darker ring inside a lighter one
    [3.5, 24.5].forEach(c => disc(10, c, 4.6, d => d > 3.6 ? 'B' : d > 2.4 ? 'A' : d > 1.2 ? 'B' : 'A'));
    // hair: a smooth cap with a centre parting
    [5, 7, 8, 9, 9, 9, 9, 9].forEach((w, r) => rect(r, cx - w + .5, r, cx + w - .5, 'B'));
    rect(1, cx - 5, 2, cx - 2, 'A'); rect(1, cx + 1, 2, cx + 4, 'A');                           // shine either side of the parting
    rect(0, cx, 4, cx, 'Q');
    // face
    rect(6, cx - 5, 17, cx + 4, 'S');
    rect(6, cx - 6, 11, cx - 6, 'B'); rect(6, cx + 5, 11, cx + 5, 'B');                         // hair framing the face
    rect(6, cx - 5, 6, cx - 2, 'B'); rect(6, cx + 1, 6, cx + 4, 'B');
    rect(8, cx - 4, 8, cx - 2, 'B'); rect(8, cx + 1, 8, cx + 3, 'B');                           // brows
    rect(9, cx - 4, 10, cx - 3, 'k'); rect(9, cx + 1, 10, cx + 2, 'k');                         // eyes
    put(9, cx - 4, 'p'); put(9, cx + 1, 'p');
    rect(11, cx - 1, 13, cx, 'S'); put(13, cx - 1, 'T'); put(13, cx, 'T');                      // nose
    rect(12, cx - 5, 13, cx - 5, 'T'); rect(12, cx + 4, 13, cx + 4, 'T');                       // cheeks
    rect(15, cx - 2, 15, cx + 1, 'n');                                                          // lips
    rect(17, cx - 3, 17, cx + 2, 'T');                                                          // jaw
    // high collar, gown
    rect(18, cx - 3, 20, cx + 2, 'p'); rect(18, cx - 3, 18, cx + 2, 'H');
    for (let r = 20; r <= 82; r++) {
      const hw = r < 24 ? 6 + (r - 20) : r < 38 ? 9 : r < 41 ? 8 : 8 + (r - 41) * 0.11;
      rect(r, Math.round(cx - hw), r, Math.round(cx + hw - 1), 'p');
    }
    // folds down the skirt and a shadow side
    [[44, cx - 5, 81, cx - 7], [46, cx - 1, 82, cx - 1], [44, cx + 3, 81, cx + 6]].forEach(([r0, c0, r1, c1]) => line(r0, c0, r1, c1, 'H'));
    for (let r = 41; r <= 82; r++) { const hw = 8 + (r - 41) * 0.11; put(r, Math.round(cx + hw - 1), 'H'); }
    rect(24, cx - 6, 37, cx - 6, 'H'); rect(24, cx + 5, 37, cx + 5, 'H');
    // the belt: silver plates
    rect(38, cx - 9, 40, cx + 8, 'J');
    for (let c = cx - 8; c <= cx + 7; c += 3) rect(39, c, 39, c + 1, 'H');
    rect(38, cx - 2, 40, cx + 1, 'H'); put(39, cx - 1, 'w'); put(39, cx, 'w');
    rect(83, cx - 5, 83, cx - 2, 'H'); rect(83, cx + 1, 83, cx + 4, 'H');                       // little boots
    // arms: long white sleeves
    const sleeveL = () => { rect(22, cx - 12, 45, cx - 10, 'p'); rect(22, cx - 10, 45, cx - 10, 'H'); rect(46, cx - 12, 48, cx - 10, 'S'); };
    const sleeveR = () => { rect(22, cx + 9, 45, cx + 11, 'p'); rect(22, cx + 9, 45, cx + 9, 'H'); rect(46, cx + 9, 48, cx + 11, 'S'); };
    sleeveL();
    if (pose === 'stand') sleeveR();
    else if (pose === 'point' || pose === 'blaster') {
      rect(22, cx + 9, 25, cx + 21, 'p'); rect(25, cx + 9, 25, cx + 21, 'H'); rect(22, cx + 22, 25, cx + 24, 'S');
      if (pose === 'blaster') { rect(19, cx + 23, 22, cx + 25, 'k'); rect(19, cx + 25, 21, cx + 25, 'Q'); rect(23, cx + 24, 26, cx + 25, 'k'); }
      else rect(23, cx + 25, 23, cx + 25, 'S');
    } else if (pose === 'give') {
      line(22, cx + 10, 34, cx + 11, 'p', 3);                                                   // upper arm down
      rect(33, cx + 11, 36, cx + 20, 'p'); rect(36, cx + 11, 36, cx + 20, 'H');                  // forearm forward
      rect(33, cx + 21, 36, cx + 23, 'S');
      rect(29, cx + 22, 34, cx + 25, 'n'); rect(30, cx + 23, 31, cx + 24, 'p');                  // the pink data card
    } else if (pose === 'write') {
      line(22, cx + 10, 33, cx + 10, 'p', 3);
      line(33, cx + 11, 29, cx + 4, 'p', 3); rect(28, cx + 2, 30, cx + 4, 'S');                  // forearm across, hand at the chest
      line(30, cx + 2, 25, cx + 6, 'k'); put(31, cx + 1, 'n');                                   // pen
    }
    return outline('kn');
  }

  /* ---------- R2-D2 ---------- */
  function r2({ light = 0 } = {}) {
    const { put, rect, disc, outline } = grid(31, 46);
    const cx = 15;
    // dome: silver, blue panels in a band, the big eye, the projector
    disc(11, cx, 10.5, (d, r) => r <= 11 ? 'H' : '.');
    for (let r = 5; r <= 10; r++) for (let c = cx - 9; c <= cx + 9; c++) {
      if (Math.hypot(r - 11, c - cx) > 10) continue;
      const band = Math.floor((c - cx + 9) / 4); if (band % 2 === 0 && r >= 6) put(r, c, 'C');
    }
    rect(2, cx - 2, 4, cx + 2, 'C');                                                            // the top panel
    disc(7.5, cx + 1, 1.8, 'k'); put(7, cx + 1, 'U');                                           // radar eye
    const L = ['w', 'w', 'w']; if (light === 'holo') L[2] = 'n'; else L[light % 3] = 'n';
    put(9, cx - 5, L[0]); put(9, cx - 4, L[0]); put(4, cx + 5, L[1]); put(10, cx + 5, L[2]); put(10, cx + 6, L[2]);
    rect(11, cx - 10, 11, cx + 10, 'J');                                                        // the dome's rim
    // body: white cylinder with blue panels and vents
    rect(12, cx - 9, 36, cx + 9, 'p');
    rect(12, cx + 6, 36, cx + 9, 'H');                                                          // shadow side
    rect(14, cx - 7, 17, cx - 4, 'C'); rect(14, cx - 2, 15, cx + 2, 'E'); rect(14, cx + 4, 19, cx + 6, 'C');
    rect(19, cx - 7, 30, cx - 6, 'C'); rect(19, cx - 3, 22, cx + 2, 'C');
    for (let r = 24; r <= 30; r += 2) rect(r, cx - 3, r, cx + 2, 'J');                          // vents
    rect(22, cx + 4, 31, cx + 5, 'C'); rect(33, cx - 6, 34, cx + 5, 'C');
    rect(36, cx - 8, 37, cx + 8, 'J');
    // the middle leg, and the two side legs with their shoulder hubs and feet
    rect(37, cx - 2, 42, cx + 2, 'J'); rect(43, cx - 3, 45, cx + 3, 'Q');
    [[0, 4], [26, 30]].forEach(([a, b]) => {
      rect(13, a, 38, b, 'H'); rect(15, a + 1, 33, a + 2, 'C');
      disc(15, (a + b) / 2, 2.2, 'C'); put(15, (a + b) / 2, 'p');
      rect(39, a - 1, 41, b + 1, 'J'); rect(42, a - 1, 45, b + 1, 'Q');
    });
    return outline();
  }

  /* ---------- C-3PO ---------- */
  function c3po({ pose = 'stand' } = {}) {
    const { put, rect, line, disc, outline } = grid(36, 84);
    const cx = 15;
    // head: a gold dome with a brow ridge, round eyes, the slot mouth, ear discs
    disc(8, cx, 7.5, (d, r, c) => (r - 8) * -1 + (cx - c) * .6 > 4 ? 'X' : 'Y');
    rect(8, cx - 6, 15, cx + 6, 'Y'); rect(13, cx - 5, 16, cx + 5, 'Y');
    rect(7, cx - 6, 7, cx + 6, 'Z');                                                            // brow ridge
    disc(9.5, cx - 3, 1.8, 'k'); disc(9.5, cx + 3, 1.8, 'k'); put(9, cx - 3, 'X'); put(9, cx + 3, 'X');
    rect(12, cx - 1, 12, cx, 'Z'); rect(14, cx - 2, 14, cx + 1, 'k');                           // nose ridge, mouth slot
    disc(10, cx - 7, 1.6, 'Z'); disc(10, cx + 7, 1.6, 'Z');
    // neck: grey wires
    rect(17, cx - 2, 18, cx + 1, 'J'); put(17, cx - 1, 'Q'); put(18, cx, 'Q');
    // torso: chest plates, the midriff wires (a pink one), pelvis
    rect(19, cx - 8, 33, cx + 7, 'Y'); rect(19, cx - 8, 20, cx + 7, 'X');
    rect(22, cx - 6, 27, cx - 1, 'Z'); rect(22, cx, 27, cx + 5, 'Z'); rect(23, cx - 5, 26, cx - 2, 'Y'); rect(23, cx + 1, 26, cx + 4, 'Y');
    rect(29, cx - 1, 31, cx, 'X');                                                              // the chest disc
    rect(34, cx - 5, 39, cx + 4, 'Q');
    for (let c = cx - 4; c <= cx + 3; c += 2) rect(34, c, 39, c, c === cx ? 'n' : 'J');
    rect(40, cx - 7, 45, cx + 6, 'Y'); rect(40, cx - 7, 40, cx + 6, 'Z'); rect(44, cx - 1, 45, cx, 'Z');
    // legs: gold thighs, knee joints, gold left shin and the silver right one (his left), feet
    rect(46, cx - 7, 60, cx - 2, 'Y'); rect(46, cx + 1, 60, cx + 6, 'Y');
    rect(61, cx - 7, 63, cx - 2, 'Z'); rect(61, cx + 1, 63, cx + 6, 'Z');
    rect(64, cx - 7, 79, cx - 2, 'Y'); rect(64, cx + 1, 79, cx + 6, 'H'); rect(64, cx + 5, 79, cx + 6, 'J');
    rect(80, cx - 8, 83, cx - 1, 'Z'); rect(80, cx + 1, 83, cx + 8, 'J');
    // arms: gold, elbow joints, hands
    const armL = () => { rect(20, cx - 11, 46, cx - 9, 'Y'); rect(33, cx - 11, 34, cx - 9, 'Z'); rect(47, cx - 11, 49, cx - 9, 'Z'); };
    const armR = () => { rect(20, cx + 8, 46, cx + 10, 'Y'); rect(33, cx + 8, 34, cx + 10, 'Z'); rect(47, cx + 8, 49, cx + 10, 'Z'); };
    if (pose === 'panic') {
      line(21, cx - 10, 13, cx - 13, 'Y', 3); line(12, cx - 14, 3, cx - 14, 'Y', 3); rect(0, cx - 15, 2, cx - 12, 'Z');
      line(21, cx + 8, 13, cx + 12, 'Y', 3); line(12, cx + 12, 3, cx + 13, 'Y', 3); rect(0, cx + 12, 2, cx + 15, 'Z');
    } else if (pose === 'calm') {
      rect(20, cx - 11, 33, cx - 9, 'Y'); line(34, cx - 10, 38, cx - 3, 'Y', 3); rect(37, cx - 3, 39, cx + 1, 'Z');
      rect(20, cx + 8, 33, cx + 10, 'Y'); line(34, cx + 9, 38, cx + 2, 'Y', 3);
    } else {
      armL();
      if (pose === 'point') { rect(20, cx + 8, 23, cx + 18, 'Y'); rect(20, cx + 13, 23, cx + 13, 'Z'); rect(20, cx + 19, 23, cx + 20, 'Z'); }
      else armR();
    }
    return outline('kn');
  }

  const holo = rows => rows.map(s => s.split('').map(c => c === '.' ? '.' : /[pHXwYSJ]/.test(c) ? 'p' : 'n').join(''));
  const flipH = rows => rows.map(s => s.split('').reverse().join(''));
  window.TK = Object.assign(window.TK || {}, { leia, r2, c3po, holo, flipH });
})();

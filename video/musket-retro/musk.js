/* musk.js: this video's three musketeers, drawn tall like chewie.js / sw.js, after the user's pixel reference
   (big cavalier hat with a huge curling plume, long hair, lace collar, tabard, cape, tall cuffed boots, rapier).
   Master copy at the project root; copy it into each beat folder that uses it after changing it (the build copies a
   beat's own files only).

   One drawing, three musketeers. Each is a little different (the user: "a slightly different coloured feather or
   something"), so viewers can follow who is who through the video:
     1  Code Review        gold feather, royal-blue tabard, crimson cape, dark-brown hair, full beard
     2  Integration Tests  red feather, forest-green tabard, mustard cape, ginger hair, big moustache + goatee
     3  Security Review    teal feather, purple tabard, navy cape, blond hair, thin moustache
     4  the brand's pink feather (Dave's hat in 04-dave; hat only)
   The variant colours are scoped by a class on the sprite's box (.mus-1/2/3), so the cells share letters:
     F G feather, D E tabard, C P cape, B A hair  (per musketeer)
     S T skin, Q J hat, Y Z gold, L M leather, I K steel, H lace shade, O breeches  (shared)
   MK.musk({ v, pose })  60 × 94. pose: 'stand' (rapier down) | 'salute' (rapier up) | 'thrust' (lunge, blade out to
                         the right) | 'point' (empty hand out) | 'spy' (magnifying glass) | 'taste' (spoon to mouth) |
                         'walk' (legs apart; alternate with 'stand' for a stride). Body is the left 40 columns.
                         Draw at cell .3 → 18 × 28.2u.
   MK.hat({ v })         44 × 28. The hat and plume alone (a hat tip, an icon).
   MK.box({ v, poses, x, y, cell, parent, layer }) all poses in one sprite; MK.pose(el, [[t, pose], ...], end) picks
   one through time ('a|b' alternates the two at 4 fps). MK.grid(W, H) = { g, put, rect, line, disc, outline } for a
   beat's own props (house, cake). MK.castle({ moat }) 64 × 40 (48 with a dry moat: grid rows 40–47), for 15 and 16. MK.col[v] = { feather, tabard } for chips and labels. */
(() => {
  const col = {
    1: { F: '#F6B93B', G: '#C3811A', D: '#2F57A8', E: '#1F3A78', C: '#A8263C', P: '#741627', B: '#4A2C18', A: '#7A4E2C' },
    2: { F: '#EF4A3C', G: '#A9281E', D: '#2F7650', E: '#1E4F35', C: '#D19A2E', P: '#9A6E18', B: '#A8481F', A: '#D9783F' },
    3: { F: '#38C7BF', G: '#1D8A84', D: '#6A44A0', E: '#472C72', C: '#2B3D66', P: '#1A2747', B: '#D9B45A', A: '#F2D88E' },
    4: { F: '#F386A1', G: '#C9587A', D: '#C9587A', E: '#8E3651', C: '#3A3A44', P: '#26262E', B: '#4A2C18', A: '#7A4E2C' },
  };
  const extra = { U: '#A3521F', V: '#E07F35', X: '#713916', W: '#45230D', N: '#7A92AA', R: '#DEE2E7' };
  const shared = { ...extra, S: '#ECB78F', T: '#C68863', Q: '#2B2B36', J: '#4C4C5C', Y: '#F0C24A', Z: '#B88A22', L: '#8A5A34',
    M: '#4E321D', I: '#E4EAF0', K: '#9AA4AE', H: '#C9C9C9', O: '#45455A' };
  const css = Object.entries(shared).map(([k, v]) => `.pix i.${k}{background:${v}}`).join('') +
    Object.entries(col).map(([n, c]) => Object.entries(c).map(([k, v]) => `.mus-${n} .pix i.${k}{background:${v}}`).join('')).join('');
  document.head.insertAdjacentHTML('beforeend', `<style>${css}.tk .pix i.A{background:#F2A869}.tk .pix i.G{background:#8FC63E}</style>`);

  const grid = (W, H, oy = 0) => {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (r, c, v) => { r = Math.round(r) + oy; c = Math.round(c); if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = v; };
    const rect = (r0, c0, r1, c1, v) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(r, c, v); };
    const line = (r0, c0, r1, c1, v, wd = 1) => {
      const n = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0)) * 2 || 1;
      for (let i = 0; i <= n; i++) {
        const r = r0 + (r1 - r0) * i / n, c = c0 + (c1 - c0) * i / n;
        for (let d = 0; d < wd; d++) for (let e = 0; e < wd; e++) put(r + d - (wd >> 1), c + e - (wd >> 1), v);
      }
    };
    const disc = (r0, c0, rad, v) => { for (let r = -rad; r <= rad; r++) for (let c = -rad; c <= rad; c++) if (r * r + c * c <= rad * rad + rad * .6) put(r0 + r, c0 + c, v); };
    const outline = () => {
      const out = g.map(r => r.slice());
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
        if (g[r][c] !== '.') continue;
        if ([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => g[a]?.[b] && g[a][b] !== '.' && g[a][b] !== 'k')) out[r][c] = 'k';
      }
      return out.map(r => r.join(''));
    };
    return { g, put, rect, line, disc, outline };
  };

  /* hat + plume, crown centred on column cx, brim bottom on row top + 19 */
  function drawHat({ put, rect, line }, cx, top) {
    const R = r => top + r;
    // the plume: a thick bezier from the back of the crown, up and over, curling down past the front of the brim
    const P = [[R(13), cx - 8], [R(-9), cx - 3], [R(1), cx + 18]];
    const at = s => [0, 1].map(j => (1 - s) ** 2 * P[0][j] + 2 * (1 - s) * s * P[1][j] + s * s * P[2][j]);
    const thick = s => 1.2 + Math.sin(Math.PI * Math.min(1, s * 1.1)) * 4.2;
    for (let i = 0; i <= 80; i++) {
      const s = i / 80, [r, c] = at(s), th = thick(s);
      for (let d = -th; d <= th; d += .5) put(r + d * .6, c - d * .3, d > th * .3 ? 'G' : 'F');
    }
    // fronds off the top edge (fluffy), and the curl at the tip
    for (let i = 4; i <= 76; i += 3) {
      const s = i / 80, [r, c] = at(s), th = thick(s), L = 1.5 + Math.sin(Math.PI * s) * 2.2;
      const r0 = r - th * .6, c0 = c + th * .3;
      line(r0, c0, r0 - L, c0 + (s < .45 ? -L * .7 : L * .7), i % 2 ? 'F' : 'G');
    }
    for (let i = 10; i <= 72; i += 4) {
      const s = i / 80, [r, c] = at(s), th = thick(s);
      line(r + th * .6, c - th * .3, r + th * .6 + 1.5, c - th * .3 + (s < .5 ? -1.5 : 1), 'G');
    }
    rect(R(2), cx + 18, R(6), cx + 20, 'G'); rect(R(7), cx + 18, R(7), cx + 19, 'G'); put(R(3), cx + 21, 'G');
    // crown, rounded, with a band in the musketeer's tabard colour
    [5, 6, 7, 7, 7, 7, 7, 8].forEach((w, i) => rect(R(8 + i), cx - w, R(8 + i), cx + w, 'Q'));
    rect(R(9), cx - 4, R(10), cx - 2, 'J');
    rect(R(14), cx - 8, R(15), cx + 8, 'D');
    // the brim, wide, tips turned up, gold trim on its edge
    rect(R(16), cx - 15, R(16), cx + 15, 'J');
    rect(R(17), cx - 17, R(18), cx + 17, 'Q');
    rect(R(19), cx - 15, R(19), cx + 15, 'Y');
    rect(R(14), cx - 18, R(16), cx - 16, 'Q'); rect(R(13), cx - 19, R(14), cx - 18, 'Q');
    rect(R(14), cx + 16, R(16), cx + 18, 'Q'); rect(R(13), cx + 18, R(14), cx + 19, 'Q');
    put(R(13), cx - 19, 'Y'); put(R(13), cx + 19, 'Y');
  }

  const BEARD = { 1: 'full', 2: 'goatee', 3: 'thin' };

  function musk({ v = 1, pose = 'stand' } = {}) {
    const G = grid(60, 94, 6), { put, rect, line, disc, outline } = G;
    const cx = 20;
    // cape behind everything, flaring to the knees
    for (let r = 36; r <= 70; r++) {
      const a = Math.round(cx - 11 - (r - 36) * .16), b = Math.round(cx + 10 + (r - 36) * .08);
      rect(r, a, r, b, 'C');
      for (let c = a + 2; c < b; c += 5) put(r, c, 'P');
    }
    // hair falling past the shoulders
    rect(20, cx - 8, 38, cx - 6, 'B'); rect(20, cx + 6, 38, cx + 8, 'B');
    rect(34, cx - 9, 39, cx - 7, 'B'); rect(34, cx + 7, 39, cx + 9, 'B');
    for (let r = 22; r <= 37; r += 3) { put(r, cx - 7, 'A'); put(r + 1, cx + 7, 'A'); }
    // face
    rect(20, cx - 5, 29, cx + 5, 'S'); rect(30, cx - 4, 30, cx + 4, 'S'); rect(31, cx - 3, 31, cx + 3, 'S');
    rect(20, cx - 5, 20, cx + 5, 'T');                                             // the brim's shadow
    rect(22, cx - 4, 22, cx - 2, 'B'); rect(22, cx + 2, 22, cx + 4, 'B');           // brows
    rect(23, cx - 4, 24, cx - 3, 'k'); rect(23, cx + 3, 24, cx + 4, 'k');           // eyes, a glint each
    put(23, cx - 4, 'p'); put(23, cx + 3, 'p');
    rect(24, cx, 26, cx, 'T'); rect(27, cx - 1, 27, cx + 1, 'T');                   // nose
    put(26, cx - 5, 'T'); put(26, cx + 5, 'T');
    // lace collar, falling over the shoulders
    rect(32, cx - 6, 32, cx + 6, 'p'); rect(33, cx - 8, 34, cx + 8, 'p'); rect(35, cx - 9, 35, cx + 9, 'p');
    for (let c = cx - 9; c <= cx + 9; c += 2) put(35, c, 'H');
    // facial hair, one style each
    const st = BEARD[v] || 'full';
    if (st === 'full') {
      rect(28, cx - 4, 28, cx + 4, 'B'); put(27, cx - 5, 'B'); put(27, cx + 5, 'B');
      rect(29, cx - 5, 29, cx - 2, 'B'); rect(29, cx + 2, 29, cx + 5, 'B'); rect(29, cx - 1, 29, cx + 1, 'M');
      rect(30, cx - 5, 30, cx + 5, 'B'); rect(31, cx - 4, 31, cx + 4, 'B'); rect(32, cx - 3, 32, cx + 3, 'B');
      rect(33, cx - 2, 33, cx + 2, 'B'); rect(34, cx - 1, 34, cx + 1, 'B'); put(31, cx - 1, 'A'); put(32, cx + 1, 'A');
    } else if (st === 'goatee') {
      rect(28, cx - 4, 28, cx + 4, 'B'); rect(27, cx - 6, 27, cx - 5, 'B'); rect(27, cx + 5, 27, cx + 6, 'B');
      rect(25, cx - 7, 26, cx - 7, 'B'); rect(25, cx + 7, 26, cx + 7, 'B');           // the curls, up past the cheeks
      rect(29, cx - 1, 29, cx + 1, 'M');
      rect(30, cx - 1, 34, cx + 1, 'B'); put(35, cx, 'B'); put(31, cx, 'A');
    } else {
      rect(28, cx - 3, 28, cx + 3, 'B'); put(27, cx - 4, 'B'); put(27, cx + 4, 'B');
      rect(29, cx - 1, 29, cx + 1, 'M');
    }
    drawHat(G, cx, 1);
    // tabard with the musketeer's cross, shoulders a little wider
    rect(36, cx - 10, 37, cx + 10, 'D'); rect(38, cx - 9, 56, cx + 9, 'D'); rect(38, cx + 7, 56, cx + 9, 'E');
    rect(40, cx - 1, 52, cx + 1, 'p'); rect(39, cx - 2, 39, cx + 2, 'p'); rect(53, cx - 2, 53, cx + 2, 'p');
    rect(44, cx - 6, 46, cx + 6, 'p'); rect(43, cx - 7, 47, cx - 7, 'p'); rect(43, cx + 7, 47, cx + 7, 'p');
    rect(47, cx - 1, 52, cx + 1, 'H'); rect(46, cx + 2, 46, cx + 7, 'H');
    // belt and buckle, then the tabard's flap over the breeches
    rect(54, cx - 9, 56, cx + 9, 'M'); rect(54, cx - 2, 56, cx + 2, 'Y'); put(55, cx, 'Z');
    // legs: breeches, flared boot cuffs, boots
    const walk = pose === 'walk', dl = walk ? -3 : 0, dr = walk ? 3 : 0;
    rect(57, cx - 9 + dl, 66, cx - 1 + dl, 'O'); rect(57, cx + 1 + dr, 66, cx + 9 + dr, 'O');
    rect(57, cx - 9, 57, cx + 9, 'O');
    rect(57, cx - 6, 62, cx + 6, 'D'); rect(57, cx + 4, 62, cx + 6, 'E'); rect(63, cx - 5, 63, cx + 5, 'E');
    rect(66, cx - 10 + dl, 70, cx - 1 + dl, 'L'); rect(66, cx + 1 + dr, 70, cx + 10 + dr, 'L');
    rect(70, cx - 10 + dl, 70, cx - 1 + dl, 'M'); rect(70, cx + 1 + dr, 70, cx + 10 + dr, 'M');
    rect(71, cx - 8 + dl, 84, cx - 2 + dl, 'M'); rect(71, cx + 2 + dr, 84, cx + 8 + dr, 'M');
    rect(72, cx - 7 + dl, 83, cx - 7 + dl, 'L'); rect(72, cx + 3 + dr, 83, cx + 3 + dr, 'L');
    rect(85, cx - 10 + dl, 86, cx - 2 + dl, 'M'); rect(85, cx + 2 + dr, 86, cx + 10 + dr, 'M');
    // arms
    const sleeve = (r0, c0, r1, c1) => { line(r0, c0, r1, c1, 'D', 4); };
    const glove = (r, c) => { rect(r - 2, c - 2, r + 1, c + 2, 'L'); rect(r + 2, c - 1, r + 4, c + 1, 'M'); };
    // their right arm (our left): down at the side, or up to the mouth with a spoon
    if (pose === 'taste') {
      sleeve(38, cx - 11, 47, cx - 13); sleeve(47, cx - 13, 36, cx - 8);
      rect(31, cx - 10, 34, cx - 7, 'M');
      line(34, cx - 10, 29, cx - 4, 'K', 2); rect(27, cx - 4, 29, cx - 1, 'I'); rect(27, cx - 4, 27, cx - 1, 'p');
    } else {
      sleeve(38, cx - 11, 51, cx - 12); rect(41, cx - 13, 41, cx - 10, 'E'); rect(46, cx - 13, 46, cx - 10, 'E');
      glove(53, cx - 12);
    }
    // their sword arm (our right)
    const blade = (r0, c0, r1, c1) => { line(r0, c0, r1, c1, 'I'); line(r0 + (r1 === r0 ? 1 : 0), c0 + (r1 === r0 ? 0 : 1), r1 + (r1 === r0 ? 1 : 0), c1 + (r1 === r0 ? 0 : 1), 'K'); };
    if (pose === 'salute') {
      sleeve(38, cx + 11, 24, cx + 21); rect(21, cx + 19, 24, cx + 23, 'L'); rect(18, cx + 20, 20, cx + 22, 'M');
      rect(17, cx + 18, 17, cx + 24, 'Y'); blade(16, cx + 21, 0, cx + 21);
    } else if (pose === 'thrust' || pose === 'point') {
      sleeve(38, cx + 11, 38, cx + 21); rect(36, cx + 21, 40, cx + 23, 'L'); rect(37, cx + 24, 39, cx + 26, 'M');
      if (pose === 'thrust') { rect(34, cx + 27, 42, cx + 27, 'Y'); put(38, cx + 26, 'Y'); blade(37, cx + 28, 37, cx + 39); }
      else rect(38, cx + 27, 38, cx + 29, 'M');
    } else if (pose === 'spy') {
      sleeve(38, cx + 11, 47, cx + 14); sleeve(47, cx + 14, 38, cx + 17); rect(34, cx + 16, 37, cx + 19, 'M');
      line(34, cx + 18, 29, cx + 21, 'L', 2);
      for (let a = 0; a < 64; a++) put(24 + Math.sin(a / 64 * 2 * Math.PI) * 5, cx + 24 + Math.cos(a / 64 * 2 * Math.PI) * 5, 'Y');
      disc(24, cx + 24, 4, 'I'); rect(21, cx + 22, 22, cx + 23, 'p');
      for (let a = 0; a < 64; a++) put(24 + Math.sin(a / 64 * 2 * Math.PI) * 5, cx + 24 + Math.cos(a / 64 * 2 * Math.PI) * 5, 'Y');
    } else {
      sleeve(38, cx + 11, 51, cx + 12); rect(41, cx + 10, 41, cx + 13, 'E'); rect(46, cx + 10, 46, cx + 13, 'E');
      glove(53, cx + 12);
      rect(55, cx + 9, 55, cx + 15, 'Y'); put(52, cx + 12, 'Z');                   // the guard, the pommel
      blade(57, cx + 13, 85, cx + 22);
    }
    return outline();
  }

  function hat({ v = 1 } = {}) {
    const G = grid(44, 28, 6);
    drawHat(G, 21, 1);
    return G.outline();
  }


  /* a castle, 64 wide: towers with pink pennants, a keep, curtain walls, a portcullis gate. moat: a dry trench under
     it (grid rows 40–47; fill it with water from the beat). 64 × 40, or 64 × 48 with the moat. */
  function castle({ moat = false } = {}) {
    const H = moat ? 48 : 40, { put, rect, outline } = grid(64, H, 2);
    const merl = (r0, c0, c1, v) => { for (let c = c0; c <= c1; c += 5) rect(r0, c, r0 + 2, Math.min(c + 2, c1), v); };
    // curtain walls (a shade darker), then the towers and keep in front of them
    rect(16, 13, 35, 50, 'H'); merl(13, 15, 48, 'H');
    for (let r = 19, k = 0; r <= 33; r += 4, k++) for (let c = 15 + (k % 2) * 3; c <= 48; c += 6) { put(r, c, 'w'); put(r, c + 1, 'w'); }
    const block = (r0, c0, c1) => {
      rect(r0, c0, 35, c1, 'w'); merl(r0 - 3, c0, c1, 'w');
      for (let r = r0 + 3, k = 0; r <= 33; r += 4, k++) for (let c = c0 + 1 + (k % 2) * 3; c < c1; c += 6) { put(r, c, 'H'); put(r, c + 1, 'H'); }
    };
    block(8, 1, 13); block(8, 50, 62); block(6, 22, 41);
    rect(8, 13, 35, 13, 'k'); rect(8, 50, 35, 50, 'k'); rect(16, 21, 35, 21, 'k'); rect(16, 42, 35, 42, 'k');
    [7, 56].forEach(c => { rect(-2, c, 4, c, 'M'); [5, 4, 3, 2].forEach((w, i) => rect(i - 2, c + 1, i - 2, c + w, 'n')); });
    rect(-2, 31, 2, 31, 'M'); [5, 4, 3, 2].forEach((w, i) => rect(i - 2, 32, i - 2, 31 + w, 'n'));
    rect(14, 6, 17, 7, 'k'); rect(14, 56, 17, 57, 'k');
    rect(10, 26, 13, 27, 'k'); rect(10, 36, 13, 37, 'n');
    rect(24, 27, 35, 36, 'k'); rect(22, 29, 23, 34, 'k');
    for (let c = 28; c <= 35; c += 2) rect(24, c, 35, c, 'J'); rect(27, 27, 27, 36, 'J'); rect(31, 27, 31, 36, 'J');
    rect(36, 0, 37, 63, 'M');
    if (moat) { rect(38, 0, 45, 63, 'Q'); rect(38, 0, 38, 63, 'k'); }
    return outline();
  }


  /* a roast turkey on a platter, side view, modelled on the user's pixel reference: a big glossy body humped at the
     back, the wing tucked on the side, the front drumstick straight up and the back one up and right, two-knob bones,
     lettuce and carrots on a blue-grey platter. 90 × 54 (platter = rows 44–53). Put it in a box with class `tk`
     (the gloss A and light-green G are scoped to it). */
  function turkey() {
    const G = grid(90, 54), { g, put, rect, line, disc, outline } = G;
    const ell = (r0, c0, ry, rx, v) => { for (let r = -ry; r <= ry; r++) for (let c = -rx; c <= rx; c++) if ((r / ry) ** 2 + (c / rx) ** 2 <= 1) put(r0 + r, c0 + c, v); };
    const meat = (r, c) => 'UVXAa'.includes(g[r]?.[c]);
    // back drumstick + bone, behind
    line(24, 70, 11, 80, 'X', 8); line(11, 80, 7, 83, 'p', 3); disc(5, 82, 2, 'p'); disc(7, 86, 2, 'p'); put(4, 82, 'w'); put(6, 86, 'w');
    // body: a long loaf, humped at the back, rounded at the tail end
    ell(28, 38, 17, 31, 'U'); ell(33, 20, 11, 13, 'U');
    // front thigh, and its drumstick straight up
    ell(31, 64, 12, 13, 'U'); for (let i = 0; i <= 16; i++) { const k = i / 16; disc(26 - k * 15, 64 - k * 4, Math.round(6 - k * 3.2), 'U'); }
    // bone, two knobs at the top
    line(11, 60, 5, 59, 'p', 3); disc(3, 56, 2, 'p'); disc(3, 62, 2, 'p'); put(2, 55, 'w'); put(2, 63, 'w'); put(6, 60, 'w');
    // clip to sit on the platter
    for (let r = 44; r < 54; r++) for (let c = 0; c < 90; c++) g[r][c] = '.';
    // light along the top, gloss, shade underneath
    for (let c = 0; c < 90; c++) { let top = -1; for (let r = 0; r < 44; r++) if (meat(r, c)) { top = r; break; } if (top >= 0) rect(top, c, top + 3, c, 'V'); }
    [[12, 30, 8], [13, 28, 3], [16, 57, 1], [17, 57, 1], [20, 57, 1]].forEach(([r, c, n]) => rect(r, c, r, c + n, 'A'));
    for (let r = 37; r < 44; r++) for (let c = 0; c < 90; c++) if (meat(r, c)) put(r, c, 'X');
    // the thigh's seam, and the drumstick's line
    for (let r = 19; r <= 43; r++) { const c = 51 + Math.round(Math.abs(r - 31) * .35); if (meat(r, c)) put(r, c, 'W'); }
    // the wing: dark edge, lighter feathered top, tip pointing back and down; shadow under it
    ell(35, 42, 5, 8, 'W');
    ell(31, 30, 6, 14, 'W'); ell(31, 31, 4, 12, 'V'); rect(28, 22, 28, 38, 'A'); rect(29, 20, 29, 24, 'A');
    line(31, 17, 38, 12, 'W', 2); line(30, 18, 36, 13, 'V', 2);
    line(32, 26, 34, 32, 'W'); line(32, 33, 34, 39, 'W');
    // lettuce and carrots along the bottom
    for (let c = 3; c <= 87; c += 5) { const h = (c * 7) % 3; disc(42 - h, c, 2, c % 2 ? 'g' : 'G'); put(39 - h, c + 1, 'g'); }
    [[41, 22], [42, 47], [41, 74]].forEach(([r, c]) => { ell(r, c, 1, 4, 'V'); put(r, c + 5, 'g'); put(r - 1, c + 5, 'G'); });
    // platter
    rect(44, 0, 45, 89, 'R'); rect(44, 6, 44, 83, 'p');
    rect(46, 3, 49, 86, 'N'); rect(50, 9, 51, 80, 'J'); rect(52, 16, 52, 73, 'J');
    return outline();
  }

  /* ---------- poses through time ---------- */
  function box(poses, { v = 1, x, y, cell = .3, parent, layer }) {
    const el = R.box(`mus-${v}`, { parent, x, y, layer, html: R.pixAnim(poses.map(p => typeof p === 'string' ? musk({ v, pose: p }) : p), cell) });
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
  const swatch = Object.fromEntries(Object.entries(col).map(([n, c]) => [n, { feather: c.F, tabard: c.D }]));
  window.MK = { musk, hat, castle, turkey, box, pose, grid, col: swatch };
})();

/* tinker.js: the props (TK.gadget, TK.ICON). The running character is Chewie now (chewie.js); TK.inventor, the
   first take on it, is kept but unused. The Inventor: a tall, thin pixel tinkerer (wild hair, pink goggles
   pushed up, a big curly moustache, lab coat, pink bow tie, toolbelt, big boots) who builds a goofy gadget for
   every job. Master copy at the project root; copy it into each beat folder that uses it after changing it
   (the build copies a beat's own files only).
   Palette: the kit's k ink, p paper, n pink, w grey, plus T skin, S skin shadow, d dark grey (trousers).
   TK.inventor({ arm }) → rows for R.pix. arm: 'down' (default), 'up' (wrench raised), 'out' (pointing / holding
   something out to the right at chest height). 24 × 66 cells: draw at cell .3 → 7.2 × 19.8u. */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .pix i.T{background:#E2AE86}.pix i.S{background:#B98060}.pix i.d{background:#5A5754}
  </style>`);
  const W = 24, H = 66;
  function inventor({ arm = 'down', mouth = 'grin' } = {}) {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (r, c, v) => { if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = v; };
    const rect = (r0, c0, r1, c1, v) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(r, c, v); };
    const stamp = (r0, c0, rows) => rows.forEach((s, i) => [...s].forEach((v, j) => { if (v !== ' ') put(r0 + i, c0 + j, v); }));

    // wild hair: a mass with spikes and side tufts, grey streaks
    rect(2, 6, 9, 17, 'k');
    stamp(0, 4, ['  k   k    k  k   ', ' kk  kk   kk  kk  ', 'kkk kkkk kkkk kkk ']);
    stamp(5, 3, ['kk', 'kkk', ' kk', 'kk']); stamp(5, 18, [' kk', 'kkk', 'kk', ' kk']);
    stamp(3, 8, ['w  w', ' w  w']); stamp(3, 14, ['w', ' w']);
    // face
    rect(9, 7, 19, 16, 'T');
    rect(9, 7, 10, 16, 'k');                          // hairline
    // goggles pushed up on the forehead: pink lenses, ink rims, strap
    rect(6, 5, 6, 18, 'k');
    stamp(4, 6, ['wwwww wwwww', 'wnnnwwwnnnw', 'wnpnw wnpnw', 'wwwww wwwww']);
    // brows, eyes (ink with a paper glint), nose
    stamp(10, 8, ['kkk  kkk']);
    stamp(11, 8, ['ppp  ppp']); stamp(12, 8, ['pkk  pkk']);
    stamp(13, 11, ['SS']); stamp(14, 11, ['SS']);
    // big curly moustache, ends twirled up
    stamp(14, 4, ['kk              kk', 'k k  kkkkkkkk  k k', ' kkkkkkkkkkkkkkkk ', '   kkkkk  kkkkk   '].map(s => s.slice(0, 18)));
    // grin
    if (mouth === 'grin') { stamp(17, 9, ['kkkkkk', ' pppp ']); put(18, 9, 'T'); put(18, 14, 'T'); }
    else stamp(17, 10, ['kkkk']);
    rect(19, 8, 19, 15, 'S');
    // neck, collar, pink bow tie
    rect(20, 10, 21, 13, 'T');
    stamp(21, 7, ['pp      pp', 'ppp    ppp']);
    stamp(21, 9, ['nn  nn', 'nnnnnn', 'nn  nn']);
    put(22, 11, 'k'); put(22, 12, 'k');
    // lab coat: body, lapels, shirt, buttons
    rect(23, 6, 47, 17, 'p');
    rect(24, 10, 35, 13, 'w');
    for (let r = 23; r <= 30; r++) { put(r, 9 + Math.floor((r - 23) / 3), 'k'); put(r, 14 - Math.floor((r - 23) / 3), 'k'); }
    [27, 31, 35].forEach(r => put(r, 12, 'k'));
    // breast pocket with a pink pen and a grey screwdriver
    rect(28, 14, 30, 16, 'w'); put(26, 15, 'n'); put(27, 15, 'n'); put(26, 16, 'k'); put(27, 16, 'w');
    // toolbelt: ink belt, grey tools poking out
    rect(37, 6, 38, 17, 'k'); rect(37, 11, 38, 12, 'w');
    stamp(33, 7, ['w', 'w', 'kk', 'kk']); stamp(34, 16, ['ww', 'k', 'k']);
    rect(39, 7, 41, 9, 'd'); rect(39, 14, 41, 16, 'd');
    // coat split + tails
    for (let r = 39; r <= 47; r++) put(r, 11 + (r % 2 ? 1 : 0), 'k');
    // arms
    const sleeve = (r0, r1, c0, c1) => rect(r0, c0, r1, c1, 'p');
    if (arm === 'down' || arm === 'out') { sleeve(23, 41, 3, 5); rect(42, 3, 44, 5, 'T'); }
    if (arm === 'down') { sleeve(23, 41, 18, 20); rect(42, 18, 44, 20, 'T'); }
    if (arm === 'out') { sleeve(24, 26, 18, 23); rect(24, 22, 26, 23, 'T'); }
    if (arm === 'up') {
      sleeve(23, 41, 3, 5); rect(42, 3, 44, 5, 'T');
      sleeve(13, 25, 19, 21); rect(10, 19, 12, 21, 'T');
      // the wrench, held up: grey shaft, open jaw at the top
      rect(1, 20, 10, 20, 'w'); stamp(0, 19, ['w w']); put(1, 19, 'w'); put(1, 21, 'w');
    }
    // legs and big boots
    rect(48, 8, 61, 10, 'd'); rect(48, 13, 61, 15, 'd');
    stamp(62, 5, ['kkkkkk', 'kkkkkkk', 'kkkkkkk', 'wwwwwww']);
    stamp(62, 12, ['kkkkkk', 'kkkkkkk', 'kkkkkkk', 'wwwwwww']);
    // outline: anything coloured (not ink) next to empty gets an ink edge
    const out = g.map(r => r.slice());
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      if (g[r][c] !== '.') continue;
      const nb = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => g[a]?.[b] && g[a][b] !== '.' && g[a][b] !== 'k');
      if (nb) out[r][c] = 'k';
    }
    return out.map(r => r.join(''));
  }
  /* The gadget: a goofy contraption (28 × 20): antenna with a pink ball, a funnel on top, a dial, pink buttons,
     vents, a crank, a pink label stripe, little wheels. Draw at cell .5 → 14 × 10u. */
  function gadget() {
    const GW = 28, GH = 20, g = Array.from({ length: GH }, () => Array(GW).fill('.'));
    const put = (r, c, v) => { if (r >= 0 && r < GH && c >= 0 && c < GW) g[r][c] = v; };
    const rect = (r0, c0, r1, c1, v) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(r, c, v); };
    rect(2, 6, 6, 6, 'k'); rect(0, 5, 1, 7, 'n');
    for (let r = 2; r <= 6; r++) rect(r, 15 + (r - 2), r, 25 - (r - 2), 'w');
    rect(7, 2, 16, 25, 'w');
    rect(9, 5, 12, 8, 'p'); put(10, 6, 'k'); put(11, 7, 'k');
    [11, 13, 15].forEach(c => { put(9, c, 'n'); put(10, c, 'n'); });
    [13, 15].forEach(r => rect(r, 17, r, 23, 'k'));
    rect(15, 4, 15, 14, 'n');
    rect(10, 0, 11, 1, 'k'); rect(8, 0, 9, 0, 'n');
    rect(17, 5, 19, 8, 'k'); put(18, 6, 'p'); rect(17, 19, 19, 22, 'k'); put(18, 20, 'p');
    const out = g.map(r => r.slice());
    for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) {
      if (g[r][c] !== '.') continue;
      if ([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => g[a]?.[b] && g[a][b] !== '.' && g[a][b] !== 'k')) out[r][c] = 'k';
    }
    return out.map(r => r.join(''));
  }
  // small icons (under 144 cells: icons, exempt from the figure check)
  const ICON = {
    bulb: ['..kkkkk..', '.knnnnnk.', 'knnpnnnnk', 'knpnnnnnk', 'knnnnnnnk', '.knnnnnk.', '..knnnk..', '..kwwwk..', '..kkkkk..', '..kwwwk..', '...kkk...'],
    fish: ['....kkkkk...', '..kknnnnnk.k', '.kpknnnnnnkk', 'knnnnnnnnnnk', '.knnnnnnnnkk', '..kknnnnnk.k', '....kkkkk...'],
    funnel: ['kkkkkkkkkkk', 'kwwwwwwwwwk', '.kwwwwwwwk.', '..kwwwwwk..', '...kwwwk...', '....kwk....', '....kwk....', '....kwk....', '....kkk....'],
    gear: ['....kkk....', '..k.kwk.k..', '.kwkkwkkwk.', '..kwwwwwk..', 'kkkwwkwwkkk', 'kwwwknkwwwk', 'kkkwwkwwkkk', '..kwwwwwk..', '.kwkkwkkwk.', '..k.kwk.k..', '....kkk....'],
    mega: ['........kk.', '......kknk.', 'kkk.kknnnk.', 'kpkknnnnnk.', 'kpkknnnnnk.', 'kkk.kknnnk.', '......kknk.', '........kk.'],
    coin: ['..kkkk..', '.knnnnk.', 'knnkknnk', 'knknnnnk', 'knnkknnk', 'knnnnknk', 'knkkknnk', '.knnnnk.', '..kkkk..'],
    person: ['.k.', 'kkk', 'kkk', '.k.', 'k.k'],
  };
  window.TK = { inventor, gadget, ICON, W, H };
})();

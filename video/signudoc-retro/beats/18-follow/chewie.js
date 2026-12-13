/* chewie.js: this video's running metaphor, Chewie the mechanic, building a goofy gadget for every job.
   A higher-resolution redraw of the 14 × 40 Chewie from 3week/systems: tall and stretched (47 × 95 with headroom and reach), brown
   streaked fur, a lighter face with dark eyes and glints, a black nose, a pink bandolier with grey ammo boxes
   (the accent), long arms, big dark feet. Master copy at the project root; copy it into each beat folder that
   uses it after changing it (the build copies a beat's own files only).
   Palette: the kit's k ink, p paper, n pink, w grey, plus F fur, G light fur, D dark fur, M face/muzzle.
   TK.chewie({ arm }) → rows for R.pix (47 × 95: the top 15 rows are headroom, the right 17 columns room to reach).
   arm: 'down' (default), 'up' (big spanner held high: done!), 'out' (reaching right), 'work0' / 'work1' / 'work2'
   (reaching out with the spanner turning a bolt: up, diagonal, forward; flip 0 1 2 1 to animate). Draw at cell .3 →
   14 × 28.5u (his body is the left 9u). TK.gadget() and TK.ICON are the props. */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .pix i.F{background:#7B4A2A}.pix i.G{background:#A8703F}.pix i.D{background:#4A2C1A}.pix i.M{background:#C99A6B}
  </style>`);
  const W = 47, H = 95, OY = 15, OX = 1;          // OY: headroom for the raised arm; the width leaves room for the reach
  function chewie({ arm = 'down' } = {}) {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (r, c, v) => { r += OY; c += OX; if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = v; };
        const fur = (r, c) => { const s = (c + Math.floor(r / 3)) % 5; put(r, c, s === 0 ? 'D' : s === 3 && r % 2 ? 'G' : 'F'); };
    const span = (r, a, b, f = fur) => { for (let c = Math.round(a); c <= Math.round(b); c++) f(r, c); };
    const rect = (r0, c0, r1, c1, v) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(r, c, v); };
    const cx = 13.5;

    // head + mane falling to the shoulders
    const hw = [4, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8.5, 9, 9, 9.5, 10, 10, 10.5, 11, 11.5];
    hw.forEach((w, r) => span(r, cx - w + 0.5, cx + w - 0.5));
    // face: lighter, framed by the mane
    for (let r = 5; r <= 15; r++) { const w = r < 7 ? 4 : r < 13 ? 5 : r < 15 ? 4 : 3; span(r, cx - w + 0.5, cx + w - 0.5, (rr, c) => put(rr, c, 'G')); }
    span(6, 8, 19, (r, c) => put(r, c, 'D'));                       // heavy brow
    span(5, 9, 18, (r, c) => put(r, c, 'F'));
    rect(7, 9, 8, 11, 'k'); put(7, 9, 'p');                         // eyes, a glint each
    rect(7, 16, 8, 18, 'k'); put(7, 16, 'p');
    for (let r = 9; r <= 14; r++) span(r, r < 13 ? 10 : 11, r < 13 ? 17 : 16, (rr, c) => put(rr, c, 'M'));   // muzzle
    rect(9, 12, 10, 15, 'k'); put(11, 13, 'k'); put(11, 14, 'k');   // nose
    span(13, 11, 16, (r, c) => put(r, c, 'D')); put(13, 13, 'k'); put(13, 14, 'k');   // mouth
    for (let r = 15; r <= 18; r++) span(r, 10, 17);                  // chin fur
    // shoulders and torso
    for (let r = 20; r <= 23; r++) span(r, cx - 11 + (23 - r) * .3, cx + 11 - (23 - r) * .3);
    for (let r = 24; r <= 50; r++) span(r, 4, 23);
    // arms: long, a gap from the torso, dark hands
    const armL = () => { for (let r = 22; r <= 52; r++) span(r, 0, 2); rect(52, 0, 55, 3, 'D'); };
    const armR = () => { for (let r = 22; r <= 52; r++) span(r, 25, 27); rect(52, 24, 55, 27, 'D'); };
    for (let r = 26; r <= 50; r++) { put(r, 3, '.'); put(r, 24, '.'); }
    armL();
    if (arm === 'down') armR();
    // the hydrospanner: a long grey shaft (2 wide) with an open jaw, drawn from (r, c) in direction (dr, dc)
    const spanner = (r, c, dr, dc, len = 11) => {
      for (let i = 0; i < len; i++) { const rr = r + dr * i, cc = c + dc * i; put(rr, cc, 'w'); put(rr + (dc ? 1 : 0), cc + (dr ? 1 : 0), 'w'); }
      const er = r + dr * len, ec = c + dc * len, pr = dc ? 1 : 0, pc = dr ? 1 : 0;   // jaw: a block with a notch
      for (let i = -2; i <= 3; i++) for (let j = 0; j < 3; j++) put(er + pr * i + dr * j, ec + pc * i + dc * j, 'w');
      for (let j = 1; j < 3; j++) { put(er + dr * j, ec + dc * j, '.'); put(er + pr + dr * j, ec + pc + dc * j, '.'); }
    };
    if (arm === 'out') {
      // reaching out to the right at shoulder height, an open dark hand
      for (let r = 22; r <= 26; r++) span(r, 24, 36);
      rect(20, 37, 27, 40, 'D'); rect(19, 38, 19, 39, 'D');
    }
    if (arm === 'up') {
      // arm raised high, a big fist, the spanner held up
      for (let r = -3; r <= 23; r++) span(r, 25, 28);
      rect(-7, 24, -3, 29, 'D');
      spanner(-8, 26, -1, 0, 6);
    }
    if (typeof arm === 'string' && arm.startsWith('work')) {
      // reaching out to the hull at chest height, the spanner turning a bolt: work0 up, work1 diagonal, work2 forward
      for (let r = 22; r <= 26; r++) span(r, 24, 32);
      rect(21, 32, 27, 36, 'D');
      const k = +arm.slice(4) || 0;
      if (k === 0) spanner(20, 34, -1, 0, 9);
      if (k === 1) { for (let i = 0; i < 8; i++) { put(21 - i, 36 + i, 'w'); put(22 - i, 36 + i, 'w'); put(21 - i, 37 + i, 'w'); }
                     for (const [r, c] of [[11, 44], [12, 44], [12, 45], [13, 45], [11, 46], [10, 44], [10, 43], [13, 46], [14, 46]]) put(r, c, 'w'); }
      if (k === 2) spanner(23, 37, 0, 1, 6);
    }
    // bandolier: left shoulder to right hip, pink, grey ammo boxes along it
    for (let i = 0; i <= 26; i++) {
      const r = 20 + i, c = Math.round(6 + i * 0.62);
      for (let d = -1; d <= 1; d++) put(r, c + d, 'n');
      if (i % 4 === 2) { put(r, c - 1, 'w'); put(r, c, 'w'); put(r - 1, c - 1, 'w'); put(r - 1, c, 'w'); }
    }
    // hips, legs with a gap, big dark feet
    for (let r = 51; r <= 54; r++) span(r, 6, 21);
    for (let r = 55; r <= 75; r++) { span(r, 6, 12); span(r, 15, 21); }
    rect(76, 4, 79, 12, 'D'); rect(76, 15, 79, 23, 'D');
    // shaggy edges: every third row the fur sticks out a pixel past each edge
    const isFur = v => v === 'F' || v === 'G' || v === 'D';
    for (let r = OY + 2; r < OY + 74; r += 3) {
      const row = g[r], add = [];
      for (let c = 0; c < W; c++) if (isFur(row[c]) && (row[c - 1] === '.' || c === 0)) add.push(c - 1);
      for (let c = 0; c < W; c++) if (isFur(row[c]) && (row[c + 1] === '.' || c === W - 1)) add.push(c + 1);
      add.forEach(c => { if (row[c] === '.') row[c] = 'D'; });
    }
    // outline: an ink edge round the silhouette
    const out = g.map(r => r.slice());
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      if (g[r][c] !== '.') continue;
      if ([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => g[a]?.[b] && g[a][b] !== '.' && g[a][b] !== 'k')) out[r][c] = 'k';
    }
    return out.map(r => r.join(''));
  }
  /* chewieBox: every pose in one sprite (down, work0-2, up, out); act() picks one through time.
     plan: [[t, 'down' | 'work' | 'up' | 'out'], ...] until end. 'work' turns the spanner 0 1 2 1 at 7.5 fps, a quiet
     clank per turn (cued on `layer`). */
  const POSES = ['down', 'work0', 'work1', 'work2', 'up', 'out'];
  function chewieBox({ x, y, cell = .3, parent, layer }) {
    const el = R.box('', { parent, x, y, layer, html: R.pixAnim(POSES.map(a => chewie({ arm: a })), cell) });
    el._fr = [...el.querySelector('.flip').children];
    return el;
  }
  function act(el, plan, end, { layer, clank = -13 } = {}) {
    const show = k => el._fr.forEach((c, i) => { c.style.display = i === k ? '' : 'none'; });
    plan.forEach(([t, what], i) => {
      const b = i + 1 < plan.length ? plan[i + 1][0] : end;
      if (what === 'work') {
        R.every(t, b, tt => show([1, 2, 3, 2][Math.floor((tt - t) * 7.5 + 1e-6) % 4]));
        if (layer) for (let u = t + 0.27; u < b - 0.05; u += 0.533) R.sfx('thunk', u, { vol: clank, layer });
      } else { const k = POSES.indexOf(what); R.every(t, b, () => show(k)); }
    });
  }
  window.TK = Object.assign(window.TK || {}, { chewie, chewieBox, act, CW: W, CH: H });
})();

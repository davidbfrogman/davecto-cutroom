/* falcon.js: the Millennium Falcon, top-down, nose to the right: round saucer, the two forward mandibles with the
   gap between them, the cockpit tube off the starboard side (bottom, nose right), the round dish, the central turret,
   panel lines and plating, side bays, and the engine glow along the back in pink. 62 × 58 cells; draw at cell .5 →
   31 × 29u. Master copy at the project root; copy it into each beat folder that uses it after changing it.
   Palette: the kit's k ink, p paper, n pink, w grey, plus H light plating, J dark panels.
   TK.falcon({ lines }) → rows for R.pix. lines: true = a blueprint line drawing (outline and panel lines in paper).
   TK.assemble(pix, s0, a, b, end, { ghost }) builds it: from s0 every hull cell shows faint (ghost), from a to b blocks
   of plating snap in from the engines forward, from b it's whole. Returns where the newest block is (cells) at t,
   for sparks. */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .pix i.H{background:#DCDCDC}.pix i.J{background:#8A8A8A}
  </style>`);
  const W0 = 58, H0 = 62;   // drawn nose-up, then turned to face right
  function falcon({ lines = false } = {}) {
    const g = Array.from({ length: H0 }, () => Array(W0).fill('.'));
    const put = (r, c, v) => { r = Math.round(r); c = Math.round(c); if (r >= 0 && r < H0 && c >= 0 && c < W0) g[r][c] = v; };
    const on = (r, c) => g[r]?.[c] && g[r][c] !== '.';
    const cx = 25, cy = 36, R = 23;
    // hull: the saucer + the mandibles, minus the gap between them
    for (let r = 0; r < H0; r++) for (let c = 0; c < W0; c++) {
      const d = Math.hypot(r - cy, c - cx);
      const disk = d <= R, prong = r >= 2 && r <= cy && c >= cx - 14 && c <= cx + 14;
      const gap = c >= cx - 3 && c <= cx + 3 && r <= cy - R + 9;
      const trim = r <= 3 && (c === cx - 14 || c === cx + 14 || c === cx - 4 || c === cx + 4);
      if ((disk || prong) && !gap && !trim) {
        const plate = (Math.floor((c + 1) / 5) + Math.floor(r / 5)) % 3 === 0;
        g[r][c] = plate ? 'H' : 'w';
      }
    }
    // mandible equipment bays
    for (let r = 5; r <= 19; r++) { for (const c of [14, 15, 16, 17, 33, 34, 35, 36]) put(r, c, 'J'); }
    for (let r = 6; r <= 18; r += 3) { put(r, 15, 'k'); put(r, 35, 'k'); }
    // concentric ring and radial panel lines
    for (let a = 0; a < 360; a += 4) { const t = a * Math.PI / 180; if (a % 8 === 0) put(cy + 14 * Math.sin(t), cx + 14 * Math.cos(t), 'J'); }
    for (let a = 15; a < 360; a += 30) { const t = a * Math.PI / 180; for (let s = 7; s <= R - 2; s++) put(cy + s * Math.sin(t), cx + s * Math.cos(t), 'J'); }
    // engine glow along the back
    for (let r = 0; r < H0; r++) for (let c = 0; c < W0; c++) {
      const d = Math.hypot(r - cy, c - cx);
      if (d >= R - 2.6 && d <= R && r - cy > 9 && Math.abs(c - cx) < 17) g[r][c] = 'n';
    }
    // side bays
    for (let r = cy - 2; r <= cy + 2; r++) { put(r, cx - R + 1, 'J'); put(r, cx - R + 2, 'J'); put(r, cx + R - 1, 'J'); put(r, cx + R - 2, 'J'); }
    // central turret
    for (let r = -5; r <= 5; r++) for (let c = -5; c <= 5; c++) { const d = Math.hypot(r, c); if (d <= 4.6) put(cy + r, cx + c, d > 3.4 ? 'k' : d > 1.6 ? 'J' : 'p'); }
    // the dish, port side forward
    const dy = 26, dx = 13;
    for (let r = -5; r <= 5; r++) for (let c = -5; c <= 5; c++) { const d = Math.hypot(r, c); if (d <= 4.8) put(dy + r, dx + c, d > 3.7 ? 'k' : 'p'); }
    put(dy, dx, 'k'); put(dy - 1, dx + 1, 'J'); put(dy + 1, dx - 1, 'J');
    // the cockpit: a tube out of the starboard side, angled forward, ending in the round cockpit
    for (let i = 0; i <= 7; i++) { const r = cy - 6 - i, c = cx + R - 5 + i * 0.7; for (let k = 0; k < 6; k++) put(r, c + k, k === 0 || k === 5 ? 'J' : 'w'); }
    for (let r = -5; r <= 5; r++) for (let c = -5; c <= 5; c++) { const d = Math.hypot(r, c); if (d <= 4.8) put(21 + r, 51 + c, d > 3.8 ? 'J' : 'w'); }
    for (const [r, c] of [[17, 49], [17, 50], [17, 51], [17, 52], [17, 53], [18, 48], [18, 54], [19, 50], [19, 51], [19, 52]]) put(r, c, 'k');
    put(20, 49, 'p'); put(22, 50, 'H');
    // outline
    const out = g.map(r => r.slice());
    for (let r = 0; r < H0; r++) for (let c = 0; c < W0; c++) {
      if (g[r][c] !== '.') continue;
      if ([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => on(a, b) && g[a][b] !== 'k')) out[r][c] = 'k';
    }
    // turn: nose up → nose right (clockwise)
    let rows = Array.from({ length: W0 }, (_, c) => Array.from({ length: H0 }, (_, j) => out[H0 - 1 - j][c]).join(''));
    if (lines) rows = rows.map(s => s.replace(/[wHn]/g, '.').replace(/[kJ]/g, 'p'));
    return rows;
  }

  function assemble(pix, s0, a, b, end, { ghost = .16, block = 5, seed = 5, cols = H0 } = {}) {
    const grid = pix.classList.contains('pix') ? pix : pix.querySelector('.pix');
    const cells = [...grid.children].map((el, i) => ({ el, r: Math.floor(i / cols), c: i % cols })).filter(o => o.el.className);
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const blocks = {};
    cells.forEach(o => { const k = `${Math.floor(o.c / block)},${Math.floor(o.r / block)}`; (blocks[k] ||= { c: Math.floor(o.c / block), r: Math.floor(o.r / block), cells: [] }).cells.push(o); });
    const order = Object.values(blocks).map(bk => ({ ...bk, key: bk.c + rnd() * 2.5 })).sort((x, y) => x.key - y.key);
    let last = -1;
    const set = k => { if (k === last) return; last = k; order.forEach((bk, i) => bk.cells.forEach(o => { o.el.style.opacity = i < k ? 1 : ghost; })); };
    R.every(s0, a, () => set(0));
    R.every(a, b, t => set(Math.round(R.clamp((t - a) / (b - a)) * order.length)));
    R.every(b, end, () => set(order.length));
    return t => { const k = Math.min(order.length - 1, Math.max(0, Math.round(R.clamp((t - a) / (b - a)) * order.length) - 1)); const bk = order[k]; return { c: (bk.c + .5) * block, r: (bk.r + .5) * block }; };
  }
  window.TK = Object.assign(window.TK || {}, { falcon, assemble, FW: H0, FH: W0 });
})();

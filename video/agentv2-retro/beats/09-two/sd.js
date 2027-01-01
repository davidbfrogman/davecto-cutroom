/* sd.js: this video's small props (signudoc). Master copy at the project root; copy into each beat folder that uses it.
   Load after sw.js (it uses sw.js's H / J greys).
   SD.BOOM               10 × 10 pink burst (draw with data-lowres: it's an icon)
   SD.stars(parent, n, { x, y, w, h, seed })  a static star field (paper squares)
   SD.cloudcity()        60 × 40: Cloud City, a disc on a stalk with towers and pink rim lights (Salesforce's cloud)
   SD.person(v)          12 × 14 customer icon: head + shoulders (v = fill letter)
   SD.sig(parent, x, y, w, h, a, b, layer)  a pen signature drawn from a to b (SVG stroke on twos) */
(() => {
  const BOOM = ['...n..n...', '.n.nnnn.n.', '..nnppnn..', '.nnppppnn.', 'nnppppppnn', 'nnppppppnn', '.nnppppnn.', '..nnppnn..', '.n.nnnn.n.', '...n..n...'];
  function stars(parent, n, { x = 0, y = 0, w = 100, h = 177.78, seed = 7 } = {}) {
    R.seed(seed);
    for (let i = 0; i < n; i++) {
      const s = R.box('star', { parent, x: +(x + R.rnd() * w).toFixed(1), y: +(y + R.rnd() * h).toFixed(1) });
      s.style.opacity = (0.35 + R.rnd() * 0.6).toFixed(2);
    }
  }
  function grid(W, H) {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (r, c, v) => { r = Math.round(r); c = Math.round(c); if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = v; };
    const rect = (r0, c0, r1, c1, v) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(r, c, v); };
    const outline = () => {
      const out = g.map(r => r.slice());
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
        if (g[r][c] !== '.') continue;
        if ([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => g[a]?.[b] && g[a][b] !== '.' && g[a][b] !== 'k')) out[r][c] = 'k';
      }
      return out.map(r => r.join(''));
    };
    return { g, put, rect, outline };
  }
  function cloudcity() {
    const { put, rect, outline } = grid(60, 40);
    const cx = 29.5;
    // towers on the deck, tallest in the middle
    rect(1, 28, 6, 31, 'H'); put(0, 29, 'n'); put(0, 30, 'n');
    rect(5, 22, 12, 37, 'H'); rect(8, 16, 12, 43, 'H'); rect(3, 25, 12, 26, 'p'); rect(3, 33, 12, 34, 'p');
    for (let c = 17; c <= 42; c += 3) rect(10, c, 10, c, 'J');
    for (let c = 23; c <= 36; c += 3) rect(7, c, 7, c, 'J');
    // the disc
    for (let r = 13; r <= 21; r++) {
      const k = (r - 17) / 4.6, hw = Math.sqrt(Math.max(0, 1 - k * k)) * 29;
      rect(r, Math.round(cx - hw), r, Math.round(cx + hw), r < 17 ? 'H' : 'J');
    }
    for (let c = 4; c <= 55; c += 5) put(17, c, 'n');
    // the stalk, tapering, and the vane at the bottom
    for (let r = 22; r <= 34; r++) { const hw = 6 - (r - 22) * 0.3; rect(r, Math.round(cx - hw), r, Math.round(cx + hw), r % 3 ? 'J' : 'w'); }
    rect(35, 20, 37, 39, 'J'); rect(38, 26, 38, 33, 'J');
    return outline();
  }
  function person(v = 'w') {
    const { rect, outline } = grid(12, 14);
    rect(1, 4, 5, 7, v); rect(0, 5, 0, 6, v); rect(2, 3, 4, 8, v);
    rect(7, 2, 12, 9, v); rect(8, 1, 12, 10, v);
    return outline();
  }
  function sig(parent, x, y, w, h, a, b, layer) {
    const d = 'M2 30 C 8 4, 14 4, 14 26 S 22 40, 26 18 S 34 2, 36 24 S 44 34, 48 20 L 52 26 C 58 34, 66 10, 70 20 S 80 30, 96 14';
    const el = R.box('', { parent, x, y, w, h, layer, html: `<svg viewBox="0 0 100 40" preserveAspectRatio="none" style="width:100%;height:100%;overflow:visible"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="3.2" stroke-linecap="square" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg>` });
    const p = el.querySelector('path');
    R.every(a - 0.2, b + 0.2, t => p.setAttribute('stroke-dashoffset', (100 - R.clamp((t - a) / (b - a)) * 100).toFixed(1)));
    return el;
  }
  window.SD = { BOOM, stars, cloudcity, person, sig };
})();

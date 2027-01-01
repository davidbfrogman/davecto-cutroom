/* crew.js: this video's new cast (mtechlong: six tools = six crew members), drawn tall like sw.js / rebels.js. Load
   after sw.js and rebels.js (uses TK.box / TK.pose / TK.han). Master copy at the project root; sync.sh copies it.
   Palette: the kit's k p n g w, sw.js's B A S T L V H J U Q, rebels.js's X Y Z, plus O green skin, P its shade,
     I inner ear, R robe brown, W robe dark, K cream, N cream shade.
   TK.jawa({ pose })     30 × 46. Hood, glowing eyes. 'stand' | 'up' (both arms up: "Utinni!") | 'tool' (holding out a spanner)
   TK.mando({ pose })    46 × 88. The Mandalorian: T-visor, beskar, cape. 'stand' | 'point' | 'puck' (a pink bounty puck)
   TK.grogu({ pose })    44 × 34. 'stand' | 'berry' (a pink berry in both hands) | 'force' (one hand up)
   TK.pram()             48 × 26. His floating pram: draw Grogu first, the pram over his lower half
   TK.yoda({ pose })     48 × 58. 'stand' (cane) | 'force' (hand out) | 'saber' (green blade up right)
   TK.obi({ pose })      44 × 88. Old Obi-Wan: white beard, brown robe. 'stand' | 'wave' (the mind trick)
   TK.trooper({ pose })  42 × 86. Stormtrooper. 'stand' | 'reveal' (helmet under his arm: it's Han) | 'point'
   TK.xwing()            51 × 56. X-wing from above, nose up, R2 in the socket
   TK.destroyer()        92 × 40. Star Destroyer, side on, nose left
   TK.person(v)          22 × 28. Head and shoulders, v = the shirt's letter
   TK.sil(rows, v)       the same rows as one flat silhouette (default ink) */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .pix i.O{background:#93AD62}.pix i.P{background:#66803F}.pix i.I{background:#D79A86}.pix i.R{background:#7A5433}
    .pix i.W{background:#4A311E}.pix i.K{background:#E9DCBF}.pix i.N{background:#C0AC84}
  </style>`);
  const grid = (W, H) => {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (r, c, v) => { r = Math.round(r); c = Math.round(c); if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = v; };
    const rect = (r0, c0, r1, c1, v) => { for (let r = Math.round(r0); r <= Math.round(r1); r++) for (let c = Math.round(c0); c <= Math.round(c1); c++) put(r, c, v); };
    const line = (r0, c0, r1, c1, v, wd = 1) => {
      const n = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0)) * 2 || 1;
      for (let i = 0; i <= n; i++) { const r = r0 + (r1 - r0) * i / n, c = c0 + (c1 - c0) * i / n; for (let d = 0; d < wd; d++) put(r, c + d, v); }
    };
    const oval = (r0, c0, ry, rx, f) => { for (let r = Math.floor(r0 - ry); r <= r0 + ry; r++) for (let c = Math.floor(c0 - rx); c <= c0 + rx; c++) { const d = Math.hypot((r - r0) / ry, (c - c0) / rx); if (d <= 1) put(r, c, typeof f === 'function' ? f(d, r, c) : f); } };
    const outline = (skip = 'k') => {
      const out = g.map(r => r.slice());
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
        if (g[r][c] !== '.') continue;
        if ([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => g[a]?.[b] && g[a][b] !== '.' && !skip.includes(g[a][b]))) out[r][c] = 'k';
      }
      return out.map(r => r.join(''));
    };
    return { g, put, rect, line, oval, outline };
  };

  function jawa({ pose = 'stand' } = {}) {
    const { put, rect, line, oval, outline } = grid(30, 46), cx = 14;
    for (let r = 18; r <= 43; r++) { const w = 7 + (r - 18) * .16; rect(r, cx - w, r, cx + w, 'R'); }       // robe
    [[22, -4, 43, -6], [24, 1, 43, 1], [22, 5, 43, 8]].forEach(([a, b, c, d]) => line(a, cx + b, c, cx + d, 'W'));
    oval(11, cx, 10.5, 9.5, 'R'); rect(0, cx - 2, 2, cx + 1, 'R');                                            // pointed hood
    oval(11, cx, 9.5, 8.5, (d, r) => r < 5 ? 'A' : 'R');
    oval(12, cx, 7, 6.2, 'k');                                                                               // the dark inside
    [cx - 3, cx + 3].forEach(c => { oval(12, c, 1.9, 1.9, 'Y'); put(12, c, 'X'); put(11, c, 'p'); });
    line(21, cx - 6, 34, cx + 7, 'L', 2); for (let i = 0; i < 4; i++) rect(23 + i * 3, cx - 4 + i * 3, 24 + i * 3, cx - 3 + i * 3, 'w'); // bandolier
    rect(44, cx - 6, 45, cx - 2, 'k'); rect(44, cx + 2, 45, cx + 6, 'k');
    if (pose === 'up') {
      line(22, cx - 8, 9, cx - 13, 'R', 3); rect(6, cx - 13, 8, cx - 11, 'k');
      line(22, cx + 6, 9, cx + 11, 'R', 3); rect(6, cx + 12, 8, cx + 14, 'k');
    } else {
      line(21, cx - 8, 33, cx - 10, 'R', 3); rect(34, cx - 10, 35, cx - 8, 'k');
      if (pose === 'tool') { rect(21, cx + 7, 24, cx + 12, 'R'); rect(21, cx + 13, 24, cx + 14, 'k'); rect(12, cx + 13, 20, cx + 14, 'w'); rect(9, cx + 11, 11, cx + 12, 'w'); rect(9, cx + 15, 11, cx + 15, 'w'); rect(11, cx + 12, 12, cx + 15, 'w'); }
      else { line(21, cx + 6, 33, cx + 8, 'R', 3); rect(34, cx + 8, 35, cx + 10, 'k'); }
    }
    return outline();
  }

  function mando({ pose = 'stand' } = {}) {
    const { put, rect, line, outline } = grid(46, 88), cx = 15;
    for (let r = 22; r <= 80; r++) { const w = 11 + (r - 22) * .045; rect(r, cx - w, r, cx + w, 'W'); }        // cape
    line(6, cx + 11, 46, cx + 11, 'J', 2); rect(2, cx + 10, 8, cx + 13, 'w'); rect(0, cx + 10, 1, cx + 10, 'w'); rect(0, cx + 13, 1, cx + 13, 'w'); // the forked rifle on his back
    [4, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 6].forEach((w, r) => rect(r, cx - w, r, cx + w, 'w'));  // helmet
    rect(1, cx - 4, 3, cx - 3, 'p'); rect(4, cx - 7, 6, cx - 6, 'p');
    rect(0, cx + 5, 17, cx + 8, '.'); [6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 6].forEach((w, i) => rect(i + 1, cx + 5, i + 1, cx + w, 'J'));  // shade side
    rect(6, cx - 7, 9, cx + 7, 'k'); rect(10, cx - 5, 10, cx + 5, 'k'); rect(8, cx - 1, 17, cx + 1, 'k');         // the T visor
    rect(7, cx - 5, 7, cx - 3, 'U'); rect(12, cx - 6, 16, cx - 4, 'J'); rect(13, cx + 4, 16, cx + 5, 'U');
    rect(18, cx - 4, 20, cx + 4, 'W');                                                                         // cowl
    rect(20, cx - 9, 45, cx + 9, 'L');
    rect(22, cx - 8, 31, cx - 1, 'w'); rect(22, cx + 1, 31, cx + 8, 'w'); rect(22, cx + 6, 31, cx + 8, 'J'); rect(22, cx - 7, 23, cx - 5, 'p'); // chest plates
    rect(28, cx - 1, 30, cx + 1, 'J'); rect(33, cx - 5, 39, cx + 5, 'w'); rect(33, cx + 3, 39, cx + 5, 'J');
    line(21, cx + 7, 42, cx - 7, 'B', 2); rect(43, cx - 9, 46, cx + 9, 'B'); rect(43, cx - 2, 46, cx + 2, 'H'); for (const c of [-8, -5, 4, 7]) rect(44, cx + c, 45, cx + c + 1, 'w');
    rect(47, cx - 8, 74, cx - 2, 'U'); rect(47, cx + 2, 74, cx + 8, 'U'); rect(50, cx - 8, 58, cx - 3, 'w'); rect(50, cx + 3, 58, cx + 8, 'J'); // legs, thigh plates
    rect(63, cx - 7, 71, cx - 3, 'J'); rect(47, cx + 8, 57, cx + 10, 'B');
    rect(75, cx - 9, 86, cx - 2, 'B'); rect(75, cx + 2, 86, cx + 9, 'B'); rect(75, cx - 9, 76, cx - 2, 'L'); rect(75, cx + 2, 76, cx + 9, 'L');
    const arm = c => { rect(21, c, 46, c + 3, 'U'); rect(20, c - 1, 27, c + 4, 'w'); rect(34, c, 42, c + 3, 'J'); rect(47, c, 50, c + 3, 'B'); };
    arm(cx - 13);
    if (pose === 'stand') arm(cx + 10);
    else {
      rect(20, cx + 9, 27, cx + 14, 'w'); rect(22, cx + 14, 26, cx + 25, 'U'); rect(22, cx + 17, 26, cx + 22, 'J'); rect(21, cx + 26, 26, cx + 28, 'B');
      if (pose === 'point') rect(22, cx + 29, 23, cx + 30, 'B');
      else { rect(18, cx + 22, 20, cx + 30, 'J'); rect(16, cx + 24, 17, cx + 28, 'n'); }
    }
    return outline();
  }

  function ears(G, r, cx, reach, sag) {                                                                        // long green ears, pink inside
    for (const s of [-1, 1]) for (let i = 0; i <= reach; i++) {
      const k = i / reach, h = (1 - k) * 3.2 + .6, y = r + k * sag;
      for (let d = -h; d <= h; d++) G.put(y + d, cx + s * (7 + i), Math.abs(d) < h - 1.4 && k < .8 ? 'I' : d > h - 1.2 ? 'P' : 'O');
    }
  }
  function grogu({ pose = 'stand' } = {}) {
    const G = grid(44, 34), { put, rect, oval, line, outline } = G, cx = 21;
    for (let r = 19; r <= 33; r++) { const w = 7 + (r - 19) * .2; rect(r, cx - w, r, cx + w, 'N'); }
    rect(18, cx - 7, 21, cx + 7, 'K'); rect(22, cx, 33, cx, 'R'); line(23, cx - 5, 33, cx - 7, 'R'); line(23, cx + 5, 33, cx + 7, 'R');
    ears(G, 9, cx, 13, 1);
    oval(10, cx, 9.5, 9.2, (d, r) => r > 16 ? 'P' : 'O');
    for (let c = cx - 3; c <= cx + 3; c += 2) put(1, c, 'H'); rect(4, cx - 4, 4, cx + 4, 'P');
    for (const c of [cx - 5, cx + 4]) { oval(10.5, c + .5, 2.9, 2.7, 'k'); rect(9, c, 9, c + 1, 'p'); put(12, c + 1, 'U'); }
    rect(12, cx - 1, 12, cx, 'P');
    if (pose === 'berry') { oval(17, cx, 3.2, 3.4, (d, r, c) => r < 16 && c < cx ? 'p' : 'n'); put(13, cx, 'g'); put(13, cx + 1, 'g'); rect(17, cx - 7, 20, cx - 4, 'O'); rect(17, cx + 4, 20, cx + 7, 'O'); rect(21, cx - 8, 24, cx - 5, 'N'); rect(21, cx + 5, 24, cx + 8, 'N'); }
    else {
      rect(15, cx - 2, 15, cx + 2, 'P'); rect(22, cx - 8, 25, cx - 6, 'O');
      if (pose === 'force') { line(22, cx + 7, 18, cx + 12, 'N', 3); rect(13, cx + 13, 17, cx + 15, 'O'); put(12, cx + 13, 'O'); put(12, cx + 15, 'O'); }
      else rect(22, cx + 6, 25, cx + 8, 'O');
    }
    return outline();
  }
  function pram() {
    const { rect, oval, put, outline } = grid(48, 26), cx = 23.5;
    oval(4, cx, 18, 22, (d, r, c) => r < 4 ? '.' : r < 6 ? 'p' : c > cx + 12 ? 'J' : c < cx - 14 ? 'p' : 'w');
    rect(8, cx - 18, 8, cx + 18, 'J'); oval(13, cx, 3, 4, 'J'); oval(13, cx, 1.6, 2, 'n');
    rect(23, cx - 9, 23, cx + 9, 'n'); rect(25, cx - 5, 25, cx + 5, 'n');
    return outline('kn');
  }

  function yoda({ pose = 'stand' } = {}) {
    const G = grid(48, 58), { put, rect, line, oval, outline } = G, cx = 20;
    for (let r = 24; r <= 54; r++) { const w = 8 + (r - 24) * .14; rect(r, cx - w, r, cx + w, 'N'); }          // robe
    rect(24, cx - 3, 54, cx + 3, 'K'); line(24, cx - 5, 40, cx, 'R', 2); line(24, cx + 4, 40, cx, 'R', 2); rect(38, cx - 9, 40, cx + 9, 'R'); rect(38, cx - 1, 40, cx + 1, 'w');
    line(42, cx - 6, 54, cx - 8, 'R'); line(42, cx + 6, 54, cx + 8, 'R');
    rect(55, cx - 8, 57, cx - 2, 'P'); rect(55, cx + 2, 57, cx + 8, 'P');
    ears(G, 10, cx, 12, 2);
    oval(11, cx, 10, 9, (d, r) => r > 18 ? 'P' : 'O');
    rect(4, cx - 5, 4, cx + 5, 'P'); rect(6, cx - 4, 6, cx + 4, 'P');                                          // wrinkles
    for (const s of [-1, 1]) { put(8, cx + s * 9, 'H'); put(7, cx + s * 9, 'H'); put(6, cx + s * 8, 'H'); put(13, cx + s * 8, 'H'); }  // wisps
    for (const c of [cx - 4, cx + 4]) { rect(8, c - 2, 8, c + 2, 'P'); rect(9, c - 2, 11, c + 2, 'K'); rect(9, c - 1, 11, c + 1, 'k'); put(9, c - 1, 'p'); rect(12, c - 2, 12, c + 2, 'P'); }
    rect(13, cx - 1, 14, cx + 1, 'P'); rect(17, cx - 4, 17, cx + 4, 'W'); rect(20, cx - 3, 22, cx + 3, 'P');
    rect(21, cx - 8, 24, cx - 4, 'K'); rect(21, cx + 4, 24, cx + 8, 'K');                                        // collar
    if (pose === 'stand') { line(26, cx - 10, 38, cx - 12, 'N', 4); rect(39, cx - 12, 41, cx - 9, 'O'); line(26, cx + 8, 37, cx + 10, 'N', 4); rect(38, cx + 11, 40, cx + 14, 'O'); rect(34, cx + 13, 57, cx + 14, 'L'); }
    else if (pose === 'force') { line(26, cx - 10, 38, cx - 12, 'N', 4); rect(39, cx - 12, 41, cx - 9, 'O'); rect(25, cx + 8, 31, cx + 17, 'N'); rect(31, cx + 8, 32, cx + 16, 'R'); rect(25, cx + 18, 29, cx + 21, 'O'); for (const r of [23, 25, 27]) rect(r, cx + 22, r, cx + 24, 'O'); put(22, cx + 21, 'O'); rect(23, cx + 20, 24, cx + 21, 'O'); }
    else { line(26, cx - 10, 36, cx - 6, 'N', 4); rect(34, cx - 3, 37, cx + 4, 'O'); line(26, cx + 8, 34, cx + 6, 'N', 4); line(35, cx + 5, 31, cx + 9, 'J', 3); line(30, cx + 10, 2, cx + 24, 'g', 3); line(30, cx + 11, 3, cx + 25, 'p'); }
    return outline('kg');
  }

  function obi({ pose = 'stand' } = {}) {
    const { put, rect, line, oval, outline } = grid(44, 88), cx = 15;
    for (let r = 20; r <= 85; r++) { const w = r < 26 ? 8 + (r - 20) * .6 : 12 + (r - 26) * .03; rect(r, cx - w, r, cx + w, 'R'); }
    rect(20, cx - 5, 82, cx + 5, 'K'); line(20, cx - 5, 42, cx + 2, 'N', 2); line(20, cx + 4, 42, cx - 2, 'N', 2);
    rect(43, cx - 6, 46, cx + 6, 'B'); rect(43, cx - 1, 46, cx + 1, 'w'); rect(47, cx + 4, 54, cx + 5, 'w');          // belt, the saber on it
    rect(50, cx, 82, cx, 'N'); rect(26, cx - 6, 82, cx - 6, 'W'); rect(26, cx + 6, 82, cx + 6, 'W');
    rect(83, cx - 6, 86, cx - 1, 'B'); rect(83, cx + 1, 86, cx + 6, 'B');
    oval(19, cx, 5, 10, 'W'); rect(17, cx - 4, 20, cx + 4, 'K');                                                  // hood folded at the neck
    oval(8, cx, 9, 7.6, 'H'); rect(0, cx - 4, 1, cx + 3, 'p'); rect(2, cx - 6, 3, cx - 2, 'p');                         // white hair
    rect(5, cx - 5, 14, cx + 5, 'S'); rect(4, cx - 4, 4, cx + 4, 'S'); rect(7, cx - 5, 7, cx - 2, 'H'); rect(7, cx + 2, 7, cx + 5, 'H');
    rect(8, cx - 4, 9, cx - 3, 'k'); rect(8, cx + 3, 9, cx + 4, 'k'); put(8, cx - 4, 'p'); put(8, cx + 3, 'p');
    rect(9, cx, 11, cx + 1, 'T'); put(6, cx - 2, 'T'); put(6, cx + 2, 'T');
    rect(12, cx - 5, 19, cx + 5, 'p'); rect(20, cx - 3, 21, cx + 3, 'p'); rect(14, cx - 2, 14, cx + 2, 'T'); rect(12, cx - 6, 16, cx - 6, 'H'); rect(16, cx + 4, 19, cx + 5, 'H'); line(17, cx - 1, 20, cx - 1, 'H'); // beard
    const arm = (c, s) => { line(24, c, 46, c + s, 'R', 4); line(24, c + (s < 0 ? 3 : 0), 46, c + s + (s < 0 ? 3 : 0), 'W'); rect(47, c + s, 50, c + s + 3, 'S'); };
    arm(cx - 14, -1);
    if (pose === 'stand') arm(cx + 11, 1);
    else {
      rect(23, cx + 9, 31, cx + 20, 'R'); rect(31, cx + 10, 36, cx + 18, 'R'); rect(32, cx + 11, 36, cx + 17, 'W');          // the wide sleeve
      rect(21, cx + 21, 26, cx + 24, 'S'); for (const c of [21, 23]) rect(15, cx + c, 20, cx + c, 'S'); rect(17, cx + 25, 20, cx + 25, 'S'); put(23, cx + 20, 'S'); rect(16, cx + 22, 20, cx + 22, 'T');
    }
    return outline();
  }

  function trooper({ pose = 'stand' } = {}) {
    const { put, rect, line, oval, outline, g } = grid(42, 86), cx = 16;
    const helmet = (r0, c0) => {
      [5, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9, 8, 8, 7, 6].forEach((w, r) => rect(r0 + r, c0 - w, r0 + r, c0 + w, 'p'));
      rect(r0 + 2, c0 + 5, r0 + 15, c0 + 7, 'H'); rect(r0 + 5, c0 - 7, r0 + 5, c0 + 7, 'k');
      rect(r0 + 7, c0 - 6, r0 + 9, c0 - 2, 'k'); rect(r0 + 10, c0 - 6, r0 + 10, c0 - 4, 'k'); rect(r0 + 7, c0 + 2, r0 + 9, c0 + 6, 'k'); rect(r0 + 10, c0 + 4, r0 + 10, c0 + 6, 'k');
      rect(r0 + 8, c0 - 5, r0 + 8, c0 - 4, 'U'); rect(r0 + 10, c0, r0 + 11, c0, 'J');
      rect(r0 + 13, c0 - 4, r0 + 14, c0 + 4, 'k'); for (let c = c0 - 3; c <= c0 + 3; c += 2) put(r0 + 14, c, 'p');
      rect(r0 + 13, c0 - 8, r0 + 14, c0 - 6, 'J'); rect(r0 + 13, c0 + 6, r0 + 14, c0 + 8, 'J'); rect(r0 + 16, c0 - 2, r0 + 17, c0 + 2, 'U');
    };
    rect(18, cx - 4, 20, cx + 4, 'k');
    if (pose === 'reveal') {                                                                                     // Han's head on the armour
      TK.han({}).slice(0, 20).forEach((s, r) => s.slice(5, 26).split('').forEach((v, c) => { if (v !== '.') put(r, c + cx - 10, v); }));
    } else helmet(0, cx);
    rect(21, cx - 9, 36, cx + 9, 'p'); rect(21, cx + 6, 36, cx + 9, 'H'); rect(27, cx - 8, 27, cx + 8, 'J'); line(28, cx, 36, cx, 'H'); // chest
    rect(37, cx - 7, 43, cx + 7, 'H'); rect(37, cx - 7, 37, cx + 7, 'k'); rect(39, cx - 5, 41, cx - 1, 'k'); put(40, cx - 4, 'n'); put(40, cx - 2, 'p');
    rect(44, cx - 8, 47, cx + 8, 'p'); rect(44, cx - 8, 44, cx + 8, 'J'); for (const c of [-7, -3, 2, 6]) rect(45, cx + c, 46, cx + c + 1, 'w');
    rect(48, cx - 8, 50, cx + 8, 'k');
    for (const s of [-1, 1]) {
      const a = s < 0 ? cx - 8 : cx + 2, b = a + 6;
      rect(50, a, 61, b, 'p'); rect(62, a, 63, b, 'k'); rect(64, a, 67, b, 'H'); rect(68, a, 78, b, 'p'); rect(79, a - (s < 0 ? 1 : 0), 85, b + (s > 0 ? 1 : 0), 'p'); rect(79, a, 79, b, 'J'); rect(50, b - 1, 78, b, 'H');
    }
    const arm = c => { rect(20, c - 1, 27, c + 3, 'p'); rect(28, c, 32, c + 3, 'p'); rect(33, c, 34, c + 3, 'k'); rect(35, c, 45, c + 3, 'p'); rect(46, c, 49, c + 3, 'k'); };
    arm(cx - 13);
    if (pose === 'reveal') { rect(20, cx + 9, 32, cx + 13, 'p'); rect(33, cx + 10, 34, cx + 13, 'k'); for (let r = 33; r <= 56; r++) for (let c = cx + 7; c < 42; c++) if (c > cx + 8) g[r][c] = g[r][c]; helmet(36, cx + 16); rect(35, cx + 9, 38, cx + 17, 'p'); rect(38, cx + 18, 41, cx + 20, 'k'); }
    else if (pose === 'point') { rect(20, cx + 9, 26, cx + 14, 'p'); rect(21, cx + 15, 25, cx + 21, 'p'); rect(21, cx + 14, 25, cx + 14, 'k'); rect(21, cx + 22, 25, cx + 24, 'k'); }
    else arm(cx + 10);
    return outline();
  }

  function xwing() {
    const { put, rect, line, oval, outline } = grid(51, 56), cx = 25;
    for (const s of [-1, 1]) {                                                                                 // wings, swept, with pink stripes; lasers at the tips
      for (let i = 0; i <= 18; i++) { const c = cx + s * (4 + i); rect(33 + i * .25, c, 46 - i * .1, c, i > 12 && i < 16 ? 'n' : i % 6 === 5 ? 'J' : 'w'); }
      rect(18, cx + s * 23 - (s < 0 ? 1 : 0), 47, cx + s * 23 + (s > 0 ? 1 : 0), 'J'); rect(12, cx + s * 23, 18, cx + s * 23, 'w'); rect(11, cx + s * 23, 11, cx + s * 23, 'n');
      const a = s < 0 ? cx - 9 : cx + 5; rect(30, a, 50, a + 4, 'H'); rect(30, a, 33, a + 4, 'J'); rect(51, a + 1, 54, a + 3, 'n');   // engines
      rect(38, a + 1, 46, a + 1, 'J');
    }
    for (let r = 0; r <= 50; r++) { const w = r < 4 ? 1 : r < 30 ? 1.5 + (r - 4) * .1 : 4; rect(r, cx - w, r, cx + w, r % 9 === 8 ? 'J' : 'p'); }
    rect(0, cx - 1, 2, cx + 1, 'n'); rect(8, cx, 18, cx, 'n');
    rect(22, cx - 2, 31, cx + 2, 'k'); rect(23, cx - 1, 25, cx - 1, 'U'); rect(26, cx - 2, 26, cx + 2, 'J');                          // canopy
    oval(36, cx, 2.8, 2.8, 'C'); oval(36, cx, 1.2, 1.2, 'p'); rect(44, cx - 3, 50, cx + 3, 'J');                                    // R2, tail
    return outline('kn');
  }

  function destroyer() {
    const { put, rect, outline } = grid(92, 40);
    for (let c = 0; c <= 86; c++) {                                                                           // the wedge: light top, dark belly
      const k = c / 86, up = k * 9, dn = k * 8;
      for (let r = Math.round(24 - up); r <= 24 + dn; r++) put(r, c, r > 25 ? (c + r) % 7 === 0 ? 'U' : 'J' : (Math.floor(c / 8) + Math.floor(r / 2)) % 3 === 0 ? 'w' : 'H');
      rect(25, c, 25, c, 'k'); if (c % 4 === 2 && c > 10) put(25, c, 'p');
    }
    rect(10, 46, 15, 80, 'H'); rect(13, 38, 16, 46, 'w'); rect(7, 56, 9, 78, 'w'); rect(10, 46, 10, 80, 'p');         // stacked superstructure
    rect(3, 64, 6, 72, 'H'); rect(0, 58, 2, 78, 'w'); rect(1, 60, 1, 76, 'k'); for (let c = 60; c < 77; c += 2) put(1, c, 'p'); // neck + bridge
    for (let c = 48; c < 80; c += 3) { put(12, c, 'J'); put(14, c + 1, 'J'); }
    rect(17, 87, 31, 88, 'Q'); for (const r of [18, 23, 28]) rect(r, 89, r + 2, 91, 'n');
    return outline('kn');
  }

  function person(v = 'J') {
    const { rect, oval, outline, put } = grid(22, 28), cx = 10.5;
    oval(8, cx, 8, 6.4, 'B'); oval(9.5, cx, 6.5, 5, 'S'); rect(8, 8, 9, 8, 'k'); rect(8, 13, 9, 13, 'k'); rect(13, 9, 13, 12, 'T'); rect(15, 9, 18, 12, 'T');
    for (let r = 18; r <= 27; r++) { const w = Math.min(10, 6 + (r - 18) * 1.4); rect(r, Math.ceil(cx - w), r, Math.floor(cx + w), v); }
    rect(18, 9, 19, 12, 'S');
    return outline();
  }
  const sil = (rows, v = 'k') => rows.map(s => s.replace(/[^.]/g, v));
  window.TK = Object.assign(window.TK || {}, { jawa, mando, grogu, pram, yoda, obi, trooper, xwing, destroyer, person, sil });
})();

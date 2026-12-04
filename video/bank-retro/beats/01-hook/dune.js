/* dune.js: this video's cast and its maze, drawn as pixel rows for R.pix. Master copy lives at the
   project root; copy it into every beat folder after changing it (the build copies a beat's own files only).
   The Retro OS palette (k ink, p paper, n pink, w grey) plus a few codes:
     d stillsuit grey   T skin   B Fremen blue (the eyes of Ibad: the one colour that is a character's identity)
   DU.maze() builds a seeded maze out of divs, with its solution and a breadth-first flood order, so every
   beat that shows "the maze" can draw the same one. */
(() => {
  const css = `
    .pix i.d{background:#5A5754}.pix i.T{background:#D9A47A}.pix i.B{background:#3E74E8}
    .mz{position:absolute}
    .mz .mw{position:absolute;background:var(--ink)}
    .mz .mf{position:absolute;background:var(--accent);opacity:0}
    .mz .mt{position:absolute;background:var(--accent)}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

  const check = (name, rows) => { rows.forEach((r, i) => { if (r.length !== rows[0].length) throw new Error(`${name} row ${i} is ${r.length} wide, not ${rows[0].length}`); }); return rows; };
  const flipX = rs => rs.map(r => [...r].reverse().join(''));
  const rep = (row, n) => Array(n).fill(row);

  // ---- people: tall and thin (12 × 37) ----
  // the speaker: slicked hair, heavy black glasses, moustache, cream cable-knit sweater, dark trousers
  const DAVE = check('dave', [
    '...kkkkkk...', '..kkkkkkkkk.', '..kkTTTTTkk.', '..kTTTTTTTk.', '.kkkkkTkkkkk', '.kkpkkTkpkk.', '..kkkkTkkkk.',
    '..TTTTTTTTT.', '..TTkkkkkTT.', '...TTTTTTT..', '....TTTTT...',
    '..kppppppk..', '.kppppppppk.', 'kppppppppppk',
    ...rep('kpkppwwppkpk', 1), ...rep('kpkpwppwpkpk', 1), ...rep('kpkppwwppkpk', 1), ...rep('kpkpwppwpkpk', 1),
    ...rep('kpkppwwppkpk', 1), ...rep('kpkpwppwpkpk', 1), ...rep('kpkppwwppkpk', 1), ...rep('kpkpwppwpkpk', 1),
    'kpkppppppkpk', 'kTkkkkkkkkTk',
    ...rep('..kkk..kkk..', 10), '.kkkk..kkkk.']);

  const SUIT = [   // stillsuit torso, arms down, hands at the bottom
    '..kddddddk..', '.kddddddddk.', 'kddkddddkddk', 'kddkdkkdkddk', 'kdkkddddkkdk', 'kdkkdkkdkkdk', 'kdkkddddkkdk',
    'kdkkdkkdkkdk', 'kdkkddddkkdk', 'kdkkkkkkkkdk', 'kdk.kddk.kdk', 'kTk.kddk.kTk'];
  const LEGS = [...rep('..kdk..kdk..', 9), '..kdk..kdk..', '.kkkk..kkkk.'];
  const STRIDE = [...rep('.kdk....kdk.', 9), '.kdk....kdk.', 'kkkk....kkkk'];
  // Paul: dark hair, blue eyes, no mask
  const PAUL_HEAD = ['...kkkkkk...', '..kkkkkkkkk.', '.kkkkkkkkkk.', '.kkkTTTTTkk.', '..kTTTTTTTk.', '..kTBTTTBTk.',
    '..kTTTTTTTk.', '...TTkkkTT..', '....TTTTT...', '....dTTTd...'];
  // a Fremen: hood, blue eyes, nose tube and mask
  const FREMEN_HEAD = ['...kkkkkk...', '..kddddddk..', '.kddddddddk.', '.kdTTTTTTdk.', '.kdkBTTBkdk.', '.kdkkkkkkdk.',
    '.kdkwwwwkdk.', '..kdkkkkdk..', '...kddddk...', '....kddk....'];
  const PAUL = check('paul', [...PAUL_HEAD, ...SUIT, ...LEGS]);
  const FREMEN = check('fremen', [...FREMEN_HEAD, ...SUIT, ...LEGS]);
  const FREMEN_STEP = check('fremen step', [...FREMEN_HEAD, ...SUIT, ...STRIDE]);

  // ---- the ornithopter, side view facing right (24 × 9): dragonfly wings up / level ----
  const THOP_BODY = ['......kkkkkkkkkkkkkkk...', 'kkkkkkkwwwwwwwwwwwwppk..', '.kkk..kwwwwwwwwwwwwpppk.',
    '......kkkkkkkkkkkkkkkkk.', '.........k.......k......', '........kkk.....kkk.....'];
  const THOP_UP = check('thop up', ['...kkkkkkkk..kkkkkkkk...', '........kkk..kkk........', '..........k..k..........', ...THOP_BODY]);
  const THOP_LEVEL = check('thop level', ['........................', '........................', 'kkkkkkkkkkk..kkkkkkkkkkk', ...THOP_BODY]);

  // ---- Shai-Hulud: the worm's mouth from the front (16 × 10), then its ringed body (12 wide) ----
  const MOUTH = check('mouth', ['....kkkkkkkk....', '..kkwwwwwwwwkk..', '.kwwkkkkkkkkwwk.', '.kwkpnpnpnpnkwk.', 'kwkpnnnnnnnnpkwk',
    'kwknnnkkkknnnkwk', 'kwkpnnkkkknnpkwk', 'kwknnnnnnnnnnkwk', '.kwkpnpnpnpnkwk.', '.kwwkkkkkkkkwwk.']);
  const worm = (segs = 6) => check('worm', [...MOUTH, ...Array.from({ length: segs * 3 }, (_, i) =>
    i % 3 === 0 ? '..kkkkkkkkkkkk..' : '..kwwwwwwwwwwk..')]);

  // ---- props ----
  const LOCK = check('lock', ['........', '..kkkk..', '.kk..kk.', '.k....k.', 'kkkkkkkk', 'knnnnnnk', 'knnkknnk', 'knnkknnk', 'knnnnnnk', 'kkkkkkkk']);
  const UNLOCK = check('unlock', ['..kkkk..', '.kk..kk.', '.k....k.', '.k......', '........', 'kkkkkkkk', 'kppppppk', 'kppkkppk', 'kppppppk', 'kkkkkkkk']);
  // a thinking machine: grey head, pink scanner sweeping its visor (frames for R.flip)
  const machine = () => [0, 1, 2, 1].map(o => check('machine', ['.....kk.....', '.....kk.....', '.kkkkkkkkkk.',
    '.kwwwwwwwwk.', '.kwkkkkkkwk.', '.kwk' + [0, 1, 2, 3].map(i => (i >= o && i < o + 2 ? 'n' : 'k')).join('') + 'kwk.',
    '.kwkkkkkkwk.', '.kwwwwwwwwk.', '.kwkwkwkwwk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '...kkkkkk...']));
  // the vault door: a round steel door, bolts, a spoked handle
  const VAULT = check('vault', [
    '......kkkkkk......', '....kkwwwwwwkk....', '...kwwwwwwwwwwk...', '..kwwkkkkkkkkwwk..', '.kwwkppppppppkwwk.', '.kwkppkppppkppkwk.',
    'kwwkpppkppkpppkwwk', 'kwkppppkkkkppppkwk', 'kwkpkkkknnkkkkpkwk', 'kwkppppkkkkppppkwk', 'kwwkpppkppkpppkwwk', '.kwkppkppppkppkwk.',
    '.kwwkppppppppkwwk.', '..kwwkkkkkkkkwwk..', '...kwwwwwwwwwwk...', '....kkwwwwwwkk....', '......kkkkkk......', '...kkk......kkk...']);

  // ---- the maze ----
  /** A seeded maze of cols × rows cells, cs u each, wall thickness t, in parent at (x, y).
      Entry: the left edge of row `entry`; exit: the right edge of row `exit`.
      Returns { el, fills, vwall(c), hwall(c), path, dist, centre(c), cell(cx, cy) }.
      Every wall and fill starts visible / hidden as asked (walls: hidden = true makes them .h). */
  const maze = (parent, { cols, rows, cs, t = .5, seed = 7, x = 0, y = 0, entry = 0, exit = rows - 1, hidden = false }) => {
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5; i++) rnd();
    const N = cols * rows, seen = new Uint8Array(N), right = new Uint8Array(N).fill(1), down = new Uint8Array(N).fill(1);
    const stack = [0]; seen[0] = 1;
    while (stack.length) {
      const c = stack[stack.length - 1], cx = c % cols, cy = (c / cols) | 0, nb = [];
      if (cx > 0 && !seen[c - 1]) nb.push(c - 1);
      if (cx < cols - 1 && !seen[c + 1]) nb.push(c + 1);
      if (cy > 0 && !seen[c - cols]) nb.push(c - cols);
      if (cy < rows - 1 && !seen[c + cols]) nb.push(c + cols);
      if (!nb.length) { stack.pop(); continue; }
      const n = nb[Math.floor(rnd() * nb.length)];
      if (n === c + 1) right[c] = 0; else if (n === c - 1) right[n] = 0; else if (n === c + cols) down[c] = 0; else down[n] = 0;
      seen[n] = 1; stack.push(n);
    }
    const start = entry * cols, goal = exit * cols + cols - 1;
    // breadth-first from the entry: distance and the way back
    const dist = new Int32Array(N).fill(-1), prev = new Int32Array(N).fill(-1), q = [start]; dist[start] = 0;
    const open = (a, b) => (b === a + 1 ? !right[a] : b === a - 1 ? !right[b] : b === a + cols ? !down[a] : !down[b]);
    while (q.length) {
      const c = q.shift(), cx = c % cols;
      [cx > 0 ? c - 1 : -1, cx < cols - 1 ? c + 1 : -1, c - cols, c + cols].forEach(n => {
        if (n < 0 || n >= N || dist[n] >= 0 || !open(c, n)) return;
        dist[n] = dist[c] + 1; prev[n] = c; q.push(n);
      });
    }
    const path = []; for (let c = goal; c >= 0; c = prev[c]) path.unshift(c);

    const el = R.box('mz', { parent, x, y, w: cols * cs, h: rows * cs });
    const fills = [];
    for (let c = 0; c < N; c++) fills.push(R.box('mf', { parent: el, x: (c % cols) * cs, y: ((c / cols) | 0) * cs, w: cs, h: cs }));
    const cls = 'mw' + (hidden ? ' h' : ''), vw = {}, hw = {}, all = [];
    const wall = (gx, gy, gw, gh) => { const d = R.box(cls, { parent: el, x: gx, y: gy, w: gw, h: gh }); all.push(d); return d; };
    all.push(wall(-t / 2, -t / 2, cols * cs + t, t));                                            // top
    for (let r = 0; r < rows; r++) if (r !== entry) vw['L' + r] = wall(-t / 2, r * cs - t / 2, t, cs + t);   // left edge
    for (let c = 0; c < N; c++) {
      const cx = c % cols, cy = (c / cols) | 0;
      if (right[c] && c !== goal) vw[c] = wall((cx + 1) * cs - t / 2, cy * cs - t / 2, t, cs + t);
      if (down[c]) hw[c] = wall(cx * cs - t / 2, (cy + 1) * cs - t / 2, cs + t, t);
    }
    const centre = c => [((c % cols) + .5) * cs, (((c / cols) | 0) + .5) * cs];
    return { el, fills, vw, hw, walls: all, path, dist, centre, cols, rows, cs, start, goal, max: Math.max(...dist) };
  };

  /** Fly sprite `el` (a box of w × h u, facing right) through points [[x, y], ...] from a to b, flipping to face
      the way it goes. Points are centres. */
  const fly = (el, pts, a, b, { w, h }) => {
    const n = pts.length - 1, keys = pts.map(([x, y], i) => [a + (b - a) * i / n, x - w / 2, y - h / 2]);
    R.path(el, keys);
    let face = 1;
    pts.forEach((p, i) => {
      if (!i) return;
      const dx = p[0] - pts[i - 1][0];
      if (dx && Math.sign(dx) !== face) { face = Math.sign(dx); R.tl.set(el, { scaleX: face }, R.T(keys[i - 1][0])); }
    });
  };

  window.DU = { DAVE, PAUL, FREMEN, FREMEN_STEP, THOP_UP, THOP_LEVEL, MOUTH, worm, LOCK, UNLOCK, VAULT, machine, maze, fly, flipX, check };
})();

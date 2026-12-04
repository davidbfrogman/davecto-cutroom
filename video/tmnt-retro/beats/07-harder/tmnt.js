/* tmnt.js: this video's cast, drawn as pixel rows for R.pix. Master copy lives at the project root;
   copy it into every beat folder after changing it (the build copies a beat's own files only).
   The four turtles wear their own bandana colours (so you can tell who's who); everything else stays
   the Retro OS palette. Codes beyond the kit's k p n g w:
     G turtle green  H green shade  Y plastron  y plastron line  b brown
     B Leo blue  O Mikey orange  R Raph red  P Don purple
     F fur  f fur shade  V robe  v robe shade
     C cheese  L hot cheese  c crust  Z pepperoni  z pepperoni shade
     U Foot purple  u Foot purple shade  K Foot tunic  T skin */
(() => {
  const css = `
    .pix i.G{background:#58A83A}.pix i.H{background:#3A7A27}.pix i.Y{background:#E8C15A}.pix i.y{background:#B88E36}
    .pix i.b{background:#86552A}.pix i.B{background:#2F6FE4}.pix i.O{background:#F5861F}.pix i.R{background:#E0352B}
    .pix i.P{background:#8A4FD8}.pix i.F{background:#A38B76}.pix i.f{background:#6F5D4F}.pix i.V{background:#7E3527}
    .pix i.v{background:#58231A}.pix i.C{background:#F8C93E}.pix i.L{background:#FFE88A}.pix i.c{background:#D7863A}
    .pix i.Z{background:#D2342C}.pix i.z{background:#9B2019}
    .pix i.U{background:#7A3FA6}.pix i.u{background:#4E2768}.pix i.K{background:#3A3540}.pix i.T{background:#D9A06B}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

  const check = (name, rows) => { rows.forEach((r, i) => { if (r.length !== rows[0].length) throw new Error(`${name} row ${i} is ${r.length} wide, not ${rows[0].length}`); }); return rows; };
  const grid = (w, h) => Array.from({ length: h }, () => Array(w).fill('.'));
  const stamp = (g, rows, x, y, map = {}) => rows.forEach((r, j) => [...r].forEach((c, i) => {
    if (c !== '.' && g[y + j] && x + i >= 0 && x + i < g[0].length) g[y + j][x + i] = map[c] || c;
  }));
  const rows = g => g.map(r => r.join(''));
  const flipX = rs => rs.map(r => [...r].reverse().join(''));

  const HEAD = check('head', [
    '.....kkkkkk.....',
    '....kGGGGGGk....',
    '...kGGGGGGGGk...',
    '...kMMMMMMMMkMM.',
    '...kMppMMppMk.MM',
    '...kMpkMMkpMk..M',
    '...kGGGGGGGGk...',
    '...kGGkkkkGGk...',
    '....kGGGGGGk....',
    '.....kGGGGk.....',
  ]);
  const GRIN = ['...kGkppppkGk...'];                    // row 7 swapped in for a grin
  const TORSO = check('torso', [
    '..kkkGGGGGGkkk..',
    '.kGGkbYYYYbkGGk.',
    'kGGGkbYYYYbkGGGk',
    'kMMkbYyyyyYbkMMk',
    'kGGkbYYYYYYbkGGk',
    'kGGkbYyyyyYbkGGk',
    'kGGkbYYYYYYbkGGk',
    'kGGkbbbbbbbbkGGk',
    'kGGkkbbwwbbkkGGk',
    '.kk.kYYYYYYk.kk.',
  ]);
  // arms up: the torso without its arms, plus two arms reaching past the head
  const TORSO_UP = check('torso up', [
    '.kGkkGGGGGGkkGk.',
    '.kGkbYYYYYYbkGk.',
    '..kkbYYYYYYbkk..',
    '...kbYyyyyYbk...',
    '...kbYYYYYYbk...',
    '...kbYyyyyYbk...',
    '...kbYYYYYYbk...',
    '...kbbbbbbbbk...',
    '...kkbbwwbbkk...',
    '....kYYYYYYk....',
  ]);
  const ARM_UP = check('arm up', ['kk.', 'GGk', 'GGk', 'kGk', 'kMk', 'kMk', 'kGk', 'kGk', 'kGk', 'kGk']);
  const LEGS = check('legs', [
    '....kGGGGGGk....',
    '...kGGGkkGGGk...',
    '...kMMMkkMMMk...',
    '...kMMMkkMMMk...',
    '...kGGGkkGGGk...',
    '...kGGGkkGGGk...',
    '...kGGGkkGGGk...',
    '...kGGGkkGGGk...',
    '...kHGGkkGGHk...',
    '..kGGGGkkGGGGk..',
    '..kkkkkkkkkkkk..',
  ]);
  const LEGS_STRIDE = check('stride', [
    '....kGGGGGGk....',
    '..kGGGk..kGGGk..',
    '..kMMMk..kMMMk..',
    '..kMMMk..kMMMk..',
    '..kGGGk..kGGGk..',
    '.kGGGk....kGGGk.',
    '.kGGGk....kGGGk.',
    '.kGGGk....kGGGk.',
    'kHGGk......kGGHk',
    'kGGGGk....kGGGGk',
    'kkkkkk....kkkkkk',
  ]);

  // weapons, drawn on a canvas 22 wide with the turtle at x 3
  const KATANA = check('katana', ['.k.', 'kwk', 'kpk', 'kwk', 'kpk', 'kwk', 'kpk', 'kwk', 'kpk', 'kwk', 'kpk', 'kwk', 'kkk', 'kbk', 'kbk', 'kbk', 'kkk']);
  const SAI = check('sai', ['..k..', '.kwk.', '.kpk.', '.kwk.', 'kkpkk', 'wkwkw', 'kkwkk', '.kbk.', '.kbk.', '.kkk.']);
  const BO = check('bo', ['kkk', ...Array(30).fill('kbk'), 'kkk']);
  const CHUCKS = check('chucks', ['kkk..', 'kbk..', 'kbk..', 'kbk..', 'kkk..', '.k...', '..k..', '..k..', '...k.', '..kkk', '..kbk', '..kbk', '..kbk', '..kkk']);

  const WHO = {
    leo: { m: 'B', name: 'Leonardo', short: 'Leo', role: 'Strategist' },
    don: { m: 'P', name: 'Donatello', short: 'Donnie', role: 'Engineer' },
    raph: { m: 'R', name: 'Raphael', short: 'Raph', role: 'Muscle' },
    mikey: { m: 'O', name: 'Michelangelo', short: 'Mikey', role: 'Wild card' },
  };

  /** A turtle: who = leo | don | raph | mikey. pose: stand | cheer | stride. weapon: false to leave it out.
      grin: true for the big grin. mask: another colour code for the bandana (w = no colour yet). Returns rows 22 wide (32 tall; 36 with a bo or a raised katana). */
  const turtle = (who, { pose = 'stand', weapon = true, grin = false, mask } = {}) => {
    const m = { M: mask || WHO[who].m }, g = grid(22, 50), X = 3, Y = 14;
    const head = grin ? [...HEAD.slice(0, 7), ...GRIN, ...HEAD.slice(8)] : HEAD;
    stamp(g, head, X, Y, m);
    stamp(g, pose === 'cheer' ? TORSO_UP : TORSO, X, Y + 10, m);
    stamp(g, pose === 'stride' ? LEGS_STRIDE : LEGS, X, Y + 20, m);
    if (pose === 'cheer') { stamp(g, ARM_UP, X - 1, Y + 1, m); stamp(g, flipX(ARM_UP), X + 14, Y + 1, m); }
    if (weapon) {
      const up = pose === 'cheer';
      if (who === 'leo') stamp(g, KATANA, up ? X - 2 : X - 3, up ? Y - 13 : Y + 2);
      if (who === 'raph') { stamp(g, SAI, up ? X - 2 : X - 4, up ? Y - 8 : Y + 10); stamp(g, SAI, up ? X + 13 : X + 15, up ? Y - 8 : Y + 10); }
      if (who === 'don') stamp(g, BO, X + 15, Y - 1);
      if (who === 'mikey') stamp(g, CHUCKS, up ? X - 2 : X - 3, up ? Y - 11 : Y + 15);
    }
    // trim empty rows top and bottom
    let out = rows(g);
    while (out.length && /^\.+$/.test(out[0])) out.shift();
    while (out.length && /^\.+$/.test(out.at(-1))) out.pop();
    return out;
  };
  /** Just the head (16 x 10), for icons and peeking. */
  const head = (who, { grin = false, mask } = {}) => (grin ? [...HEAD.slice(0, 7), ...GRIN, ...HEAD.slice(8)] : HEAD).map(r => r.replace(/M/g, mask || WHO[who].m));

  /** Splinter: a tall, thin old rat in a robe, with his walking staff and a long tail. 20 x 46. */
  const SPLINTER = check('splinter', [
    '...kk........kk.....',
    '..kFnk......kFnk....',
    '..kFnFk....kFnFk....',
    '...kFFFkkkkFFFk.....',
    '...kFFFFFFFFFFk.....',
    '...kFkpFFFFkpFk.....',
    '...kFkkFFFFkkFk.....',
    '....kFFFffFFFk......',
    '.....kFfffffk.......',
    '.....kffnnffk.......',
    '....wkfpppffkw......',
    '...w.kwwwwwwk.w.....',
    '.....kwwwwwwk.......',
    '....kVkwwwwkVk......',
    '...kVVVkwwkVVVk.....',
    '..kVVVVVkkVVVVVk....',
    '..kVVVVvVVvVVVVk....',
    '.kVVkVVvVVvVVkVVk...',
    '.kVkkVVvVVvVVkkVk...',
    '.kVk.kVvVVvVk.kVk...',
    '.kVk.kVvvvvVk.kVk...',
    '.kVk.kvvvvvvk.kVk...',
    '.kVk.kVVVVVVk.kVk...',
    '.kFk.kVVVVVVk.kFk...',
    '.kFk.kVVVvVVk.kFk...',
    '..k..kVVVvVVk..k....',
    '.....kVVVvVVk.......',
    '....kVVVVvVVVk......',
    '....kVVVVvVVVk......',
    '....kVVVVvVVVk......',
    '...kVVVVVvVVVVk.....',
    '...kVVVVVvVVVVk.....',
    '...kVVVVVvVVVVk.....',
    '...kVVVVkkVVVVk.....',
    '...kkkkk..kkkkk.....',
    '.....kFk..kFk.......',
    '.....kFk..kFk.......',
    '.....kFk..kFk.......',
    '.....kFk..kFk...kk..',
    '.....kFk..kFk..kFk..',
    '.....kFk..kFk.kFk...',
    '.....kFk..kFkkFk....',
    '....kFFk..kFFFk.....',
    '...kFFFk.kFFFFk.....',
    '...kkkkk.kkkkkk.....',
  ]);
  const STAFF = check('staff', ['.kk.', 'kbbk', 'kbbk', '.kbk', ...Array(39).fill('.kbk'), '.kkk']);
  /** Splinter with his staff in his right hand (image left). Returns rows 24 wide. */
  const splinter = ({ staff = true } = {}) => {
    const g = grid(24, 46);
    stamp(g, SPLINTER, 4, 1);
    if (staff) stamp(g, STAFF, 1, 2);
    return rows(g);
  };

  // ---- pizza: drawn procedurally, then outlined, so it stays crisp at any size ----
  const ring = g => {                                    // ink outline around everything drawn
    const h = g.length, w = g[0].length, o = g.map(r => [...r]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (g[y][x] !== '.') continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== '.' && g[y + dy][x + dx] !== 'k')) o[y][x] = 'k';
    }
    return o;
  };
  const PEPS = [[0.55, 0.32], [0.38, 0.55], [0.7, 0.6], [0.5, 0.78], [0.25, 0.8]];
  const topping = (g, x, y, cx, cy, r) => {
    const d = Math.hypot(x + .5 - cx, y + .5 - cy);
    if (d <= r) g[y][x] = (x + .5 - cx) + (y + .5 - cy) > r * 0.7 ? 'z' : 'Z';
  };
  const pep = (g, cx, cy, r) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (g[y]?.[x] === 'C' || g[y]?.[x] === 'L') topping(g, x, y, cx, cy, r);
  };
  /** The NES slice: tip bottom-left, crust along the top-right, cheese dripping. w x h in pixels (default 26 x 20). */
  const slice = ({ w = 26, h = 20 } = {}) => {
    const g = grid(w, h);
    const A = [1, h - 2], B = [w * 0.42, 1], C = [w - 2, h * 0.5];             // tip, crust ends
    const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const P = [x + .5, y + .5];
      const s1 = side(A, B, P), s2 = side(B, C, P), s3 = side(C, A, P);
      if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) {
        // distance to the crust edge B→C
        const L = Math.hypot(C[0] - B[0], C[1] - B[1]), d = Math.abs(side(B, C, P)) / L;
        g[y][x] = d < 2.4 ? 'c' : ((x * 7 + y * 3) % 11 === 0 ? 'L' : 'C');
      }
    }
    // pepperoni, placed along the slice
    [[0.6, 0.34, 2.6], [0.4, 0.55, 2.5], [0.72, 0.6, 2.1], [0.22, 0.8, 1.8]].forEach(([u, v, r]) => pep(g, u * w, v * h, r));
    // cheese drips off the bottom edge
    [[0.3, 3], [0.55, 2], [0.72, 2]].forEach(([u, n]) => {
      const x = Math.round(u * w); let y = h - 1; while (y > 0 && g[y][x] === '.') y--;
      for (let k = 1; k <= n && y + k < h - 1; k++) g[y + k][x] = 'C';
    });
    return rows(ring(g));
  };
  /** A whole pie, n slices (cuts in ink). gone: indexes of slices taken out. d = diameter in pixels. */
  const pie = ({ d = 30, n = 4, gone = [] } = {}) => {
    const g = grid(d + 2, d + 2), c = (d + 2) / 2, r = d / 2, step = Math.PI * 2 / n;
    for (let y = 0; y < d + 2; y++) for (let x = 0; x < d + 2; x++) {
      const dx = x + .5 - c, dy = y + .5 - c, dist = Math.hypot(dx, dy);
      if (dist > r) continue;
      const a = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 4) % (Math.PI * 2), k = Math.floor(a / step);
      if (gone.includes(k)) continue;
      // on a cut: close to one of the rays from the centre (starting straight up)
      const cut = [...Array(n)].some((_, j) => { const t = j * step - Math.PI / 2, ux = Math.cos(t), uy = Math.sin(t); return dx * ux + dy * uy > 0 && Math.abs(dx * uy - dy * ux) < .55; });
      g[y][x] = dist > r - 2.4 ? 'c' : cut ? 'k' : ((x * 7 + y * 3) % 13 === 0 ? 'L' : 'C');
    }
    for (let k = 0; k < n; k++) if (!gone.includes(k)) {
      const a = (k + .5) * step - Math.PI / 2;
      [[0.36, -.3, 2.4], [0.66, .22, 2.3], [0.7, -.42, 1.8]].forEach(([f, da, rr]) => pep(g, c + Math.cos(a + da) * r * f, c + Math.sin(a + da) * r * f, rr));
    }
    return rows(ring(g));
  };
  /** A Foot Soldier: purple hood with the red foot mark and yellow eyes, purple cowl, black tunic, grey armoured
      forearms, purple sash and trousers, wrapped boots. ko: eyes out (for when he's beaten). 18 x 43. */
  const FOOT = check('foot', [
    '.......kkkk.......',
    '......kUUUUk......',
    '.....kUUZZUUk.....',
    '.....kUUZZUUk.....',
    '.....kUUUUUUk.....',
    '.....kYYkkYYk.....',
    '.....kuUUUUuk.....',
    '.....kUUUUUUk.....',
    '......kuUUuk......',
    '....kkUUUUUUkk....',
    '...kUUUUUUUUUUk...',
    '..kUUUUUUUUUUUUk..',
    '..kuUUUUUUUUUUuk..',
    '..kKkuuUUUUuukKk..',
    '..kKkKKKKKKKKkKk..',
    '..kwkKKKKKKKKkwk..',
    '..kpkKKKKKKKKkpk..',
    '..kwkKKKKKKKKkwk..',
    '..kpkUUUUUUUUkpk..',
    '..kwkUUUuuUUUkwk..',
    '..kKkKKKKKKKKkKk..',
    '..kTkKKKKKKKKkTk..',
    '..kTkKKKkkKKKkTk..',
    '...k.kUUUkUUUk.k..',
    '.....kUuUkUuUk....',
    '.....kUuUkUuUk....',
    '.....kUuUkUuUk....',
    '.....kUuUkUuUk....',
    '.....kUuUkUuUk....',
    '.....kUUUkUUUk....',
    '.....kUuUkUuUk....',
    '.....kUuUkUuUk....',
    '.....kUuUkUuUk....',
    '.....kkkkkkkkk....',
    '.....kKKKkKKKk....',
    '.....kKwKkKwKk....',
    '.....kKKKkKKKk....',
    '.....kKwKkKwKk....',
    '.....kKKKkKKKk....',
    '.....kKwKkKwKk....',
    '....kKKKKkKKKKk...',
    '....kkkkkkkkkkk...',
  ]);
  const foot = ({ ko = false } = {}) => ko ? FOOT.map((r, i) => i === 5 ? '.....kkpkkpkk.....' : r) : FOOT;

  window.TM = { WHO, turtle, head, splinter, slice, pie, foot, flipX, check };
})();

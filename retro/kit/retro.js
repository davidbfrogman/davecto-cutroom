/* Retro OS motion kit for HyperFrames compositions (one beat = one composition).
   Motion rules (../brand/DESIGN.md §7): linear or steps() only, windows appear in 0ms, animate on twos.

   Times: every helper takes absolute times (seconds in the source video). R.T() maps them onto the
   composition's own clock. R.w('phrase') looks a time up in the transcript, so a beat can say
   R.open(win, R.w('recommends')) instead of a number.

   Sound: sound effects live with the animation that makes them. R.open/R.close/R.type cue their
   own sounds (pass { sfx: false } or another sound name to change that); anything else calls
   R.sfx(name, t). The renderer reads R.cues, so turning a beat off in retro.json silences it too.
   Sound names and what each is for: `retro sounds` (the catalogue, searchable; INFO in lib/synth.mjs).

   Layers: R.win/R.box take { layer: 'name' } (default 'main'). retro.json can move a layer
   ("move": { "save": [0, -4] }, in u) or size it ("scale": { "save": 0.9 }) and the lint reports per layer.

   window.RETRO is injected by the build: { words: [{t,e,w}], move: {layer: [dx,dy]}, scale: {layer: k}, time: {retime, crop}, hide: [layer], sounds: {edit, add}, beat,
  pass: 'front'|'back' (render only), behind: [layer] }.
   Timing tweaks (retro.json "time", set in the preview or with `retro time`) are applied in R.done:
   write beats in their natural times; R.OUT says where the beat ends up. */
(function () {
  const CFG = window.RETRO || {};
  const R = (window.R = {});
  R.FPS2 = 15;                      // "on twos" at 30fps
  R.F = 1 / R.FPS2;
  R.START = 0;
  R.END = null;
  R.T = t => Math.max(0, Math.round((t - R.START) * 30) / 30);
  R.$ = s => document.querySelector(s);
  R.$$ = s => [...document.querySelectorAll(s)];
  R.u = n => `calc(var(--u) * ${n})`;

  R.tl = gsap.timeline({ paused: true });

  /* ---------- transcript ---------- */
  const norm = s => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9'%$.]+/g, ' ').replace(/(^|\s)\.+|\.+(\s|$)/g, ' ').trim();
  // Hyphenated words come back split ("four" "-part"), so phrases are matched word by word on both sides.
  const WORDS = (CFG.words || []).flatMap(x => norm(x.w).split(' ').filter(Boolean).map(n => ({ ...x, n })));
  /** Find a phrase in the transcript at or after `after` (default: this beat's start - 1s).
      Returns the matched words; throws if it isn't there, so typos fail the build loudly. */
  R.find = (phrase, after) => {
    const q = norm(phrase).split(' ');
    if (!q[0]) throw new Error(`R.w: "${phrase}" has no words in it`);
    const from = after ?? (R.START - 1);
    for (let i = 0; i < WORDS.length; i++) {
      if (WORDS[i].t < from - 1e-6) continue;
      let ok = true;
      for (let j = 0; j < q.length && ok; j++) {
        const w = WORDS[i + j]?.n ?? '';
        const a = w.replace(/[^a-z0-9]/g, ''), b = q[j].replace(/[^a-z0-9]/g, '');
        // a punctuation-only query ("%", "$") compares raw text: stripped, it would match every word
        ok = !b ? w.includes(q[j]) : j === q.length - 1 ? w.startsWith(q[j]) || a.startsWith(b) : w === q[j] || a === b;
      }
      if (ok) return WORDS.slice(i, i + q.length);
    }
    throw new Error(`R.w: "${phrase}" not in the transcript after ${from.toFixed(2)}s`);
  };
  /** Start time of a phrase (first word). R.w('recommends'), R.w('a test', 36). */
  R.w = (phrase, after) => R.find(phrase, after)[0].t;
  /** End time of a phrase (last word). */
  R.we = (phrase, after) => { const m = R.find(phrase, after); return m[m.length - 1].e; };

  /* ---------- sound ---------- */
  R.cues = [];
  R.sfxAuto = true;                 // R.open/R.close/R.type cue sounds unless told not to
  let curLayer = 'main';
  /** Cue a sound at absolute time t. opts: { vol (dB, default 0), freq (blip), layer }. */
  R.sfx = (name, t, opts = {}) => {
    if (!name) return;
    R.cues.push({ t, s: name, ...opts, layer: opts.layer || curLayer });
  };
  const auto = (v, dflt) => (v === false ? null : typeof v === 'string' ? v : R.sfxAuto ? dflt : null);

  /* ---------- layers ---------- */
  const layers = {};
  const layerOfEl = el => (el && el.nodeType !== 1 ? el.parentElement : el)?.closest?.('.layer')?.dataset.layer || el?._layer || null;
  /** Which layer does fn() draw into? (Runs it once and sees what it changed.) So per-frame code knows
      whose clock it runs on when the user moves one animation in time. */
  const touched = fn => {
    const st = document.getElementById('stage'), mo = st && new MutationObserver(() => {});
    if (mo) mo.observe(st, { attributes: true, childList: true, characterData: true, subtree: true });
    fn();
    const recs = mo ? mo.takeRecords() : [];
    mo?.disconnect();
    for (const r of recs) { const L = layerOfEl(r.target); if (L) return L; }
    return null;
  };
  /** The layer element for `name` (created on first use, moved and sized by retro.json once R.done runs). */
  R.layer = (name = 'main') => {
    if (layers[name]) return layers[name];
    const el = document.createElement('div');
    el.className = 'layer';
    el.dataset.layer = name;
    R.$('#stage').append(el);
    layers[name] = el;
    if (placed) placeLayer(name, el);
    return el;
  };
  R.layers = () => Object.keys(layers);

  /* ---------- placement: the user's moves and sizes ----------
     retro.json "move": { layer: [dx, dy] } (u) and "scale": { layer: k } (1 = as written); '*' = the whole beat.
     A size is a zoom after the fact: the beat is written at its own size and only drawn bigger or smaller.
     A layer scales about the centre of what it draws (its boxes as written, so animation doesn't shift it),
     the whole beat about the centre of every layer; then the moves. Applied in R.done, again once fonts are
     in (auto-height windows grow), and by the preview (R.place(move, scale)) as you drag. */
  let placed = false, centres = {};
  const want = { move: CFG.move || {}, scale: CFG.scale || {} };
  const unit = () => (R.$('#stage')?.offsetWidth || innerWidth) / 100;
  R.centre = name => centres[name] ||= (() => {
    const U = unit(), box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const L of name === '*' ? Object.values(layers) : [layers[name]].filter(Boolean)) {
      const d = L.style.display; if (d === 'none') L.style.display = '';   // hidden in this pass: still measured, so every pass agrees
      for (const c of L.children) {
        if (c.classList.contains('zoom')) continue;
        const g = c._g, r = g && g.x != null && g.y != null && g.w != null && g.h != null ? [g.x, g.y, g.x + g.w, g.y + g.h]
          : c.offsetWidth && c.offsetHeight ? [c.offsetLeft / U, c.offsetTop / U, (c.offsetLeft + c.offsetWidth) / U, (c.offsetTop + c.offsetHeight) / U] : null;
        if (r) { box[0] = Math.min(box[0], r[0]); box[1] = Math.min(box[1], r[1]); box[2] = Math.max(box[2], r[2]); box[3] = Math.max(box[3], r[3]); }
      }
      if (d === 'none') L.style.display = d;
    }
    return box[0] < Infinity ? [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2] : [50, (R.$('#stage')?.offsetHeight || innerHeight) / U / 2];
  })();
  const n3 = n => +(+n).toFixed(3), tu = (x, y) => `translate(calc(var(--u) * ${n3(x)}), calc(var(--u) * ${n3(y)}))`;
  function placeLayer(name, el) {
    const [mx, my] = want.move[name] || [0, 0], [ax, ay] = want.move['*'] || [0, 0];
    const s = +want.scale[name] || 1, sa = +want.scale['*'] || 1;
    let t = '';
    if (s !== 1 || sa !== 1) {
      const c = R.centre(name), ca = sa !== 1 ? R.centre('*') : [0, 0];
      t = `${tu(ax + ca[0], ay + ca[1])} scale(${n3(sa)}) ${tu(mx - ca[0] + c[0], my - ca[1] + c[1])} scale(${n3(s)}) ${tu(-c[0], -c[1])}`;
    } else if (mx || my || ax || ay) t = tu(mx + ax, my + ay);
    el.style.transformOrigin = t ? '0 0' : '';
    el.style.transform = t;
  }
  /** Draw every layer where and how big retro.json (or the preview, live) says. */
  R.place = (move, scale) => {
    if (move) want.move = move;
    if (scale) want.scale = scale;
    placed = true;
    for (const [name, el] of Object.entries(layers)) placeLayer(name, el);
  };

  /** Absolutely positioned element, geometry in u. */
  R.box = (cls, { x, y, w, h, html = '', parent, id, layer, style = {} } = {}) => {
    const el = document.createElement('div');
    el.className = cls;
    if (id) el.id = id;
    if (x != null) el.style.left = R.u(x);
    if (y != null) el.style.top = R.u(y);
    if (w != null) el.style.width = R.u(w);
    if (h != null) el.style.height = R.u(h);
    Object.assign(el.style, style);
    el.style.position = el.style.position || 'absolute';
    el.innerHTML = html;
    const L = parent ? null : layer || 'main';
    (parent || R.layer(L)).append(el);
    el._g = { x, y, w, h };
    el._layer = L || parent.closest('.layer')?.dataset.layer || 'main';
    return el;
  };

  /** A window. variant: paper | grey | pink | world | clear.
      h: 'auto' sizes the window to its content (measured once fonts load; the lint reports the real box). */
  R.win = ({ title, right = '', variant = '', body = '', ...g }) => {
    const auto = g.h === 'auto';
    const el = R.box(`win ${variant ? 'win--' + variant : ''}${auto ? ' win--auto' : ''}`, {
      ...g, h: auto ? null : g.h,
      html: `<div class="win__bar"><span class="t">${title}</span><span class="r">${right}</span></div><div class="win__body">${body}</div>`,
    });
    if (auto) { el._g.auto = true; el._g.h = R.measure(el).h; }
    return el;
  };

  /** An element's box in u, measured now (works while it's hidden). */
  R.measure = el => {
    const layer = el.closest('.layer'), tf = layer?.style.transform;
    if (tf) layer.style.transform = '';                    // as written: not moved or sized
    const U = R.$('#root').getBoundingClientRect().width / 100 || 1, r = el.getBoundingClientRect(), L = layer?.getBoundingClientRect() || { left: 0, top: 0 };
    if (tf) layer.style.transform = tf;
    return { x: (r.left - L.left) / U, y: (r.top - L.top) / U, w: r.width / U, h: r.height / U };
  };
  // auto-height windows are re-measured once fonts are in, and their zoom trails follow (then the sizes' centres)
  const remeasure = [];
  if (document.fonts) document.fonts.ready.then(() => { remeasure.forEach(f => f()); centres = {}; if (placed) R.place(); });

  /** Open a window with the System-1 zoom-rect trail so it lands exactly at `at`. Sound: 'open'. */
  /** Open a window with the System-1 zoom-rect trail so it lands exactly at `at`. Sound: 'open'.
      If `at` is too close to R.START for the trail to play inside the beat, it lands a little later
      (the trail needs `steps` frames on twos). Returns the landing time. */
  R.open = (el, at, { from, steps = 3, sfx } = {}) => {
    const tl = R.tl, g = el._g;
    at = Math.max(at, R.START + (steps + 1) * R.F);
    const t0 = R.T(at) - steps * R.F, zs = [];
    const place = () => {
      const o = from || { x: g.x + g.w / 2, y: g.y + g.h / 2 };
      zs.forEach((z, k) => { const s = (k + 1) / (steps + 1); Object.assign(z.style, { left: R.u(o.x + (g.x - o.x) * s), top: R.u(o.y + (g.y - o.y) * s), width: R.u(g.w * s), height: R.u(g.h * s) }); });
    };
    for (let i = 1; i <= steps; i++) {
      const z = R.box('zoom', { parent: el.parentNode });
      zs.push(z);
      tl.set(z, { autoAlpha: 1 }, t0 + (i - 1) * R.F);
      tl.set(z, { autoAlpha: 0 }, t0 + (i + 1) * R.F);
    }
    place();
    if (g.auto) remeasure.push(() => { g.h = R.measure(el).h; place(); });
    tl.set(el, { autoAlpha: 1 }, R.T(at));
    R.sfx(auto(sfx, 'open'), at - 0.1, { layer: el._layer });
    return at;
  };

  /** Close: window vanishes, zoom rects collapse toward a point. Sound: 'close'. */
  R.close = (el, at, { to, steps = 3, sfx } = {}) => {
    const tl = R.tl, g = el._g, zs = [];
    const place = () => {
      const o = to || { x: g.x + g.w / 2, y: g.y + g.h / 2 };
      zs.forEach((z, k) => { const s = 1 - (k + 1) / (steps + 1); Object.assign(z.style, { left: R.u(o.x + (g.x - o.x) * s), top: R.u(o.y + (g.y - o.y) * s), width: R.u(g.w * s), height: R.u(g.h * s) }); });
    };
    tl.set(el, { autoAlpha: 0 }, R.T(at));
    for (let i = 1; i <= steps; i++) {
      const z = R.box('zoom', { parent: el.parentNode });
      zs.push(z);
      tl.set(z, { autoAlpha: 1 }, R.T(at) + (i - 1) * R.F);
      tl.set(z, { autoAlpha: 0 }, R.T(at) + i * R.F);
    }
    place();
    if (g.auto) remeasure.push(place);
    R.sfx(auto(sfx, 'close'), at, { layer: el._layer });
  };

  R.show = (el, at) => R.tl.set(el, { autoAlpha: 1 }, R.T(at));
  R.hide = (el, at) => R.tl.set(el, { autoAlpha: 0 }, R.T(at));

  /** Pixel type-on (monospace): reveals characters in steps. Sound: a 'type' click per character
      (at most 15 a second). */
  R.type = (el, at, cps = 22, { sfx } = {}) => {
    const chars = [...(el._full ??= el.textContent)], n = chars.length, o = { k: 0, _layer: layerOfEl(el) };
    el.style.width = 'auto';
    el.textContent = '';
    R.tl.set(el, { autoAlpha: 1 }, R.T(at));
    R.tl.fromTo(o, { k: 0 }, { k: n, duration: n / cps, ease: `steps(${n})`, onUpdate: () => { el.textContent = chars.slice(0, Math.round(o.k)).join(''); } }, R.T(at));
    const s = auto(sfx, 'type');
    if (s) { const every = Math.max(1, Math.ceil(cps / 15)); for (let i = 0; i < n; i += every) R.sfx(s, at + i / cps, { layer: el.closest?.('.layer')?.dataset.layer }); }
  };

  /** Stepped counter, on twos. */
  R.count = (el, at, dur, from, to, fmt = v => Math.round(v).toLocaleString('en-US')) => {
    const o = { v: from, _layer: layerOfEl(el) };
    el.textContent = fmt(from);
    R.tl.to(o, { v: to, duration: dur, ease: `steps(${Math.max(1, Math.round(dur * R.FPS2))})`, onUpdate: () => { el.textContent = fmt(o.v); } }, R.T(at));
  };

  /** Swap text at a moment (reverts when seeking back). */
  R.text = (el, at, s) => R.tl.set(el, { textContent: s }, R.T(at));

  /** Blink: 50% duty, `period` seconds, between a and b. */
  R.blink = (el, a, b, period = 1) => {
    for (let t = a; t < b; t += period) {
      R.tl.set(el, { autoAlpha: 1 }, R.T(t));
      R.tl.set(el, { autoAlpha: 0 }, R.T(Math.min(b, t + period / 2)));
    }
  };

  /** Flash an element inverted n times (classic alert). */
  R.flash = (el, at, n = 2) => {
    for (let i = 0; i < n; i++) {
      R.tl.set(el, { filter: 'invert(1)' }, R.T(at) + i * 2 * R.F);
      R.tl.set(el, { filter: 'none' }, R.T(at) + (i * 2 + 1) * R.F);
    }
  };

  /** Run fn(t) on every frame between a and b (absolute times, stepped on twos by default).
      For canvases and anything drawn procedurally; fn gets absolute video time. */
  R.every = (a, b, fn, fps = R.FPS2) => {
    const o = { k: 0, _layer: touched(() => { fn(a); fn((a + b) / 2); fn(a); }) }, n = Math.max(1, Math.round((b - a) * fps));
    R.tl.fromTo(o, { k: 0 }, { k: n, duration: R.T(b) - R.T(a), ease: `steps(${n})`, onUpdate: () => fn(a + o.k / fps) }, R.T(a));
  };

  /* ---------- building blocks (the mechanics most beats end up needing) ---------- */
  R.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  R.lerp = (a, b, k) => a + (b - a) * R.clamp(k);
  const arr = els => (typeof els === 'string' ? R.$$(els) : els instanceof Element ? [els] : [...els]);

  /** Reveal elements one by one, evenly from a to b (or every `gap` s from a). Sound per item
      (default tick; every: cue every nth; vol). Returns the times. */
  R.stagger = (els, a, b, { gap, sfx = 'tick', vol = -5, every = 1, layer } = {}) => {
    els = arr(els);
    const n = els.length, ts = els.map((_, i) => gap != null ? a + i * gap : n < 2 ? a : a + (b - a) * i / (n - 1));
    els.forEach((el, i) => {
      R.show(el, ts[i]);
      if (sfx && i % every === 0) R.sfx(sfx, ts[i], { vol, layer: layer || el.closest?.('.layer')?.dataset.layer });
    });
    return ts;
  };

  /** A button pressed in: shifts into its hard shadow for two frames. Sound: thunk. */
  R.press = (el, t, { depth = .5, sfx = 'thunk', vol = 0 } = {}) => {
    const sh = getComputedStyle(el).boxShadow;
    R.tl.set(el, { x: R.u(depth), y: R.u(depth), boxShadow: 'none' }, R.T(t));
    R.tl.set(el, { x: 0, y: 0, boxShadow: sh }, R.T(t) + 2 * R.F);
    if (sfx) R.sfx(sfx, t, { vol, layer: el.closest?.('.layer')?.dataset.layer });
  };

  /** Move an element through keys [[t, x, y], ...] (u, relative to its offset parent), linear,
      stepped on twos. move: seconds each leg takes (default: the whole gap). Holds at the ends. */
  R.path = (el, keys, { move } = {}) => {
    const at = t => {
      let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
      const [a, x0, y0] = keys[i], [b, x1, y1] = keys[Math.min(i + 1, keys.length - 1)];
      const k = b === a ? 1 : R.clamp((t - a) / Math.max(R.F, move ? Math.min(move, b - a) : b - a));
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
    };
    const put = t => { const [x, y] = at(t); el.style.left = R.u(x.toFixed(2)); el.style.top = R.u(y.toFixed(2)); };
    put(keys[0][0]);
    R.every(keys[0][0], keys.at(-1)[0], put);
    return at;
  };

  /** Flip-book: cycle an element's children (one visible at a time) from a to b, `fps` frames a
      second (7.5 = every other twos frame). Pair with R.pixAnim. */
  R.flip = (el, a, b, { fps = 7.5 } = {}) => {
    const kids = [...el.children];
    const put = t => { const k = Math.floor((t - a) * fps + 1e-6) % kids.length; kids.forEach((c, i) => { c.style.display = i === k ? '' : 'none'; }); };
    put(a);
    R.every(a, b, put);
  };
  /** Pixel-art frames for R.flip: R.pixAnim([rowsA, rowsB], cell). */
  R.pixAnim = (frames, cell) => `<span class="flip">${frames.map((f, i) => `<span${i ? ' style="display:none"' : ''}>${R.pix(f, cell)}</span>`).join('')}</span>`;

  /** Scrolling marquee: el shows `chars` characters of text, scrolling `cps` characters a second. */
  R.marquee = (el, a, b, text, { chars = 22, cps = 15 } = {}) => {
    const loop = [...(text + text)], n = [...text].length;
    R.every(a, b, t => { const k = Math.floor((t - a) * cps) % n; el.textContent = loop.slice(k, k + chars).join(''); });
  };

  /** Seeded random, deterministic. */
  let seed = 11;
  R.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  R.seed = s => { seed = s; };

  /** Pixel art from rows of chars: k ink, p paper, n accent, g green, w window grey, . empty. */
  R.pix = (rows, cell) => {
    const w = rows[0].length;
    return `<div class="pix" style="grid-template-columns:repeat(${w}, calc(var(--u) * ${cell}));grid-auto-rows:calc(var(--u) * ${cell})">` +
      rows.join('').split('').map(c => `<i class="${c === '.' ? '' : c}"></i>`).join('') + '</div>';
  };

  R.seg = (n = 4) => `<div class="seg">${'<i></i>'.repeat(n)}</div>`;

  /** Finish: set length and register. `end` is absolute. */
  R.done = end => {
    R.END = end;
    const total = R.T(end);
    // anything timed after the beat ends never shows: usually a word lookup that matched too late
    R.warnings = [];
    const late = R.tl.getChildren(true, true, true).filter(c => c.startTime() > total + 1e-3);
    if (late.length) R.warnings.push(`${late.length} animation(s) start after the beat ends (${end.toFixed(2)}s), first at ${(R.START + Math.min(...late.map(c => c.startTime()))).toFixed(2)}s`);
    const lateSfx = R.cues.filter(c => c.t > end + 0.05 || c.t < R.START - 0.15);
    if (lateSfx.length) R.warnings.push(`${lateSfx.length} sound(s) outside the beat: ${lateSfx.slice(0, 3).map(c => `${c.s}@${c.t.toFixed(2)}`).join(', ')}`);
    R.tl.set({}, {}, total);

    // Timing from retro.json ("time": { retime: [a, b], crop: [c, d] }, absolute seconds):
    //   retime  the whole beat plays between a and b instead (faster or slower), sounds move with it
    //   crop    only c..d shows (no speed change); sounds outside it are dropped
    // Everything downstream (lint, preview, render, the sound mix) reads R.OUT (where the beat shows,
    // in video seconds) and R.cues (rewritten to output times). R.START/R.END stay as written, so
    // per-frame code that reads them keeps working; R.SRC is the same pair.
    // Per-animation timing (retro.json "ltime": { layer: { retime: [a, b], crop: [c, d] } }, beat seconds as
    // written): one layer's tweens are moved/stretched so its natural span lands on a..b, and it only shows
    // inside c..d. Its sounds go with it. A layer moved past the beat's edges makes the beat longer.
    const kids = R.tl.getChildren(false, true, true);
    const layerOfTween = tw => { for (const x of tw.targets()) { const L = x instanceof Node ? layerOfEl(x) : x?._layer; if (L) return L; } return null; };
    const spans = {}, lmap = {};
    for (const tw of kids) { const L = layerOfTween(tw); tw._L = L; if (!L) continue; const sp = (spans[L] ||= [Infinity, -Infinity]); sp[0] = Math.min(sp[0], tw.startTime()); sp[1] = Math.max(sp[1], tw.startTime() + tw.totalDuration()); }
    // still showing when the beat ends (never closes)? then it holds to the end of the beat
    R.tl.seek(total, false);
    const holds = {};
    for (const [L, el] of Object.entries(layers)) holds[L] = [...el.children].some(ch => !ch.classList.contains('zoom') && getComputedStyle(ch).visibility !== 'hidden' && getComputedStyle(ch).display !== 'none');
    R.tl.seek(0, false);
    // A still layer (drawn from the first frame, nothing animated: a held title) spans the whole beat, so it has a
    // block on the timeline too. It has no tweens to shift, so moving it in time gates when it shows (below).
    const still = new Set(Object.keys(layers).filter(L => !spans[L] && holds[L]));
    for (const L of still) spans[L] = [0, total];
    const LT = CFG.ltime || {};
    for (const [L, sp] of Object.entries(spans)) {
      const ls = R.START + sp[0], le = R.START + Math.max(sp[1], sp[0] + R.F), cfg = LT[L] || {};
      const [la, lb] = cfg.retime && cfg.retime[1] - cfg.retime[0] > 0.05 ? cfg.retime : [ls, le];
      lmap[L] = { ls, le, la, lb, k: (lb - la) / (le - ls), crop: cfg.crop || null, hold: holds[L] };
    }
    const moved = m => m && (Math.abs(m.la - m.ls) > 1e-6 || Math.abs(m.lb - m.le) > 1e-6);
    const lm = (L, t) => { const m = lmap[L]; return moved(m) ? m.la + (t - m.ls) * m.k : t; };
    for (const tw of kids) if (tw._L && moved(lmap[tw._L])) {
      const m = lmap[tw._L];
      tw.startTime(lm(tw._L, R.START + tw.startTime()) - R.START);
      if (m.k !== 1) tw.timeScale(tw.timeScale() / m.k);
    }
    let lo = R.START, hi = end;
    for (const m of Object.values(lmap)) { if (moved(m)) lo = Math.min(lo, m.la); if (moved(m) && !m.hold) hi = Math.max(hi, m.lb); }
    lo = Math.max(lo, R.START - 30);
    if (lo < R.START - 1e-6) { const pre = Math.round((R.START - lo) * 30) / 30; for (const tw of R.tl.getChildren(false, true, true)) tw.startTime(tw.startTime() + pre); lo = R.START - pre; }
    else lo = R.START;
    const base = lo;                                          // the timeline's time 0, as a beat time
    const offPass = L => (CFG.hide || []).includes(L) || (CFG.pass && (CFG.pass === 'back') !== (CFG.behind || []).includes(L));
    for (const [L, m] of Object.entries(lmap)) {
      const from = still.has(L) && moved(m) ? m.la : -Infinity;   // a still layer moved later appears then, and holds
      if ((!m.crop && from === -Infinity) || offPass(L)) continue;
      const el = layers[L], c = Math.max(0, Math.max(from, m.crop ? m.crop[0] : -Infinity) - base), d = Math.max(c, (m.crop ? m.crop[1] : hi) - base);
      R.tl.set(el, { display: c > 1e-3 ? 'none' : '' }, 0); if (c > 1e-3) R.tl.set(el, { display: '' }, c); R.tl.set(el, { display: 'none' }, d);
    }
    R.tl.set({}, {}, hi - base);
    const tm = CFG.time || {}, s0 = base, e0 = hi;
    const [a, b] = tm.retime && tm.retime[1] - tm.retime[0] > 0.1 ? tm.retime : [s0, e0];
    const k = (b - a) / (e0 - s0);
    let [c, d] = tm.crop || [a, b];
    c = Math.max(a, Math.min(c, b - R.F)); d = Math.min(b, Math.max(d, c + R.F));
    // Nothing plays after the video ends (retro.json never needs to say so): the beat is cut there.
    const vEnd = CFG.videoEnd || Infinity;
    if (d > vEnd + 1e-3) { R.warnings.push(`runs ${(d - vEnd).toFixed(2)}s past the end of the video: cut at ${vEnd.toFixed(2)}s`); d = Math.max(c + R.F, vEnd); }
    const out = t => a + (t - s0) * k;                        // a beat time → output time
    // Layers the user switched off (retro.json "hide": [layer, ...]): gone, sounds included
    const hide = CFG.hide || [];
    hide.forEach(L => { if (layers[L]) layers[L].style.display = 'none'; });
    // A render pass for a beat with layers behind the speaker (retro.json "behind": [layer]): the back pass
    // draws only those, the front pass the rest. Pictures only: the sounds stay as they are.
    if (CFG.pass) for (const [L, el] of Object.entries(layers)) if ((CFG.pass === 'back') !== (CFG.behind || []).includes(L)) el.style.display = 'none';
    R.map = out;
    // output time → beat time (for added and moved sounds); with a layer, undoes that layer's own timing too
    R.unmap = (t, L) => { const w = s0 + (t - a) / k, m = L && lmap[L]; return moved(m) ? m.ls + (w - m.la) / m.k : w; };

    // Sounds. Each written cue gets a stable key ("pop@12.40", "#2" for repeats) so the user's edits
    // in retro.json "sounds": { edit: { key: { s, gain, off, dur, shift } }, add: [{ t, s, vol, layer, dur }] } find it.
    // Added sounds are in beat time, so like every cue they move with retime and drop with crop/hide.
    // R.sfxApply(cfg) is also what the preview calls to hear an edit without rebuilding the beat.
    const seen = {};
    R.cuesWritten = R.cues.map(q => { const k0 = `${q.s}@${q.t.toFixed(2)}`, n = (seen[k0] = (seen[k0] || 0) + 1); return { ...q, key: n > 1 ? `${k0}#${n}` : k0 }; });
    R.sfxApply = cfg => {
      cfg = cfg || {};
      const ed = cfg.edit || {}, adds = (cfg.add || []).map((q, i) => ({ layer: 'main', ...q, key: `add:${i}`, added: true }));
      return [...R.cuesWritten, ...adds].map(q => {
        const e = ed[q.key] || {};
        const L = q.layer || 'main', lc = lmap[L]?.crop;
        const tb = Math.max(s0, Math.min(e0, lm(L, q.t + (e.shift || 0))));     // shift: the user slid it along the timeline (beat seconds); then its layer's timing
        if (lc && (tb < lc[0] - 0.02 || tb > lc[1])) return null;
        return { ...q, s: e.s || q.s, vol: (q.vol || 0) + (e.gain || 0), off: !!e.off, dur: e.dur || q.dur, shift: e.shift || 0,
          edited: !!(e.s || e.gain || e.off || e.dur || e.shift), t0: tb, t: Math.round(out(tb) * 1000) / 1000 };
      }).filter(q => q && q.t >= c - 0.15 && q.t <= Math.min(d, vEnd - 0.02) && !hide.includes(q.layer || 'main'));
    };
    R.cuesAll = R.sfxApply(CFG.sounds);                       // muted ones included (the preview shows them)
    R.cues = R.cuesAll.filter(q => !q.off);
    R.OUT = { start: c, end: d };
    R.SRC = { start: s0, end: e0 };
    // Where each animation shows (video seconds), for the preview's animation lane
    R.LAYERS = Object.fromEntries(Object.entries(lmap).map(([L, m]) => {
      let x = out(m.la), y = m.hold ? d : out(m.lb);
      if (m.crop) { x = Math.max(x, out(m.crop[0])); y = Math.min(y, out(m.crop[1])); }
      x = Math.max(c, x); y = Math.min(d, y);
      return [L, { start: x, end: Math.max(x, y), nat: [m.ls, m.le], retime: [m.la, m.lb], crop: m.crop, hold: m.hold, title: layers[L]?.querySelector('.win__bar .t')?.textContent || '' }];
    }));
    let root = R.tl;
    if (k !== 1 || c !== a || d !== b) {
      root = gsap.timeline({ paused: true });
      root.add(R.tl.tweenFromTo((c - a) / k, (d - a) / k, { duration: d - c, ease: 'none' }), 0);
      root.set({}, {}, d - c);
    }
    R.$$('.clip').forEach(el => el.setAttribute('data-duration', String(Math.round((d - c) * 30) / 30)));
    R.place();                                                // moves and sizes (retro.json)
    window.__timelines = window.__timelines || {};
    window.__timelines.root = root;
  };
})();

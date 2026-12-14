/* np.js: this video's small props (notepad1). Master copy at the project root; copy into each beat folder that uses it.
   NP.nb(parent, n, { x, y, w, h, label, layer, cls })  a notebook (n 1 planner ink · 2 operations grey · 3 journal pink ·
                                                        4 scratch pad paper + spiral), its label on a paper tab
   NP.holo(parent, { x, y, w, h, a, b, cone })          a hologram stage: pink cone from the bottom centre (cone: false to
                                                        skip), faint pink scanlines rolling down, a soft band sweeping every
                                                        1.6 s, breathing opacity. Never moves. Put the sprite in .stage.
   NP.BULB                                              11 × 14 lightbulb icon (data-lowres: it's an icon)
   NP.card(caption, { bg })                             a full-frame card plate (layer 'card', starts hidden): dot grid,
                                                        crop marks, the mono caption top-left. bg: 'ink' | 'pinkc'
   NP.win(opts)                                         R.win + its body: { A, B, ox, oy } (ox/oy = the body's origin on
                                                        the stage, for characters in their own layers over the window)
   NP.spr(rows, { parent, x, y, cell, layer, lowres })  a pixel sprite box (lowres: an icon, skips the pixel check) */
(() => {
  function nb(parent, n, { x, y, w = 14, h = 19, label = '', layer, cls = '' } = {}) {
    return R.box(`nb n${n} ${cls}`, { parent, x, y, w, h, layer, html: label ? `<span class="lab">${label}</span>` : '' });
  }
  function holo(parent, { x, y, w, h, a, b, cone = true, layer }) {
    const el = R.box('', { parent, x, y, w, h, layer });
    let cn = null;
    if (cone) cn = R.box('cone', { parent: el, x: 0, y: 0, w, h });
    const stage = R.box('', { parent: el, x: 0, y: 0, w, h });
    const sc = R.box('scan', { parent: el, x: 0, y: 0, w, h: h * (cone ? .72 : 1) });
    const sw = R.box('sweep', { parent: sc, x: 0, y: 0 });
    R.every(a, b, t => {
      const k = t - a;
      sc.style.backgroundPositionY = R.u(((k * 2.2) % 1).toFixed(2));
      sw.style.top = ((((k % 1.6) / 1.6) * 118) - 18).toFixed(1) + '%';
      const br = .86 + .14 * Math.sin(k * 5.2);
      stage.style.opacity = br.toFixed(2);
      if (cn) cn.style.opacity = (.16 + .08 * Math.sin(k * 4.1)).toFixed(2);
    });
    el.stage = stage;
    return el;
  }
  const BULB = ['...kkkkk...', '..knnnnnk..', '.knnpppnnk.', 'knnpppppnnk', 'knnppnnpnnk', 'knnnpnnnnnk', 'knnnnnnnnnk', '.knnnnnnnk.', '..knnnnnk..', '...kwwwk...', '...kkkkk...', '...kwwwk...', '...kkkkk...', '....kkk....'];
  function card(cap, { bg = 'ink' } = {}) {
    const P = R.box(`plate ${bg} h`, { x: 0, y: 0, w: 100, h: 177.78, layer: 'card' });
    R.box('dg', { parent: P, x: 0, y: 0, w: 100, h: 177.78 });
    R.box('crop', { parent: P, x: 8, y: 24, w: 84, h: 112, html: '<b></b>'.repeat(4) });
    R.box('mono2', { parent: P, x: 11, y: 27.5, html: cap });
    return P;
  }
  function win(o) {
    const A = R.win(o);
    return { A, B: A.querySelector('.win__body'), R: A.querySelector('.win__bar .r'), ox: o.x + .85, oy: o.y + 6.25 };
  }
  function spr(rows, { parent, x, y, cell = .5, layer, lowres = false, cls = '' } = {}) {
    const el = R.box(cls, { parent, x, y, layer, html: R.pix(rows, cell) });
    if (lowres) el.dataset.lowres = '';
    return el;
  }
  window.NP = { nb, holo, BULB, card, win, spr };
})();

/* wef.js: this video's helpers (WEF Future of Jobs 2027). Loads after np.js. Master copy at the project root; sync.sh
   copies it (and the shared sprites) into every beat folder.
   WF.shot({ src, iw, ih, title, right, x, y, w, layer, variant })
       a window whose body is a report screenshot (shots/<src>), sized to the image: { A, B, S, h }.
       S is the image box: put WF.hl / WF.ring / WF.wash in it, positioned in fractions of the image (0–1).
       h = the window's height in u (title bar + image).
   WF.hl(S, fx, fy, fw, fh, a, b)    highlighter swipe over a line, growing left to right from a to b (steps, on twos)
   WF.ring(S, fx, fy, fw, fh, t)     a pink frame around a chart row, from t
   WF.wash(S, fx, fy, fw, fh, t)     grey out rows that don't count, from t
   WF.headline({ x, y, w, a, b })    the hook title (beats 01–05): "3 Wild Things / from this 2027 Jobs Report" on an ink
                                     plate, visible from the beat's start, pink block cursor blinking a→b. Layer 'headline'. */
(() => {
  const BAR = 6.8;   // title bar + frame, in u
  function shot({ src, iw, ih, title, right = '', x, y, w, layer, variant = 'paper' }) {
    const bw = w - 1.3, bh = bw * ih / iw;
    const A = R.win({ title, right, variant, x, y, w, h: bh + BAR + .2, layer,
      body: `<div class="shot" style="height:${R.u(bh)}"><img src="shots/${src}"></div>` });
    const B = A.querySelector('.win__body'), S = B.querySelector('.shot');
    return { A, B, S, h: bh + BAR + .2, R: A.querySelector('.win__bar .r') };
  }
  const pct = (el, fx, fy, fw, fh) => Object.assign(el.style, { left: `${fx * 100}%`, top: `${fy * 100}%`, width: `${fw * 100}%`, height: `${fh * 100}%` });
  function hl(S, fx, fy, fw, fh, a, b) {
    const el = R.box('hl', { parent: S }); pct(el, fx, fy, fw, fh);
    R.tl.set(el, { scaleX: 0 }, 0);
    const n = Math.max(2, Math.round((b - a) * R.FPS2));
    for (let i = 1; i <= n; i++) R.tl.set(el, { scaleX: i / n }, R.T(a + (b - a) * i / n));
    return el;
  }
  function ring(S, fx, fy, fw, fh, t) { const el = R.box('ring h', { parent: S }); pct(el, fx, fy, fw, fh); R.show(el, t); return el; }
  function wash(S, fx, fy, fw, fh, t) { const el = R.box('wash h', { parent: S }); pct(el, fx, fy, fw, fh); R.show(el, t); return el; }
  function headline({ x = 9, y, w = 82, a, b, layer = 'headline' }) {
    const el = R.box('hdl', { x, y, w, layer,
      html: '<span class="l1"><b>3</b> Wild Things</span><span class="l2">from this 2027 Jobs Report<i class="hcur"></i></span>' });
    R.blink(el.querySelector('.hcur'), a, b, 0.8);
    return el;
  }
  window.WF = { shot, hl, ring, wash, headline };
})();

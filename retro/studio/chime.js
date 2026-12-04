// The "your final render is done" chime, shared by the projects page and the editor (served at /studio/chime.js).
// A final render can take minutes, so the page plays a short 8-bit fanfare when one finishes (and a low buzz if it
// fails); the Studio server shows the file in Finder at the same moment.
// Browsers only let a page play sound after the user has interacted with it, so the audio is unlocked on the first
// click. Several open Studio tabs play it once between them (one the user has clicked in: the others can't play). window.__retroChimes records what played (tests).

let ac = null;
const unlock = () => { try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { /* no audio */ } };
addEventListener('pointerdown', unlock, { capture: true });
addEventListener('keydown', unlock, { capture: true });

const DONE = [[523.25, 0, .09], [659.25, .09, .09], [783.99, .18, .09], [1046.5, .27, .5], [783.99, .27, .5]];
const FAIL = [[196, 0, .16], [146.83, .18, .4]];

function play(notes) {
  unlock(); if (!ac) return;
  const t0 = ac.currentTime + 0.02, out = ac.createGain();
  out.gain.value = 0.12; out.connect(ac.destination);
  for (const [f, at, len] of notes) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = f;
    g.gain.setValueAtTime(1, t0 + at); g.gain.setValueAtTime(1, t0 + at + len * 0.8); g.gain.linearRampToValueAtTime(0, t0 + at + len);
    o.connect(g).connect(out); o.start(t0 + at); o.stop(t0 + at + len + 0.02);
  }
}

/** Call with a job update and the job as it was before it. Chimes once when a final render finishes or fails. */
export function chimeFor(j, was) {
  if (j.kind !== 'render' || j.draft || !was || !(was.state === 'running' || was.state === 'queued')) return;
  if (j.state !== 'done' && j.state !== 'error') return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;   // this tab can't play sound: leave it to one that can
  const key = `retro-chime-${j.id}-${j.created}`;
  try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { /* storage off: just play */ }
  (window.__retroChimes ||= []).push(j.state);
  play(j.state === 'done' ? DONE : FAIL);
}

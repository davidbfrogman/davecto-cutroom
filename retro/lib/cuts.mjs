/* Cut beats: retro.json "cut" takes a beat's whole stretch of video out (picture, voice, graphics and sounds), so
   the video runs shorter and plays straight from the beat before it to the beat after it.
   Pure (no Node or DOM): the render (lib/render.mjs) and the editor (preview/) both use these, so the preview
   skips exactly what the export removes.

     "cut": true        the edges come from where the beat shows, each snapped to a scene cut (faces.json "cuts",
                        the first frame of the new shot) within SNAP seconds, else to the nearest whole frame. A
                        beat that starts a few frames after a scene cut would otherwise leave those frames of the
                        new shot flashing up before the jump.
     "cut": [a, b]      the user set the edges themselves (the editor's frame nudges): video seconds, used as is.

   Cuts that touch or nearly touch (a gap under MERGE, no beat's worth of video) become one. */
export const MERGE = 0.2;
export const SNAP = 0.3;                                       // ~9 frames: less than this of a shot is a flash, never a choice

const frame = (t, fps) => Math.round(t * fps) / fps;
/** The scene cut nearest t within SNAP, on its frame, or null. */
export function sceneNear(t, scenes = [], fps = 30) {
  let best = null;
  for (const c of scenes) if (Math.abs(c - t) <= SNAP && (best == null || Math.abs(c - t) < Math.abs(best - t))) best = c;
  return best == null ? null : frame(best, fps);
}

/** One cut beat's edges. span: { start, end, cut } (where the beat shows, and its retro.json "cut").
    → { start, end, how: [startHow, endHow] }, how = 'scene' | 'beat' | 'set'. */
export function cutEdges(span, { scenes = [], fps = 30 } = {}) {
  if (Array.isArray(span.cut)) return { start: frame(span.cut[0], fps), end: frame(span.cut[1], fps), how: ['set', 'set'] };
  const a = sceneNear(span.start, scenes, fps), b = sceneNear(span.end, scenes, fps);
  return { start: a ?? frame(span.start, fps), end: b ?? frame(span.end, fps), how: [a != null ? 'scene' : 'beat', b != null ? 'scene' : 'beat'] };
}

/** [[a, b], ...] in video seconds, sorted and merged. spans: [{ start, end, cut }] of the cut beats. */
export function cutRanges(spans, { len = Infinity, fps = 30, scenes = [] } = {}) {
  const rs = spans.filter(s => s && s.end > s.start).map(s => { const e = cutEdges(s, { scenes, fps }); return [Math.max(0, e.start), Math.min(len, e.end)]; })
    .filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const out = [];
  for (const r of rs) {
    const last = out.at(-1);
    if (last && r[0] - last[1] < MERGE) last[1] = Math.max(last[1], r[1]);
    else out.push([...r]);
  }
  const end = out.at(-1);
  if (end && len - end[1] < MERGE) end[1] = len;               // a sliver left at the very end goes too
  if (out[0] && out[0][0] < MERGE) out[0][0] = 0;              // and one at the very start
  return out;
}

/** The stretches that stay: [[a, b], ...] covering [0, len] minus the cuts. */
export function keeps(ranges, len) {
  const out = [];
  let t = 0;
  for (const [a, b] of ranges) { if (a > t) out.push([t, a]); t = Math.max(t, b); }
  if (len > t) out.push([t, len]);
  return out;
}

/** Seconds taken out in all. */
export const cutTotal = ranges => ranges.reduce((s, [a, b]) => s + (b - a), 0);

/** A moment in the video → where it lands in the cut video (inside a cut: where the cut joins). */
export function outTime(t, ranges) {
  let d = 0;
  for (const [a, b] of ranges) { if (t >= b) d += b - a; else if (t > a) return a - d; }
  return t - d;
}

/** The cut t is in (a ≤ t < b), or null. The preview jumps to its end while playing. */
export const cutAt = (t, ranges) => ranges.find(([a, b]) => t >= a - 1e-3 && t < b - 1e-3) || null;

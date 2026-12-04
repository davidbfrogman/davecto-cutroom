/* Placement lint: checks every beat's visible boxes (from the probe, every 2 frames) against the face
   no-go zone (where the face shows, after the zoom: project.screenFaces) and the Instagram UI zone. Rules
   live in rules.mjs. Exceptions per beat in retro.json:
   "allow": ["face"] or ["safe"] (or both), or ["clip"] for a beat whose overflow is on purpose.
   Also reported: content a window cuts off (kind 'clip', from the probe), pixel art too small or too coarse to read
   on a phone (kind 'pixel', rules.mjs › PIXEL; allow: ["pixel"] to skip) and the kit's timing warnings (kind 'timing'). */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { faceAt, noGo, SAFE } from './faces.mjs';
import { MINOR_FACE, pixelIssues } from './rules.mjs';
import { probe } from './probe.mjs';
import { NAMES } from './synth.mjs';

const overlap = ([ax, ay, aw, ah], [bx, by, bw, bh]) =>
  Math.max(0, Math.min(ax + aw, bx + bw) - Math.max(ax, bx)) * Math.max(0, Math.min(ay + ah, by + bh) - Math.max(ay, by));

/** Returns [{ beat, layer, el, kind: 'face'|'safe', from, to, worst }] (worst: % of zone covered, or u outside). */
export function lint(project, probes, faces) {
  const issues = [];
  const bottom = (faces?.height ?? 177.78) - SAFE.bottom;
  for (const [id, p] of Object.entries(probes)) {
    const allow = project.beat(id).allow || [], behind = project.beat(id).behind || [];   // behind you: over the face is fine
    const open = new Map();                                  // key → issue being extended
    const hit = (key, mk, t, v) => {
      const cur = open.get(key);
      if (cur && t - cur.to < 0.15) { cur.to = t; cur.worst = Math.max(cur.worst, v); }
      else { const i = { ...mk, from: t, to: t, worst: v }; issues.push(i); open.set(key, i); }
    };
    for (const w of p.warnings || []) issues.push({ beat: id, kind: 'timing', msg: w });
    const bad = [...new Set((p.cues || []).map(c => c.s).filter(n => !NAMES.includes(n)))];
    if (bad.length) issues.push({ beat: id, kind: 'timing', msg: `unknown sound(s): ${bad.join(', ')} (see GUIDE.md › Sound)` });
    if (!allow.includes('pixel')) {
      const once = new Map();                                // a flip-book's frames are one sprite: report it once
      for (const s of p.sprites || []) {
        const key = `${s.layer}|${s.where}|${s.cols}×${s.rows}`, o = once.get(key);
        if (!o) once.set(key, { ...s }); else { o.t = Math.min(o.t, s.t); o.w = Math.min(o.w, s.w); o.h = Math.min(o.h, s.h); }
      }
      for (const s of once.values()) for (const msg of pixelIssues(s.cols, s.rows, s.w, s.h))
        issues.push({ beat: id, layer: s.layer, el: `${s.where ? s.where + ' › ' : ''}${s.cols}×${s.rows} sprite`, kind: 'pixel', msg, from: s.t, to: s.t });
    }
    const sizes = new Map();
    for (const { seen } of p.boxes) for (const [layer, el, , , w, h] of seen) sizes.set(`${layer}/${el}`, [w, h]);
    for (const { t, clips = [] } of p.boxes) for (const [layer, el, side, u] of clips) {
      if (allow.includes('clip')) break;
      const [w, h] = sizes.get(`${layer}/${el}`) || [0, 0];
      hit(`c${layer}${el}${side}`, { beat: id, layer, el, kind: 'clip', side, size: side === 'bottom' || side === 'top' ? h : w }, t, u);
    }
    for (const { t, seen } of p.boxes) {
      const f = faceAt(faces, t), zone = f && noGo(f);
      for (const [layer, el, x, y, w, h] of seen) {
        const r = [x, y, w, h];
        if (zone && !allow.includes('face') && !behind.includes(layer)) {
          const pct = overlap(r, zone) / (zone[2] * zone[3]) * 100;
          if (pct >= 1) hit(`f${layer}${el}`, { beat: id, layer, el, kind: 'face' }, t, Math.round(pct));
        }
        if (!allow.includes('safe')) {
          const out = Math.max(SAFE.x0 - x, x + w - SAFE.x1, SAFE.y0 - y, y + h - bottom);
          if (out > 1) hit(`s${layer}${el}`, { beat: id, layer, el, kind: 'safe' }, t, Math.round(out * 10) / 10);
        }
      }
    }
  }
  return issues;
}

const fix = i => i.side === 'title' ? 'shorten the title/right text or widen it'
  : i.side === 'bottom' || i.side === 'top' ? `needs h ≥ ${Math.ceil((i.size + i.worst) * 2) / 2}, or h: 'auto', or smaller type`
  : `needs w ≥ ${Math.ceil((i.size + i.worst) * 2) / 2}, or smaller type`;
/** Small stuff the user fixes in the Studio as they place things: a face overlap under MINOR_FACE %, the Instagram zone. */
export const minor = i => (i.kind === 'face' && i.worst < MINOR_FACE) || i.kind === 'safe';
export const describe = i => i.kind === 'timing' ? `${i.beat}: ${i.msg}`
  : i.kind === 'pixel' ? `${i.beat} [${i.layer}] ${i.el}: ${i.msg}, from ${i.from.toFixed(2)}s`
  : i.kind === 'clip' ? `${i.beat} [${i.layer}] ${i.el}: content cut off at the ${i.side} by ${i.worst}u, ${i.from.toFixed(2)}–${i.to.toFixed(2)}s (${fix(i)})`
  : i.kind === 'face'
  ? `${i.beat} [${i.layer}] ${i.el}: covers ${i.worst}% of the face/chin zone, ${i.from.toFixed(2)}–${i.to.toFixed(2)}s${minor(i) ? ' (minor: the user adjusts these)' : ''}`
  : `${i.beat} [${i.layer}] ${i.el}: ${i.worst}u into the Instagram UI zone, ${i.from.toFixed(2)}–${i.to.toFixed(2)}s`;

/** Lint the beats that are on (all, or ids) and keep the result in out/.lint.json for the Studio's badges and
    lint panel: { at, issues: [{ ...issue, text, t }] } (t = where to look, in video seconds). */
export async function lintProject(project, ids = project.beatIds()) {
  ids = ids.filter(id => project.on(id));
  const pr = await probe(project, ids), all = await probe(project, project.beatIds());   // all: every beat's zoom moves the face
  const issues = lint(project, pr, project.screenFaces(all));
  saveLint(project, issues, pr, ids.length === project.beatIds().filter(id => project.on(id)).length);
  return { issues, probes: pr };
}
export function saveLint(project, issues, probes, whole = true) {
  if (!whole) return;
  const out = issues.map(i => ({ ...i, text: describe(i), t: i.from ?? probes[i.beat]?.start ?? 0 }));
  writeFileSync(join(project.out, '.lint.json'), JSON.stringify({ at: Date.now(), faces: !!project.faces(), issues: out }));
}

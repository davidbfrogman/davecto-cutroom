/* Cut beats (retro.json "cut": true): the ranges (lib/cuts.mjs), and the export taking a cut beat's stretch out of
   the picture and the sound together, on whole frames, so the beat after it plays straight on from the one before. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import test from 'node:test';
import { cutAt, cutEdges, cutRanges, cutTotal, keeps, outTime } from '../lib/cuts.mjs';
import { Project } from '../lib/project.mjs';
import { exportVideo } from '../lib/render.mjs';
import { editCfg, fixture } from './helpers.mjs';

const near = (a, b, msg, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${msg}: expected ${b}, got ${a}`);

test('ranges: snapped to whole frames, sorted, neighbours merged, slivers at the ends taken too', () => {
  assert.deepEqual(cutRanges([{ start: 19.88, end: 24.1 }], { len: 56.4 }), [[19.866666666666667, 24.1]], 'on frames (30 fps)');
  assert.deepEqual(cutRanges([{ start: 24.16, end: 27.27 }, { start: 19.88, end: 24.1 }], { len: 56.4 }).map(r => r.map(v => +v.toFixed(3))), [[19.867, 27.267]],
    'two beats side by side (a 0.06 s gap between them) are one cut');
  assert.deepEqual(cutRanges([{ start: 2, end: 3 }, { start: 5, end: 6 }], { len: 10 }), [[2, 3], [5, 6]], 'apart, they stay two');
  assert.deepEqual(cutRanges([{ start: 0.1, end: 2 }, { start: 8, end: 9.9 }], { len: 10 }), [[0, 2], [8, 10]], 'nothing left dangling at either end');
  assert.deepEqual(cutRanges([{ start: 8, end: 12 }], { len: 10 }), [[8, 10]], 'never past the end of the video');
  assert.deepEqual(cutRanges([], { len: 10 }), []);
});

// 3week.mov's scene cuts (faces.json): the first frame of each new shot, to 0.01 s
const SCENES = [3.7, 5.53, 8.83, 24.1, 27.27, 33.37, 37.23, 42.73];
test('edges snap to a scene cut within 0.3 s, on its frame, so no frames of the next or last shot are left', () => {
  const e = cutEdges({ start: 24.16, end: 27.27, cut: true }, { scenes: SCENES });
  assert.deepEqual(e, { start: 723 / 30, end: 818 / 30, how: ['scene', 'scene'] }, 'beat 06 starts 2 frames into the stairs shot: the cut takes those 2 frames too');
  const f = cutEdges({ start: 9.02, end: 14.7, cut: true }, { scenes: SCENES });
  assert.deepEqual(f, { start: 265 / 30, end: 441 / 30, how: ['scene', 'beat'] }, '8.83 is frame 264.9 → 265; no scene cut near 14.70: the beat edge, on a frame');
  assert.deepEqual(cutEdges({ start: 19.88, end: 24.1, cut: true }, { scenes: SCENES }).how, ['beat', 'scene'], 'more than 0.3 s from one: not snapped');
  assert.deepEqual(cutEdges({ start: 24.16, end: 27.27, cut: [24.2, 27.1] }, { scenes: SCENES }), { start: 726 / 30, end: 813 / 30, how: ['set', 'set'] }, 'edges set by hand win');
  assert.deepEqual(cutRanges([{ start: 24.16, end: 27.27, cut: true }], { len: 56.4, scenes: SCENES }), [[723 / 30, 818 / 30]]);
});

test('keeps, total and times: a moment in the video lands where the cut video plays it', () => {
  const cs = [[2, 3], [5, 6]];
  assert.deepEqual(keeps(cs, 10), [[0, 2], [3, 5], [6, 10]]);
  assert.deepEqual(keeps([[0, 2]], 10), [[2, 10]]);
  assert.deepEqual(keeps([[8, 10]], 10), [[0, 8]]);
  near(cutTotal(cs), 2, 'two seconds out');
  near(outTime(1, cs), 1, 'before any cut: unchanged');
  near(outTime(4, cs), 3, 'after one cut: a second earlier');
  near(outTime(2.5, cs), 2, 'inside a cut: where the join is');
  near(outTime(7, cs), 5, 'after both');
  assert.deepEqual(cutAt(2.5, cs), [2, 3]);
  assert.equal(cutAt(3, cs), null, 'the cut ends where the next stretch starts');
  assert.equal(cutAt(1.99, cs), null);
});

test('a project: a cut beat is off (no graphics, sounds or lint) and its stretch is a cut; switching it off alone cuts nothing', () => {
  const { dir } = fixture('cutp');
  editCfg(dir, c => { c.beats = { '01-hello': { on: true, cut: true }, '02-second': { on: false } }; });
  const p = new Project(dir), probes = { '01-hello': { start: 0.2, end: 3.0 }, '02-second': { start: 3.0, end: 5.8 } };
  assert.equal(p.on('01-hello'), false, 'a cut beat doesn\'t show');
  assert.equal(p.isCut('01-hello'), true);
  assert.equal(p.isCut('02-second'), false, 'off is not cut');
  assert.deepEqual(p.cuts(probes).map(r => r.map(v => +v.toFixed(3))), [[0.2, 3]]);
});

test('export: the cut stretch is gone from the picture and the sound, joined on the frame', { timeout: 60000 }, async () => {
  const { dir } = fixture('cutx');
  const p = new Project(dir), cuts = [[0.2, 3.0]];
  const log = console.log; console.log = () => {};
  let out;
  try { out = await exportVideo(p, {}, {}, { cuts, size: [360, 640], draft: true }); } finally { console.log = log; }
  const probe = (f, s) => Number(spawnSync('ffprobe', ['-v', 'error', '-select_streams', s, '-show_entries', 'stream=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout.trim());
  near(probe(out, 'v:0'), 3.2, 'the picture runs 6.0 − 2.8 s', 0.04);
  near(probe(out, 'a:0'), 3.2, 'and so does the sound', 0.04);
  // frame 6 of the export (0.2 s in) is the clip's frame 90 (3.0 s); frame 5 is still the clip's own frame 5
  const frame = (f, n, name) => { const o = join(dir, `${name}.png`); const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-vf', `select='eq(n\\,${n})'`, '-frames:v', '1', o]); assert.equal(r.status, 0); return o; };
  const psnr = (a, b) => { const m = /average:(inf|[\d.]+)/.exec(spawnSync('ffmpeg', ['-i', a, '-i', b, '-lavfi', 'psnr', '-f', 'null', '-'], { encoding: 'utf8' }).stderr)?.[1]; return m === 'inf' ? 99 : +m; };
  const src = join(dir, '..', 'clip.mp4');
  assert.ok(psnr(frame(out, 6, 'o6'), frame(src, 90, 's90')) > 30, 'just after the join: the clip at 3.0 s');
  assert.ok(psnr(frame(out, 6, 'o6'), frame(src, 6, 's6')) < 25, '(not the clip at 0.2 s)');
  assert.ok(psnr(frame(out, 5, 'o5'), frame(src, 5, 's5')) > 30, 'just before: the clip as it was');
});

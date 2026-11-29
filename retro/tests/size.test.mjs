/* Sizes (retro.json "scale"): a layer drawn bigger or smaller about the centre of what it draws (as written),
   "*" the whole beat about the centre of every layer, then the moves. Read back through the real probe (headless
   Chromium), so this is what the lint sees and the render draws. Fixture 01-hello: the main window is written at
   x 8, y 24, 70 × 30 (centre 43, 39); the tag at x 10, y 60, 40 × 8 (centre 30, 64). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fixture, editCfg, readCfg, RETRO } from './helpers.mjs';
import { Project } from '../lib/project.mjs';
import { probe } from '../lib/probe.mjs';

const H = '01-hello', TOL = 0.25;
const near = (a, b, msg) => assert.ok(Math.abs(a - b) <= TOL, `${msg}: expected ${b.toFixed(2)}, got ${a}`);

/** 01-hello's boxes with `beat` as its retro.json entry: { main: [x, y, w, h], tag: [...] } at the last moment both show. */
async function boxes(beat = {}) {
  const { dir } = fixture();
  editCfg(dir, c => { c.beats = { [H]: beat }; });
  const r = (await probe(new Project(dir), [H]))[H];
  const at = [...r.boxes].reverse().find(b => ['main', 'tag'].every(L => b.seen.some(s => s[0] === L)));
  assert.ok(at, 'a moment with both layers showing');
  return Object.fromEntries(['main', 'tag'].map(L => [L, at.seen.find(s => s[0] === L).slice(2)]));
}
/** box b scaled by k about c, then moved by m */
const sized = ([x, y, w, h], k, [cx, cy], [mx, my] = [0, 0]) => [cx + k * (x - cx) + mx, cy + k * (y - cy) + my, w * k, h * k];
const same = (got, want, msg) => ['x', 'y', 'w', 'h'].forEach((n, i) => near(got[i], want[i], `${msg} ${n}`));

test('sizes: a layer about its own centre, the whole beat about everything, moves after', { timeout: 120000 }, async () => {
  const base = await boxes();
  near(base.main[0], 8, 'written main x'); near(base.tag[1], 60, 'written tag y');

  const half = await boxes({ scale: { main: 0.5 } });
  same(half.main, sized(base.main, 0.5, [43, 39]), 'main at 50%');
  same(half.tag, base.tag, 'tag untouched');

  const moved = await boxes({ scale: { main: 0.5 }, move: { main: [5, -2] } });
  same(moved.main, sized(base.main, 0.5, [43, 39], [5, -2]), 'main at 50%, moved 5, -2');

  // the whole beat at 200%: about the centre of both layers (x 8..78, y 24..68 → 43, 46)
  const all = await boxes({ scale: { '*': 2 } });
  same(all.main, sized(base.main, 2, [43, 46]), 'main, whole beat 200%');
  same(all.tag, sized(base.tag, 2, [43, 46]), 'tag, whole beat 200%');

  // both: the tag at 50% about its centre and moved 1u, inside the whole beat at 200%
  const both = await boxes({ scale: { '*': 2, tag: 0.5 }, move: { tag: [1, 0] } });
  same(both.tag, sized(sized(base.tag, 0.5, [30, 64], [1, 0]), 2, [43, 46]), 'tag 50% + 1u inside 200%');
});

test("sizes: a hidden layer still counts towards the whole beat's centre (so a render's back and front passes agree)", { timeout: 120000 }, async () => {
  const { dir } = fixture();
  editCfg(dir, c => { c.beats = { [H]: { scale: { '*': 2 }, hide: ['tag'] } }; });
  const r = (await probe(new Project(dir), [H]))[H];
  const main = [...r.boxes].reverse().find(b => b.seen.some(s => s[0] === 'main')).seen.find(s => s[0] === 'main').slice(2);
  near(main[0], 43 + 2 * (8 - 43), 'main x about (43, 46), not about its own centre');
});

test('sizes: no size, nothing injected (render and probe caches stay valid)', () => {
  const { dir } = fixture();
  const p = new Project(dir), k0 = p.stage(H).key;
  editCfg(dir, c => { c.beats = { [H]: { scale: {} } }; });
  assert.equal(new Project(dir).stage(H).key, k0);
  editCfg(dir, c => { c.beats = { [H]: { scale: { main: 0.9 } } }; });
  assert.notEqual(new Project(dir).stage(H).key, k0);
  assert.equal(new Project(dir).stage(H, undefined, { live: true }).key, k0, 'the preview applies sizes itself');
});

test('retro size: percent in, factor stored, 100 and --reset remove it', () => {
  const { dir } = fixture();
  const cli = (...a) => { const r = spawnSync(process.execPath, [join(RETRO, 'cli.mjs'), 'size', ...a], { cwd: dir, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  const scale = () => readCfg(dir).beats?.[H]?.scale;
  cli(H, '90');
  assert.deepEqual(scale(), { main: 0.9 });
  cli(H, 'tag', '120%');
  assert.deepEqual(scale(), { main: 0.9, tag: 1.2 });
  cli(H, '*', '1000');
  assert.equal(scale()['*'], 3, 'clamped to 300%');
  cli(H, 'tag', '100');
  cli(H, '*', '--reset');
  assert.deepEqual(scale(), { main: 0.9 });
  cli(H, '--reset');
  assert.equal(scale(), undefined);
});

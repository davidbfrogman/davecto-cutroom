/* Pixel-art legibility (rules.mjs › PIXEL): figures have to read on a phone. The rule itself, then the real probe +
   lint on the fixture with sprites added to 01-hello: a tiny walker and a 12×12 head are flagged, a big detailed
   figure, a small icon and a data-lowres sprite are not, and a flip-book's frames are reported once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fixture } from './helpers.mjs';
import { Project } from '../lib/project.mjs';
import { lintProject } from '../lib/lint.mjs';
import { pixelIssues } from '../lib/rules.mjs';

test('the rule: small, too few pixels, blocky; icons are exempt', () => {
  assert.deepEqual(pixelIssues(24, 72, 6, 18), [], 'a detailed person drawn big reads');
  assert.match(pixelIssues(12, 37, 1.9, 5.7).join(), /too small/);
  assert.match(pixelIssues(12, 12, 17, 17).join(), /too few pixels/);
  assert.match(pixelIssues(24, 30, 36, 45).join(), /blocky/);
  assert.deepEqual(pixelIssues(8, 10, 2, 2.5), [], 'a padlock is an icon');
});

test('the lint measures every sprite as drawn', { timeout: 120000 }, async () => {
  const { dir } = fixture('px'), f = join(dir, 'beats', '01-hello', 'index.html');
  const rows = (w, h) => JSON.stringify(Array.from({ length: h }, () => 'k'.repeat(w)));
  writeFileSync(f, readFileSync(f, 'utf8').replace('    R.done(END);', `
    R.box('', { x: 10, y: 100, html: R.pix(${rows(12, 37)}, .15), layer: 'walker' });          // 1.8 × 5.6u: too small
    R.box('', { x: 30, y: 100, html: R.pixAnim([${rows(12, 12)}, ${rows(12, 12)}], 1.4), layer: 'head' });   // 12 × 12: too few pixels
    R.box('', { x: 50, y: 100, html: R.pix(${rows(24, 72)}, .25), layer: 'hero' });           // reads
    R.box('', { x: 60, y: 100, html: R.pix(${rows(8, 10)}, .4), layer: 'lock' });             // an icon
    const c = R.box('', { x: 70, y: 100, html: R.pix(${rows(12, 12)}, 1.4), layer: 'chunky' }); c.dataset.lowres = '';
    R.done(END);`));
  const { issues } = await lintProject(new Project(dir));
  const px = issues.filter(i => i.kind === 'pixel');
  assert.deepEqual(px.map(i => i.layer).sort(), ['head', 'walker']);
  assert.match(px.find(i => i.layer === 'walker').msg, /too small to read/);
  assert.match(px.find(i => i.layer === 'head').msg, /too few pixels/);
});

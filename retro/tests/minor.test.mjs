/* Minor lint issues are the user's to adjust in the Studio (rules.mjs › MINOR_FACE): a face near-miss under 10% and
   the Instagram zone. Real overlaps and clipping still count. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { describe, minor } from '../lib/lint.mjs';

test('near-misses on the face and the Instagram zone are minor; real overlaps and clips are not', () => {
  const face = worst => ({ beat: 'b', layer: 'main', el: 'win', kind: 'face', worst, from: 1, to: 2 });
  assert.ok(minor(face(9)));
  assert.ok(!minor(face(10)));
  assert.ok(minor({ kind: 'safe', worst: 5 }));
  assert.ok(!minor({ kind: 'clip', worst: 2 }));
  assert.match(describe(face(3)), /minor: the user adjusts these/);
  assert.doesNotMatch(describe(face(30)), /minor/);
});

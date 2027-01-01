/* Playwright tests of the editor (the preview page, served by the Studio at /p/<name>/) against the fixture
   project: a fresh /tmp copy per test, so they don't depend on each other.
   Run: node --test retro/tests/editor.test.mjs   (the whole suite: npm run retro:test) */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { editCfg, fixture, playwright, readCfg, studio } from './helpers.mjs';

let fx, srv, browser, n = 0;
before(async () => {
  fx = fixture('base');
  srv = await studio(fx.root);
  browser = await playwright().chromium.launch();
});
after(async () => { await browser?.close(); await srv?.stop(); });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, what, ms = 10000) {                 // poll a condition instead of sleeping
  const t0 = Date.now();
  for (;;) {
    const r = await fn();
    if (r) return r;
    if (Date.now() - t0 > ms) assert.fail(`timed out waiting for ${what}`);
    await sleep(50);
  }
}

/** A fresh copy of the fixture, opened in the editor with every beat loaded. Any console or page error fails the test. */
/** setup(cfg): change the copy's retro.json before the page opens (edits the user made earlier).
    beat(html): rewrite 01-hello's index.html in the copy (for a beat the fixture doesn't have). */
async function editor(setup = null, beat = null) {
  const name = `ed${++n}`, { dir } = fixture(name, fx.root);
  if (setup) editCfg(dir, setup);
  if (beat) { const f = join(dir, 'beats', '01-hello', 'index.html'); writeFileSync(f, beat(readFileSync(f, 'utf8'))); }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.url}/p/${name}-retro/`);
  await until(async () => (await page.locator('#tlInner .blk').count()) === 2 && (await page.locator('#insp .ihead').count()) === 1, 'both beats to load', 30000);
  await until(() => page.evaluate(() => document.querySelector('#v').readyState >= 2), 'the video to load', 30000);
  // every beat ready (its times in the list, nothing "Updating…"): a beat that finishes loading re-renders the
  // inspector, and a control picked before that would be swapped out from under the test
  await until(() => page.evaluate(() => [...document.querySelectorAll('#list .btime')].every(el => !el.textContent.includes('…'))
    && !document.querySelector('#insp .busy') && !document.querySelector('#insp input[data-a="bgain"]:disabled')), 'every beat to be ready', 30000);
  await sleep(300);                                          // let the first sync pass settle
  assert.equal(await page.locator('#insp h2').textContent(), '01-hello', 'the editor starts on the first beat, whichever loads first');
  await pickBeat(page, '01-hello');                          // say which beat the test works on; don't rely on a default
  return { page, dir, beat: id => readCfg(dir).beats?.[id] || {}, done: async () => { assert.deepEqual(page.errors, []); await page.close(); } };
}
/** Show a beat in the inspector by clicking its row in the list (doesn't move the playhead). */
async function pickBeat(page, id) {
  await page.locator('#list .brow', { hasText: id }).locator('.bname').click();
  await until(async () => (await page.locator('#insp h2').textContent()) === id, `${id} in the inspector`);
}
const seek = (page, t) => page.evaluate(t => { document.querySelector('#v').currentTime = t; }, t).then(() => sleep(250));
const time = page => page.evaluate(() => document.querySelector('#v').currentTime);
const undoDisabled = page => page.locator('#pUndo').isDisabled();
const mid = async loc => { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const pps = page => page.evaluate(() => document.querySelector('#tlScroll').clientWidth / document.querySelector('#v').duration);   // px per second at "fit" zoom
const left = (page, sel) => page.locator(sel).evaluate(el => parseFloat(el.style.left));
const loaded = page => until(async () => !(await page.locator('#insp .busy').count()), 'the rebuild to finish');

describe('editor', () => {
  describe('undo / redo', () => {
    test('beat on/off switch', async () => {
      const e = await editor();
      await e.page.locator('#list .brow').first().locator('.sw').click();
      await until(() => e.beat('01-hello').on === false, 'on:false in retro.json');
      await e.page.keyboard.press('Meta+z');
      await until(() => e.beat('01-hello').on !== false, 'undo to switch it back on');
      await e.page.keyboard.press('Shift+Meta+z');
      await until(() => e.beat('01-hello').on === false, 'redo to switch it off again');
      await e.done();
    });

    test('hiding an animation with the eye button', async () => {
      const e = await editor();
      await e.page.locator('#insp .anim[data-l="tag"] .eye').click();
      await until(() => e.beat('01-hello').hide?.join() === 'tag', "hide: ['tag']");
      await loaded(e.page);
      await e.page.keyboard.press('Meta+z');
      await until(() => !e.beat('01-hello').hide?.length, 'undo to show it again');
      await loaded(e.page);
      await e.page.keyboard.press('Shift+Meta+z');
      await until(() => e.beat('01-hello').hide?.join() === 'tag', 'redo to hide it again');
      await e.done();
    });

    test('a slider drag through several values is one undo step', async () => {
      const e = await editor();
      assert.ok(await undoDisabled(e.page), 'nothing to undo yet');
      const gain = e.page.locator('#insp input[data-a="bgain"]');
      await gain.evaluate(async el => {
        for (const v of [-1, -2, -3, -4, -5]) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 30)); }
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await until(() => e.beat('01-hello').sfxGain === -5, 'sfxGain -5 in retro.json');
      assert.ok(!(await undoDisabled(e.page)));
      await e.page.keyboard.press('Meta+z');
      await until(() => !e.beat('01-hello').sfxGain, 'one undo to put the level back');
      assert.equal(await e.page.locator('#insp input[data-a="bgain"]').inputValue(), '0');
      assert.ok(await undoDisabled(e.page), 'the whole drag was a single step');
      await e.done();
    });
  });

  test('add sound lands on a playing layer and shows on the timeline', async () => {
    const e = await editor();
    await seek(e.page, 2.0);                                 // inside the tag layer's span
    await e.page.click('#addSnd');
    await e.page.waitForSelector('#picker .pk-item');
    await e.page.hover('#picker .pk-item');
    await e.page.locator('#picker .pk-add').first().click();
    const add = await until(() => e.beat('01-hello').sounds?.add?.length === 1 && e.beat('01-hello').sounds.add, 'sounds.add in retro.json');
    const spans = await e.page.evaluate(() => {
      const f = [...document.querySelectorAll('#stage iframe')].find(f => f.src.includes('/01-hello/'));
      return JSON.parse(JSON.stringify(f.contentWindow.R.LAYERS));
    });
    const L = spans[add[0].layer];
    assert.ok(L && L.start - 0.02 <= 2.0 && 2.0 <= L.end, `layer ${add[0].layer} plays at 2.0 s (${JSON.stringify(spans)})`);
    const snd = e.page.locator('#tlInner .snd.added');
    await snd.waitFor();
    assert.equal(await snd.count(), 1);
    const t = (await left(e.page, '#tlInner .snd.added')) / (await pps(e.page));
    assert.ok(Math.abs(t - 2.0) < 0.15, `the block sits at ${t.toFixed(2)} s, near 2.0`);
    await e.done();
  });

  test("clicking a beat or an animation doesn't move the playhead", async () => {
    const e = await editor();
    await seek(e.page, 1.0);
    assert.ok(Math.abs(await time(e.page) - 1.0) < 0.05);
    const clicks = [
      ['a beat on the timeline', () => e.page.locator('#tlInner .blk').first()],
      ['an animation on the timeline', () => e.page.locator('#tlInner .lyr[data-l="tag"]')],
      ['an animation in the inspector', () => e.page.locator('#insp .anim[data-l="main"] .aname')],
    ];
    for (const [what, loc] of clicks) {
      const [x, y] = await mid(loc());
      await e.page.mouse.click(x, y);
      await sleep(300);
      assert.ok(Math.abs(await time(e.page) - 1.0) < 0.05, `playhead stayed put after clicking ${what}`);
    }
    await e.done();
  });

  test('moving an animation on the timeline takes its sounds with it', async () => {
    const e = await editor();
    const P = await pps(e.page), dx = 0.5 * P;
    const pop = '#tlInner .snd[data-k^="pop@"]', lyr = '#tlInner .lyr[data-l="tag"]';
    const before = { pop: await left(e.page, pop), lyr: await left(e.page, lyr), open: await left(e.page, '#tlInner .snd[data-k^="open@"][data-i="0"]'), tick: await left(e.page, '#tlInner .snd[data-k^="tick@"][data-i="0"]') };
    const [x, y] = await mid(e.page.locator(lyr));
    await e.page.mouse.move(x, y); await e.page.mouse.down();
    await e.page.mouse.move(x + dx / 2, y, { steps: 5 }); await e.page.mouse.move(x + dx, y, { steps: 5 });
    await e.page.mouse.up();
    await until(() => e.beat('01-hello').ltime?.tag, 'ltime.tag in retro.json');
    await sleep(300); await loaded(e.page);                  // the beat rebuilt from retro.json
    const after = { pop: await left(e.page, pop), lyr: await left(e.page, lyr), open: await left(e.page, '#tlInner .snd[data-k^="open@"][data-i="0"]'), tick: await left(e.page, '#tlInner .snd[data-k^="tick@"][data-i="0"]') };
    const moved = after.lyr - before.lyr;
    assert.ok(Math.abs(moved - dx) < 6, `the block moved ${moved.toFixed(1)} px, wanted about ${dx.toFixed(1)}`);
    assert.ok(Math.abs(after.pop - before.pop - moved) < 4, `pop moved ${(after.pop - before.pop).toFixed(1)} px with the block (${moved.toFixed(1)})`);
    assert.ok(Math.abs(after.open - before.open) < 2 && Math.abs(after.tick - before.tick) < 2, "main's sounds stayed where they were");
    await e.done();
  });

  test('a still layer (a title with nothing animated) has a timeline block, and can be hidden and moved', async () => {
    const e = await editor(null, html => html.replace('R.done(END);', "R.box('chip-inv', { x: 10, y: 80, w: 40, h: 8, html: 'HELD TITLE', layer: 'title' });\n    R.done(END);"));
    const block = e.page.locator('#tlInner .lyr[data-i="0"][data-l="title"]');
    await until(async () => (await block.count()) === 1, 'a block for the title');
    const shown = () => e.page.evaluate(() => {
      const f = [...document.querySelectorAll('iframe')].find(x => x.contentWindow.RETRO?.beat === '01-hello'), w = f.contentWindow;
      const at = t => { w.R.tl.seek(t, false); return w.getComputedStyle(w.document.querySelector('.layer[data-layer="title"]')).display !== 'none'; };
      return { span: [w.R.LAYERS.title.start, w.R.LAYERS.title.end], early: at(0.3), late: at(2) };
    });
    const a = await shown();
    assert.ok(Math.abs(a.span[0] - 0.2) < 0.02 && Math.abs(a.span[1] - 3) < 0.02, `spans the whole beat: ${a.span}`);
    assert.deepEqual([a.early, a.late], [true, true]);
    // drag it about a second later: it appears then, and holds to the end
    const [x, y] = await mid(block), dx = await pps(e.page);
    await e.page.mouse.move(x, y); await e.page.mouse.down(); await e.page.mouse.move(x + dx / 2, y, { steps: 4 }); await e.page.mouse.move(x + dx, y, { steps: 4 }); await e.page.mouse.up();
    await until(() => e.beat('01-hello').ltime?.title, 'ltime.title in retro.json');
    await loaded(e.page);
    await until(async () => (await shown()).span[0] > 1, 'the title to start later');
    const b = await shown();
    assert.deepEqual([b.early, b.late], [false, true]);
    await e.page.locator('#insp .anim[data-l="title"] .eye').click();
    await until(() => e.beat('01-hello').hide?.join() === 'title', "hide: ['title']");
    await e.done();
  });

  test('a rebuild never blanks the beat or its blocks', async () => {
    const e = await editor();
    await seek(e.page, 1.0);                                 // the playhead is inside 01-hello
    const sampling = e.page.evaluate(() => new Promise(done => {
      const seen = { frames: 0, minVisible: 99, maxIframes: 0, blkGone: 0, lyrGone: 0 }, t0 = performance.now();
      (function tick() {
        const ifr = [...document.querySelectorAll('#stage iframe')].filter(f => f.src.includes('/01-hello/'));
        seen.frames++; seen.maxIframes = Math.max(seen.maxIframes, ifr.length);
        seen.minVisible = Math.min(seen.minVisible, ifr.filter(f => getComputedStyle(f).visibility === 'visible').length);
        if (!document.querySelector('#tlInner .blk[data-i="0"]')) seen.blkGone++;
        if (document.querySelectorAll('#tlInner .lyr[data-i="0"]').length < 2) seen.lyrGone++;
        if (performance.now() - t0 < 1500) requestAnimationFrame(tick); else done(seen);
      })();
    }));
    await sleep(100);
    await e.page.locator('#insp .anim[data-l="tag"] .eye').click();   // hiding rebuilds the beat
    const seen = await sampling;
    await until(() => e.beat('01-hello').hide?.join() === 'tag', 'the hide to be saved');
    assert.ok(seen.frames > 20, `sampled ${seen.frames} frames`);
    assert.equal(seen.maxIframes >= 2, true, 'the rebuild really ran (a second iframe loaded alongside the first)');
    assert.equal(seen.minVisible, 1, 'a visible iframe on every frame');
    assert.equal(seen.blkGone, 0, 'the beat block stayed on the timeline');
    assert.equal(seen.lyrGone, 0, "the beat's animation blocks stayed on the timeline");
    await e.done();
  });

  describe('sizes', () => {
    /** 01-hello's main window on the page (CSS px), and the transform its layer is drawn with */
    const drawn = page => page.evaluate(() => {
      const w = [...document.querySelectorAll('#stage iframe')].find(f => f.src.includes('/01-hello/')).contentWindow;
      const r = w.document.querySelector('.layer[data-layer="main"] .win').getBoundingClientRect();
      return { w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2, tf: w.document.querySelector('.layer[data-layer="main"]').style.transform };
    });
    // the selection box is drawn on the next animation frame (stage.js sync), so wait for it rather than read it at once
    const select = async (page, L = 'main') => { await page.locator(`#insp .anim[data-l="${L}"] .aname`).click(); await page.locator('#insp .sizer').waitFor(); await page.locator('#selBox').waitFor({ state: 'visible' }); };

    test('drag a corner: bigger about its centre, saved, one undo step', async () => {
      const e = await editor();
      await seek(e.page, 1.5);                                 // the window is open
      await select(e.page);
      const before = await drawn(e.page), sb = await e.page.locator('#selBox').boundingBox();
      const [x, y] = [sb.x + sb.width - 3, sb.y + sb.height - 3];   // the bottom-right handle
      await e.page.mouse.move(x, y);
      assert.equal(await e.page.locator('#grab').evaluate(el => el.style.cursor), 'nwse-resize', 'resize arrows over the corner');
      await e.page.mouse.down();
      const cx = sb.x + sb.width / 2, cy = sb.y + sb.height / 2;
      await e.page.mouse.move(cx + (x - cx) * 1.1, cy + (y - cy) * 1.1, { steps: 4 });
      await e.page.mouse.move(cx + (x - cx) * 1.2, cy + (y - cy) * 1.2, { steps: 4 });
      await e.page.mouse.up();
      const k = await until(() => e.beat('01-hello').scale?.main, 'scale.main in retro.json');
      assert.ok(Math.abs(k - 1.2) < 0.06, `about 120% (${k})`);
      const after = await drawn(e.page);
      assert.ok(Math.abs(after.w / before.w - k) < 0.01, `drawn ${(after.w / before.w).toFixed(3)}× as wide, saved ${k}`);
      assert.ok(Math.abs(after.cx - before.cx) < 1 && Math.abs(after.cy - before.cy) < 1, 'its centre stayed put');
      assert.match(await e.page.locator('#selBox span').textContent(), new RegExp(`main · ${Math.round(k * 100)}%`));
      await e.page.keyboard.press('Meta+z');
      await until(() => !e.beat('01-hello').scale, 'one undo puts it back');
      assert.equal((await drawn(e.page)).tf, '', 'drawn as written again');
      await e.done();
    });

    test('− / = keys, the Size slider, typing a size, and Reset size', async () => {
      const e = await editor();
      await seek(e.page, 1.5);
      await select(e.page);
      await e.page.keyboard.press('=');
      await e.page.keyboard.press('=');
      await until(() => e.beat('01-hello').scale?.main === 1.1, '= twice: 110%');
      await e.page.keyboard.press('-');
      await until(() => e.beat('01-hello').scale?.main === 1.05, '-: 105%');
      assert.equal(await e.page.locator('#insp .anim[data-l="main"] .apos').textContent(), '105%');
      await e.page.locator('#insp input[data-a="size"]').evaluate(el => {
        for (const v of [95, 90, 85, 80]) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await until(() => e.beat('01-hello').scale?.main === 0.8, 'the slider: 80%');
      assert.match((await drawn(e.page)).tf, /scale\(0\.8\)/);
      assert.equal(await e.page.locator('#insp [data-a="sizeN"]').inputValue(), '80', 'the box shows the slider\'s value');
      await e.page.locator('#insp [data-a="sizeN"]').fill('72');
      await e.page.keyboard.press('Enter');
      await until(() => e.beat('01-hello').scale?.main === 0.72, 'typed 72 + Enter: 72%');
      assert.equal(await e.page.locator('#insp input[data-a="size"]').inputValue(), '72', 'the slider follows');
      await e.page.locator('#insp [data-a="sizeN"]').fill('');
      await e.page.keyboard.press('Enter');
      await sleep(300);
      assert.equal(e.beat('01-hello').scale?.main, 0.72, 'an empty box changes nothing');
      assert.equal(await e.page.locator('#insp [data-a="sizeN"]').inputValue(), '72');
      await e.page.locator('#insp [data-a="unsize"]').click();
      await until(() => !e.beat('01-hello').scale, 'Reset size: as written');
      assert.equal(await e.page.locator('#insp [data-a="unsize"]').isDisabled(), true);
      await e.done();
    });

    test('a layer dragged inside a sized beat follows the pointer', async () => {
      const e = await editor(cfg => { cfg.beats = { '01-hello': { scale: { '*': 0.5 } } }; });
      await seek(e.page, 1.5);
      await select(e.page);
      const sb = await e.page.locator('#selBox').boundingBox();   // page px (the beat's own iframe is drawn at the render size, then shrunk)
      const [x, y] = [sb.x + sb.width / 2, sb.y + sb.height / 2];
      await e.page.mouse.move(x, y); await e.page.mouse.down();
      await e.page.mouse.move(x + 40, y, { steps: 6 }); await e.page.mouse.up();
      await until(() => e.beat('01-hello').move?.main, 'move.main in retro.json');
      await sleep(100);
      const moved = (await e.page.locator('#selBox').boundingBox()).x - sb.x;
      assert.ok(Math.abs(moved - 40) < 3, `moved ${moved.toFixed(1)} px with a 40 px drag (not 80: the beat is at 50%)`);
      await e.done();
    });
  });

  test('reset everything asks first, puts retro.json back as written, and can be undone', async () => {
    const edits = {
      '01-hello': { on: true, move: { main: [3, -2] }, scale: { main: 0.8 }, hide: ['tag'], sfxGain: -4, time: { crop: [0.5, 2.8] } },
      '02-second': { on: false, sounds: { edit: {}, add: [{ t: 4, s: 'pop', vol: 0, layer: 'main' }] } },
    };
    const e = await editor(cfg => { cfg.beats = structuredClone(edits); });
    const beats = () => readCfg(e.dir).beats;

    // Cancel at the confirm: nothing changes
    await e.page.click('#pReset');
    await e.page.click('#resetMenu [data-r="all"]');
    await e.page.click('#resetMenu [data-r="no"]');
    await sleep(500);
    assert.deepEqual(beats(), edits, 'cancel leaves every edit alone');

    // Reset everything: every kind of edit goes, on every beat
    await e.page.click('#resetMenu [data-r="all"]');
    await e.page.click('#resetMenu [data-r="yes"]');
    await until(() => {
      const b = beats(), h = b['01-hello'] || {}, s2 = b['02-second'] || {};
      return !h.move && !h.scale && !h.hide && !h.sfxGain && !h.time && h.on !== false && s2.on !== false && !s2.sounds;
    }, 'retro.json back to the beats as written');
    await loaded(e.page);

    // Undo (the toast's button) brings all of it back
    await e.page.click('#toast #undoBtn');
    await until(() => {
      const b = beats(), h = b['01-hello'] || {};
      return h.move?.main?.join() === '3,-2' && h.scale?.main === 0.8 && h.hide?.join() === 'tag' && h.sfxGain === -4 && h.time?.crop?.join() === '0.5,2.8'
        && b['02-second']?.on === false && b['02-second']?.sounds?.add?.length === 1;
    }, 'undo to restore every edit');
    await loaded(e.page);
    await e.done();
  });
});

test('the Instagram UI toggle shows the Reels buttons over the video, scales with it, and is remembered', { timeout: 90000 }, async () => {
  const { page, dir, done } = await editor();
  await page.evaluate(() => localStorage.removeItem('retro.ig'));
  await page.reload();
  await until(async () => (await page.locator('#tlInner .blk').count()) === 2, 'the editor to load again', 30000);
  assert.equal(await page.locator('#ig').isVisible(), false, 'off by default');
  await page.locator('#pIg').click();
  assert.equal(await page.locator('#ig').isVisible(), true);
  assert.ok(await page.locator('#pIg').evaluate(el => el.classList.contains('on')));
  // the iPhone crops the frame's sides (shaded), and the like button sits inside the screen, on its right, below the middle
  const [st, ph, heart] = await Promise.all([page.locator('#stage').boundingBox(), page.locator('#ig .ig-phone').boundingBox(), page.locator('#ig .ig-at svg').nth(0).boundingBox()]);
  assert.ok(Math.abs((ph.x - st.x) / st.width - 0.051) < 0.004 && ph.height > st.height, 'the phone crops ~5u each side, and its screen runs past the video\'s bottom');
  const like = await page.locator('#ig .ig-at', { has: page.locator('svg') }).nth(1).boundingBox();
  assert.ok(like.x > ph.x + ph.width * 0.85 && like.x + like.width <= ph.x + ph.width, 'like button on the screen\'s right edge');
  assert.ok(like.y > st.y + st.height * 0.45, 'like button in the lower half');
  assert.ok(heart, 'icons drawn');
  assert.equal(await page.locator('#ig .ig-user b').textContent(), 'davecto');
  assert.equal(await page.locator('#ig').evaluate(el => getComputedStyle(el).pointerEvents), 'none', 'never gets in the way of dragging');
  await page.reload();                                       // remembered across reloads
  await until(async () => (await page.locator('#tlInner .blk').count()) === 2, 'the editor to load again', 30000);
  assert.equal(await page.locator('#ig').isVisible(), true, 'still on after a reload');
  await page.locator('#pIg').click();
  assert.equal(await page.locator('#ig').isVisible(), false);
  assert.equal(JSON.stringify(readCfg(dir)).includes('ig'), false, 'a view setting: nothing written to retro.json');
  await done();
});

describe('cut a beat', () => {
  test('✂ in the beat list cuts the beat: saved, marked on the timeline, playing jumps over it, undo puts it back', async () => {
    const e = await editor();
    await e.page.locator('#list .brow', { hasText: '01-hello' }).locator('.cutb').click();
    await until(() => e.beat('01-hello').cut === true, 'cut: true in retro.json');
    assert.equal(e.beat('02-second').cut, undefined, 'only that beat');
    await until(async () => (await e.page.locator('#tlInner .cutband').count()) === 1, 'the cut marked across the timeline');
    assert.ok(await e.page.locator('#tlInner .blk.cut').count() === 1, 'its block shows as cut');
    assert.match(await e.page.locator('#tc').textContent(), /runs 3\.20/, 'the video now runs 6.0 − 2.8 s');
    assert.equal(await e.page.locator('#insp [data-a="cut"].on').count(), 1, 'the inspector says so');
    // play from just before it: the playhead never lands inside 0.2–3.0, and the beat's graphics never show
    await seek(e.page, 0.05);
    const r = await e.page.evaluate(async () => {
      const v = document.querySelector('#v'), f = [...document.querySelectorAll('#stage iframe')].find(x => x.src.includes('/01-hello/'));
      v.muted = true; await v.play();
      const seen = [], t0 = performance.now();
      let shown = false;
      await new Promise(done => (function loop() { seen.push(v.currentTime); shown ||= f.style.visibility === 'visible'; performance.now() - t0 < 900 ? requestAnimationFrame(loop) : done(); })());
      v.pause();
      return { seen, shown, end: v.currentTime };
    });
    const inside = r.seen.filter(t => t > 0.25 && t < 2.95);
    assert.deepEqual(inside, [], 'never inside the cut while playing');
    assert.ok(r.end > 3.2, `played on past it (at ${r.end.toFixed(2)})`);
    assert.equal(r.shown, false, "the cut beat's graphics never showed");
    await e.page.keyboard.press('Meta+z');
    await until(() => e.beat('01-hello').cut === undefined, 'undo puts it back in');
    await until(async () => (await e.page.locator('#tlInner .cutband').count()) === 0, 'and off the timeline');
    await e.done();
  });

  test('the cut edges: snapped to the scene cut, shown as the frames either side, nudged a frame at a time', async () => {
    const e = await editor(c => { c.beats = { '02-second': { on: true, cut: true } }; });   // 3.0–5.8; the fixture has a scene cut at 3.0
    await pickBeat(e.page, '02-second');
    assert.ok(await e.page.locator('#tlInner .row-film .scene').count() >= 1, 'scene cuts marked on the filmstrip');
    const start = e.page.locator('#insp .cedge[data-e="0"]');
    assert.match(await start.locator('.how').textContent(), /scene cut/);
    assert.match(await start.locator('.num').textContent(), /frame 90\b/);
    assert.deepEqual(await start.locator('figcaption').allTextContents(), ['kept · 89', 'first cut · 90']);
    await until(() => start.locator('img').evaluateAll(ims => ims.every(i => i.complete && i.naturalWidth > 0)), 'both frames to load');
    await e.page.locator('#insp .cedge[data-e="0"] [data-a="cnudge"][data-d="1"]').click();
    await until(() => Array.isArray(e.beat('02-second').cut), 'the edges saved as set by hand');
    assert.deepEqual(e.beat('02-second').cut, [3.033, 5.8], 'one frame later');
    assert.match(await e.page.locator('#insp .cedge[data-e="0"] .how').textContent(), /by hand/);
    await e.page.locator('#insp [data-a="csnap"]').click();
    await until(() => e.beat('02-second').cut === true, 'back to following the beat');
    await e.done();
  });

  test('a beat cut by hand in retro.json opens cut, and the inspector switch puts it back', async () => {
    const e = await editor(c => { c.beats = { '02-second': { on: true, cut: true } }; });
    await until(async () => (await e.page.locator('#tlInner .cutband').count()) === 1, 'the cut on the timeline');
    await pickBeat(e.page, '02-second');
    await e.page.locator('#insp [data-a="cut"]').click();
    await until(() => e.beat('02-second').cut === undefined, 'cut removed from retro.json');
    assert.equal(await e.page.locator('#tlInner .cutband').count(), 0);
    await e.done();
  });
});

describe('zoom', () => {
  // the picture is painted into #bg (the <video> is only the decoder), so the zoom is read off the canvas
  const scale = page => page.evaluate(() => { const m = /scale\(([\d.]+)\)/.exec(document.querySelector('#bg').style.transform); return m ? +m[1] : 1; });

  test('Auto zoom: every beat on auto, the video pushes in under the graphics, one undo takes it all back', async () => {
    const e = await editor();
    await seek(e.page, 2.0);
    assert.equal(await scale(e.page), 1, 'no zoom in this project yet');
    await e.page.locator('#pZoomAll').click();
    await until(() => e.beat('01-hello').zoom?.kind === 'auto' && e.beat('02-second').zoom?.kind === 'auto', 'auto on both beats in retro.json');
    assert.equal(e.beat('01-hello').zoom.to, 1.25);
    await until(async () => (await scale(e.page)) > 1.1, 'the video zoomed in at 2.0 s');
    const s = await scale(e.page);
    // 01-hello is the opening beat (0.2–3.0): a 0.2 s pop out, then the push from 0.4 s: at 2.0 s about 100→125% × 1.6/2.6
    assert.ok(Math.abs(s - (1 + 0.25 * 1.6 / 2.6)) < 0.02, `scale ${s} at 2.0 s`);
    const frame = await e.page.evaluate(() => [...document.querySelectorAll('#stage iframe')].find(f => f.src.includes('/01-hello/')).style.transform);
    assert.ok(!/translate/.test(frame), 'the graphics are never zoomed');
    await e.page.keyboard.press('Meta+z');
    await until(() => !e.beat('01-hello').zoom && !e.beat('02-second').zoom, 'one undo to take both back');
    await until(async () => (await scale(e.page)) === 1, 'the video as shot again');
    await e.done();
  });

  test('playing, the zoom moves with the frames: one step per new frame, painted with the picture', async () => {
    const e = await editor();
    await e.page.locator('#pZoomAll').click();
    await until(() => e.beat('01-hello').zoom?.kind === 'auto', 'auto in retro.json');
    await seek(e.page, 0.6);
    const r = await e.page.evaluate(async () => {
      const v = document.querySelector('#v'), bg = document.querySelector('#bg');
      v.muted = true; await v.play();
      let frames = 0, changes = 0, last = bg.style.transform;
      const cb = () => { frames++; v.requestVideoFrameCallback(cb); }; v.requestVideoFrameCallback(cb);
      const t0 = performance.now();
      await new Promise(done => (function loop() { if (bg.style.transform !== last) { changes++; last = bg.style.transform; } performance.now() - t0 < 1200 ? requestAnimationFrame(loop) : done(); })());
      v.pause();
      const px = bg.getContext('2d').getImageData(bg.width >> 1, bg.height >> 1, 1, 1).data;
      return { frames, changes, vop: getComputedStyle(v).opacity, px: px[0] + px[1] + px[2] };
    });
    assert.ok(r.frames >= 20, `frames played: ${r.frames}`);
    assert.ok(r.changes > 10, `the push moved: ${r.changes} steps`);
    assert.ok(r.changes <= r.frames + 1, `the zoom stepped ${r.changes} times over ${r.frames} frames: it should only move with a new frame`);
    assert.equal(r.vop, '0', 'the picture comes from the canvas, not the <video>');
    assert.ok(r.px > 0, 'the canvas holds the picture');
    await e.done();
  });

  test('the Zoom card: a kind, how far, and a punch-in on a word, all saved to retro.json', async () => {
    const e = await editor();
    await e.page.locator('#insp .zseg button[data-k="pan"]').click();
    await until(() => e.beat('01-hello').zoom?.kind === 'pan', 'pan in retro.json');
    const to = e.page.locator('#insp input[data-a="zto"]');
    await to.evaluate(el => { el.value = 140; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
    await until(() => e.beat('01-hello').zoom?.to === 1.4, 'to: 1.4');
    const opt = await e.page.locator('#insp select[data-a="padd"] option').nth(1).getAttribute('value');
    await e.page.locator('#insp select[data-a="padd"]').selectOption(opt);
    await until(() => e.beat('01-hello').zoom?.punch?.length === 1, 'a punch-in');
    assert.equal(e.beat('01-hello').zoom.punch[0].t, +opt, 'on the word picked');
    assert.equal(await e.page.locator('#insp .prow').count(), 1, 'listed in the card');
    await e.page.locator('#insp .prow [data-a="pdel"]').click();
    await until(() => !e.beat('01-hello').zoom?.punch, 'removed');
    await e.done();
  });
});

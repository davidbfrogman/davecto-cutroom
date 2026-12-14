/* Rendering: overlays (HyperFrames → ProRes 4444 with alpha), the sound-effects stem, and the export
   (video + overlays + voice/SFX mix) in one ffmpeg pass. */
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import { cutTotal, keeps, outTime } from './cuts.mjs';
import { behindOf, rangeMatte } from './cutout.mjs';
import { faceAt, noGo } from './faces.mjs';
import { describe, lint, saveLint } from './lint.mjs';
import { probe } from './probe.mjs';
import { bar, run, secs } from './progress.mjs';
import { checkDeps, duration, frameRate, HF, sh } from './project.mjs';
import { mix, wav } from './synth.mjs';
import { at, ffZoom, ffZoomAt } from './zoom.mjs';

/** Render the overlay .mov for each beat that's stale. Returns { id: { front, back } }: back is only there
    for a beat with layers behind the speaker (retro.json "behind"), and front then holds the rest.
    Shows HyperFrames' own progress (compile → capturing frame n/N → encode) on one line per pass. */
export async function renderOverlays(project, ids, size = project.size) {
  const dir = project.overlayDir(size);
  mkdirSync(dir, { recursive: true });
  const jobs = ids.flatMap(id => (behindOf(project, id).length ? ['front', 'back'] : [null]).map(pass => {
    const { work, key } = project.stage(id, size, { pass }), name = pass ? `${id}~${pass}` : id;
    const mov = join(dir, `${name}.mov`), stamp = join(dir, `.${name}.key`);
    return { id, pass, name, work, key, mov, stamp, cached: existsSync(mov) && existsSync(stamp) && readFileSync(stamp, 'utf8') === key };
  }));
  const todo = jobs.filter(j => !j.cached);
  if (jobs.length) console.log(`… overlays: ${todo.length ? `${todo.length} to render` : 'all cached'}${todo.length && todo.length < jobs.length ? `, ${jobs.length - todo.length} cached` : ''}`);
  const t0 = Date.now();
  for (const [i, j] of todo.entries()) {
    const b = bar(`[${String(i + 1).padStart(String(todo.length).length)}/${todo.length}] ${j.name}`, { pipeEvery: 0 });
    b.update(0, 'starting');
    await run(process.execPath, [HF, 'render', j.work, '--format', 'mov', '-o', j.mov, '--fps', '30', '--workers', '2'], line => {
      const m = /[█░]+\s+(\d+)%\s+(.+)$/.exec(line);   // "████░░░  45%  Capturing frame 38/87 (2 workers)"
      if (m) b.update(+m[1] / 100, `${m[2].replace(/\s*\(\d+ workers?\)/, '').trim()} · ${secs(b.elapsed())}`);
    });
    writeFileSync(j.stamp, j.key);
    b.done(`  ✓ ${j.name} ${secs(b.elapsed())}`);
  }
  if (todo.length > 1) console.log(`  overlays done in ${secs((Date.now() - t0) / 1000)}`);
  const out = {};
  for (const j of jobs) (out[j.id] ||= {})[j.pass === 'back' ? 'back' : 'front'] = j.mov;
  return out;
}

/** The cues of the beats that are on and not muted, with per-beat gain applied. */
export function activeCues(project, probes) {
  const cues = [];
  for (const [id, p] of Object.entries(probes)) {
    const b = project.beat(id);
    if (!project.on(id) || b.sfx === false) continue;
    for (const c of p.cues) cues.push({ ...c, beat: id, vol: (c.vol || 0) + (b.sfxGain || 0) });
  }
  return cues.sort((a, b) => a.t - b.t);
}

export function writeSfx(project, probes, len) {
  const cues = activeCues(project, probes);
  const f = join(project.out, 'sfx.wav');
  writeFileSync(f, wav(mix(cues, len, project.cfg.sfxGain || 0)));
  writeFileSync(join(project.out, 'sfx-cues.csv'), 'time_s,sound,beat,layer\n' + cues.map(c => `${c.t.toFixed(3)},${c.s},${c.beat},${c.layer}`).join('\n') + '\n');
  return { file: f, count: cues.length };
}

/** Composite the beats that are on over the video and mix the SFX under the voice. Bottom to top: the video
    (zoomed: segs from project.zoom()), the layers that go behind the speaker, the speaker cut out of the video
    (only where something is behind them; the matte gets the same zoom), then everything else. The zoom and
    the scale to the render size are one resample, straight from the video's own size. Then the cut beats' stretches
    (cuts: [[a, b], ...] from project.cuts()) come out of the picture and the sound together, everything composited
    first, so the beats either side of a cut keep their timing to the frame. ffmpeg reports how far through the
    video it is (-progress), shown as a bar with time left. */
export async function exportVideo(project, probes, movs, { video = project.video, size = project.size, sfx = true, draft = false, zoom = [], cuts = [] } = {}) {
  const [W, H] = size, ids = Object.keys(movs).filter(id => project.on(id));
  const len = duration(video), outLen = len - cutTotal(cuts);
  const s = sfx ? writeSfx(project, probes, len) : null;
  const backs = ids.filter(id => movs[id].back);
  const mattes = [];
  for (const id of backs) mattes.push(await rangeMatte(video, project.out, probes[id].start, probes[id].end, size));
  const inputs = ['-i', video], chain = [], add = (file, at) => { inputs.push('-itsoffset', at.toFixed(3), '-i', file); return inputs.filter(x => x === '-i').length - 1; };
  let cur = 'base', n = 0;
  const over = top => {                                // lay a label or an input (its number) over what's there so far
    n++;
    if (typeof top === 'number') { chain.push(`[${top}:v]format=yuva444p[t${n}]`); top = `t${n}`; }
    chain.push(`[${cur}][${top}]overlay=eof_action=pass:format=auto[v${n}]`); cur = `v${n}`;
  };
  chain.push(`[0:v]${ffZoom(zoom, { w: W, h: H, fps: zoom.length ? frameRate(video) : 30 })},setsar=1,format=yuv420p${backs.length ? ',split=2[base][pic]' : '[base]'}`);
  for (const id of backs) over(add(movs[id].back, probes[id].start));
  if (backs.length) {                                  // the speaker, cut out, over the layers behind them
    chain.push(`color=c=black:s=${W}x${H}:r=30:d=${len.toFixed(3)},format=yuv444p[m0]`);
    mattes.forEach((m, i) => {
      const k = add(m.file, m.start);
      chain.push(`[${k}:v]format=yuv444p[mi${i}]`, `[m${i}][mi${i}]overlay=eof_action=pass:format=yuv444[m${i + 1}]`);
    });
    chain.push(`[m${mattes.length}]${zoom.length ? `${ffZoom(zoom, { w: W, h: H, fps: 30 })},` : ''}format=gray[mat]`, `[pic][mat]alphamerge[me]`);
    over('me');
  }
  for (const id of ids) over(add(movs[id].front, probes[id].start));
  const nIn = inputs.filter(x => x === '-i').length;
  let vl = 'vout', al = null;                          // the last video / audio labels (null = the video's own audio)
  if (s) {
    inputs.push('-i', s.file);
    chain.push(`[0:a]aresample=48000[voice]`, `[voice][${nIn}:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]`);
    al = 'aout';
  }
  if (cuts.length) {                                   // keep the stretches between the cuts and join them, picture and sound
    const ks = keeps(cuts, len), fps = frameRate(video), half = 0.5 / fps, n = ks.length, F = 0.008;
    // cuts are on whole frames: the picture is trimmed half a frame early (between two frames, so rounding never
    // drops or doubles one), the sound exactly there, so each piece's picture and sound are the same length
    const at = t => (t <= 0 ? 0 : t >= len ? len + 1 : t - half).toFixed(4), as = t => (t >= len ? len + 1 : t).toFixed(4);
    chain.push(`[${cur}]format=yuv420p,split=${n}${ks.map((_, i) => `[vk${i}]`).join('')}`);
    chain.push(`${al ? `[${al}]` : '[0:a]aresample=48000,'}asplit=${n}${ks.map((_, i) => `[ak${i}]`).join('')}`);
    ks.forEach(([a, b], i) => {
      chain.push(`[vk${i}]trim=start=${at(a)}:end=${at(b)},setpts=PTS-STARTPTS[vc${i}]`);
      const d = b - a, fades = [i > 0 && `afade=t=in:d=${F}`, i < n - 1 && `afade=t=out:st=${Math.max(0, d - F).toFixed(4)}:d=${F}`].filter(Boolean);   // no click at a join
      chain.push(`[ak${i}]atrim=start=${as(a)}:end=${as(b)},asetpts=PTS-STARTPTS${fades.map(f => `,${f}`).join('')}[ac${i}]`);
    });
    chain.push(`${ks.map((_, i) => `[vc${i}][ac${i}]`).join('')}concat=n=${n}:v=1:a=1[vcut][acut]`);
    vl = 'vcut'; al = 'acut';
  } else chain.push(`[${cur}]format=yuv420p[vout]`);
  const amap = ['-map', al ? `[${al}]` : '0:a'];
  const name = basename(video, extname(video));
  const out = join(project.out, `${name}-retro${draft ? '-draft' : ''}.mp4`);
  const enc = draft ? ['-crf', '24', '-preset', 'veryfast'] : ['-crf', '18', '-preset', 'medium'];
  console.log(`… export ${W}x${H}${draft ? ' draft' : ''}, ${ids.length} overlays${backs.length ? ` (${backs.length} behind you)` : ''}${s ? `, ${s.count} sound cues` : ''}${zoom.length ? ', zoomed' : ''}${cuts.length ? `, ${cutTotal(cuts).toFixed(2)} s cut (runs ${outLen.toFixed(2)} s)` : ''} → ${basename(out)}`);
  const b = bar('export', { pipeEvery: 10 });
  let speed = '';
  b.update(0, 'starting');
  await run('ffmpeg', ['-v', 'error', '-nostats', '-progress', 'pipe:1', '-y', ...inputs, '-filter_complex', chain.join(';'), '-map', `[${vl}]`, ...amap,
    '-c:v', 'libx264', ...enc, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', out], line => {
    const sp = /^speed=\s*([\d.]+x)/.exec(line);
    if (sp) speed = sp[1];
    const m = /^out_time_us=(\d+)/.exec(line);
    if (!m) return;
    const done = Math.min(outLen, +m[1] / 1e6), frac = done / outLen, el = b.elapsed();
    const left = frac > 0.03 ? ` · ~${secs(el / frac - el)} left` : '';
    b.update(frac, `${done.toFixed(1)} / ${outLen.toFixed(1)}s of video${speed ? ` · ${speed}` : ''}${left}`);
  });
  b.done(`  ✓ export ${secs(b.elapsed())}`);
  writeFileSync(join(project.out, 'placements.csv'), 'beat,start_s,end_s,start_tc,file\n' + ids.map(id => {   // where each beat lands in the export (after any cuts)
    const p = { start: outTime(probes[id].start, cuts), end: outTime(probes[id].end, cuts) }, f = Math.round(p.start * 30), tc = `00:00:${String(Math.floor(f / 30)).padStart(2, '0')}:${String(f % 30).padStart(2, '0')}`;
    return `${id},${p.start.toFixed(3)},${p.end.toFixed(3)},${tc},${basename(project.overlayDir(size))}/${basename(movs[id].front)}`;
  }).join('\n') + '\n');
  return out;
}

/** A contact sheet: items [{ id, probe, mov: { front, back }, matte, t }] (any beats), up to `cols` across.
    A beat with layers behind the speaker needs its matte ({ file, start } from rangeMatte) to show them
    the way the export does. zoom: the zoom segments; faces: as they show (project.screenFaces). → out/<name>.jpg */
export function sheet(project, items, name, { zones = true, faces, cols = 5, zoom = [] } = {}) {
  const [W, H] = project.size, U = W / 100, tmp = mkdtempSync(join(tmpdir(), 'retro-frames-'));
  try {
    items.forEach(({ probe, mov, matte, t }, i) => {
      const rel = Math.max(0, t - probe.start - 0.2), src = probe.start + rel;
      const f = zones && faceAt(faces, t), z = f && noGo(f);
      const box = z ? `,drawbox=x=${(z[0] * U) | 0}:y=${(z[1] * U) | 0}:w=${(z[2] * U) | 0}:h=${(z[3] * U) | 0}:color=red@0.9:t=6` : '';
      const ins = ['-ss', String(src), '-i', project.video, '-ss', String(rel), '-i', mov.front];
      const zt = at(zoom, t), zv = ffZoomAt(zt, { w: W, h: H }), zm = zt.S === 1 && !zt.X && !zt.Y ? '' : `,${zv}`;
      let g = `[0:v]${zv}[a]`;
      if (mov.back && matte) {
        ins.push('-ss', String(rel), '-i', mov.back, '-ss', String(Math.max(0, src - matte.start)), '-i', matte.file);
        g = `[0:v]${zv},split=2[s][p];[s][2:v]overlay[b];[3:v]format=gray${zm}[m];[p][m]alphamerge[me];[b][me]overlay[a]`;
      }
      sh('ffmpeg', ['-v', 'error', '-y', ...ins, '-filter_complex',
        `${g};[a][1:v]overlay,select='gte(t\\,0.2)'${box},scale=432:768`, '-frames:v', '1', join(tmp, `${String(i).padStart(3, '0')}.png`)]);
    });
    const out = join(project.out, `${name}.jpg`), c = Math.min(cols, items.length), r = Math.ceil(items.length / c);
    sh('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', join(tmp, '*.png'), '-vf', `tile=${c}x${r}:color=0x1E1E1E`, '-frames:v', '1', out]);
    return out;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

/** Where finished videos are kept safe: out/ is gitignored and goes when the folder does (a Conductor
    workspace archived, a project trashed), so every final render is copied here too. */
export const FINALS = process.env.RETRO_FINALS || join(homedir(), 'finals');

/** Copy a final export to FINALS as <project folder>.mp4 (the folder name, so two projects on one video don't
    collide), replacing the last final of that project. Written to a temp name first: never half a file. */
export function keepFinal(project, file) {
  mkdirSync(FINALS, { recursive: true });
  const to = join(FINALS, `${basename(project.dir)}.mp4`), tmp = `${to}.part`;
  copyFileSync(file, tmp); renameSync(tmp, to);
  return to;
}

/** Keep the source video (the one the project was made from) in FINALS too, under its own name, so the plain cut
    and the retro cut sit side by side. Copied when it's missing; replaced only when the source is newer (a re-cut),
    so a different file the user keeps under that name is never overwritten. Same size and not newer: left alone
    (no 150 MB copy per render). Returns the path, or null when it was left alone. */
export function keepSource(project, video = project.video) {
  mkdirSync(FINALS, { recursive: true });
  const to = join(FINALS, basename(video)), src = statSync(video);
  if (existsSync(to)) {
    const have = statSync(to);
    if (src.mtimeMs <= have.mtimeMs) return null;
  }
  const tmp = `${to}.part`;
  copyFileSync(video, tmp); renameSync(tmp, to);
  return to;
}

/** The whole render, as `retro render` and the Studio run it: check (lint, printed), overlays (cached), export.
    ids: beats to include (default: all that are on). Returns the export's path. A final of the whole video
    (no --draft, --no-sfx, beat subset, --video or --size) is also copied to FINALS, with the source video
    beside it (keepSource). */
export async function renderProject(project, { ids, draft = false, sfx = true, video = project.video, size = project.size } = {}) {
  checkDeps();
  const allOn = project.beatIds().filter(id => project.on(id));
  ids = (ids || allOn).filter(id => project.on(id));
  const whole = !draft && sfx && ids.length === allOn.length && video === project.video && size[0] === project.size[0] && size[1] === project.size[1];
  const off = project.beatIds().filter(id => !project.on(id) && !project.isCut(id)), cut = project.beatIds().filter(id => project.isCut(id));
  if (off.length) console.log(`off: ${off.join(', ')}`);
  if (cut.length) console.log(`cut from the video: ${cut.join(', ')}`);
  const t0 = Date.now();
  process.stdout.write(`… checking ${ids.length} beats (timing, placement, sounds) `);
  const pr = await probe(project, ids, size);
  const all = await probe(project, project.beatIds()), zp = project.zoom(all);   // every beat's window, on or off: zooms don't switch off with the graphics
  const issues = lint(project, pr, project.screenFaces(all));
  if (size === project.size) saveLint(project, issues, pr, ids.length === project.beatIds().filter(id => project.on(id)).length);
  console.log(issues.length ? `${issues.length} placement note(s):` : 'ok');
  issues.forEach(i => console.log(`! ${describe(i)}`));
  const movs = await renderOverlays(project, ids, size);
  const out = await exportVideo(project, pr, movs, { video, size, sfx, draft, zoom: zp.segs, cuts: project.cuts(all, frameRate(video)) });
  console.log(`→ ${out}`);
  if (whole) {
    console.log(`  kept safe → ${keepFinal(project, out)}`);
    const src = keepSource(project);
    if (src) console.log(`  source kept → ${src}`);
  }
  console.log(`  done in ${secs((Date.now() - t0) / 1000)}`);
  return out;
}

/** One frame per beat (that's on), `at` of the way into each, in one sheet → out/check-all.jpg. */
export async function framesAll(project, { at = 0.85, zones = true } = {}) {
  const ids = project.beatIds().filter(id => project.on(id));
  if (!ids.length) throw new Error('No beats to show yet');
  const pr = await probe(project, ids), movs = await renderOverlays(project, ids), all = await probe(project, project.beatIds());
  const mattes = {};
  for (const id of ids) if (movs[id].back) mattes[id] = await rangeMatte(project.video, project.out, pr[id].start, pr[id].end, project.size);
  const items = ids.map(id => ({ id, t: +(pr[id].start + (pr[id].end - pr[id].start) * at).toFixed(2) }));
  return sheet(project, items.map(i => ({ ...i, probe: pr[i.id], mov: movs[i.id], matte: mattes[i.id] })), 'check-all', { faces: project.screenFaces(all), zones, zoom: project.zoom(all).segs });
}

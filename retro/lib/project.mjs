/* A retro project: one folder per video.
     retro.json    which video, render size, and per-beat switches (on/off, cut, moves, sizes, sound)
     words.json    transcript word timings (retro new / retro words --redo)
     faces.json    face boxes and scene cuts (retro faces), where they are in the video; screenFaces() moves
                   them by the zoom to where they show
     beats/NN-name/index.html   one bespoke HyperFrames composition per beat
     out/          overlays, sfx stem, the export, check frames, caches */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cutRanges } from './cuts.mjs';
import { plan as zoomPlan, zoomFaces } from './zoom.mjs';

export const RETRO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const KIT = join(RETRO, 'kit'), BRAND = join(RETRO, 'brand');
const DATA = join(homedir(), 'Library', 'Application Support', 'Cutroom');
export const HF = join(DATA, 'node_modules', 'hyperframes', 'bin', 'hyperframes.mjs');
export const GSAP = join(DATA, 'node_modules', 'gsap', 'dist', 'gsap.min.js');
export const PYTHON = join(DATA, 'venv', 'bin', 'python');
export const SCALE = [0.25, 3];   // how small and how big an animation can be sized (retro.json "scale"; 1 = as written)
export const playwright = () => createRequire(join(DATA, 'node_modules', 'x.js'))('playwright');
export const checkDeps = () => {
  const miss = [[HF, 'HyperFrames'], [GSAP, 'GSAP'], [PYTHON, 'the whisper venv']].filter(([p]) => !existsSync(p)).map(([, n]) => n);
  if (miss.length) throw new Error(`Missing ${miss.join(', ')} in ${DATA}. Run Cutroom's setup once (node setup.mjs in the Cutroom folder).`);
};

export const sh = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
  if (r.status !== 0) throw new Error(`${basename(cmd)} failed:\n${(r.stderr || r.stdout || '').split('\n').slice(-25).join('\n')}`);
  return r.stdout;
};
export const duration = f => Number(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).trim());
/** The video's frame rate (frames a second; 30 if ffprobe can't tell). */
export function frameRate(f) {
  const [a, b = 1] = sh('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate', '-of', 'csv=p=0', f]).trim().split('/').map(Number);
  return a > 0 && b > 0 ? a / b : 30;
}

/** Find the project folder: -p <dir>, else the nearest folder up from cwd with a retro.json. */
export function findProject(arg) {
  let d = resolve(arg || process.cwd());
  if (arg) { if (!existsSync(join(d, 'retro.json'))) throw new Error(`No retro.json in ${d}`); return d; }
  for (; ; d = dirname(d)) {
    if (existsSync(join(d, 'retro.json'))) return d;
    if (d === dirname(d)) throw new Error('Not in a retro project (no retro.json here or above). Use -p <dir> or `retro new <video>`.');
  }
}

export class Project {
  constructor(dir) {
    this.dir = dir;
    this.file = join(dir, 'retro.json');
    this.cfg = JSON.parse(readFileSync(this.file, 'utf8'));
    this.cfg.beats ||= {};
    for (const b of this.beatIds()) this.cfg.beats[b] ||= { on: true };
    this.out = join(dir, 'out');
    mkdirSync(this.out, { recursive: true });
  }
  /** Written to a temp file and renamed over retro.json, so a reader (the CLI, the Studio, Claude) never sees it half-written. */
  save() { const tmp = `${this.file}.${process.pid}.tmp`; writeFileSync(tmp, JSON.stringify(this.cfg, null, 2) + '\n'); renameSync(tmp, this.file); }
  get video() { return resolve(this.dir, this.cfg.video); }
  /** The video's length: nothing plays past it (the kit cuts beats and sounds there). */
  get length() { return (this._len ??= Math.round(duration(this.video) * 1000) / 1000); }
  get size() { return (this.cfg.size || '1440x2560').split('x').map(Number); }
  beatIds() {
    const d = join(this.dir, 'beats');
    return existsSync(d) ? readdirSync(d).filter(b => existsSync(join(d, b, 'index.html'))).sort() : [];
  }
  /** Beat ids matching prefixes ("06", "06-framework"); all beats when none given. */
  match(prefixes = []) {
    const all = this.beatIds();
    if (!prefixes.length) return all;
    const hit = all.filter(b => prefixes.some(p => b.startsWith(p)));
    const miss = prefixes.filter(p => !all.some(b => b.startsWith(p)));
    if (miss.length) throw new Error(`No beat matches ${miss.join(', ')} (beats: ${all.join(' ')})`);
    return hit;
  }
  beat(id) { return (this.cfg.beats[id] ||= { on: true }); }
  /** Shows: switched on and not cut. A beat that's off keeps its video; a cut beat takes its video out too. */
  on(id) { const b = this.beat(id); return b.on !== false && !b.cut; }
  isCut(id) { return !!this.beat(id).cut; }
  /** The stretches of video the cut beats take out (lib/cuts.mjs), from their probes (start/end as shown), snapped
      to the scene cuts in faces.json unless the user set the edges ("cut": [a, b]). */
  cuts(probes, fps = 30) {
    return cutRanges(this.cutSpans(probes), { len: this.length, fps, scenes: this.faces()?.cuts || [] });
  }
  cutSpans(probes) { return this.beatIds().filter(id => this.isCut(id) && probes[id]).map(id => ({ id, start: probes[id].start, end: probes[id].end, cut: this.beat(id).cut })); }
  words() { const f = join(this.dir, 'words.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : []; }
  faces() { const f = join(this.dir, 'faces.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; }
  /** Where each beat shows ({ id: { start, end } }) as the probe last saw it (out/.probe), for when there's no
      fresh probe at hand (retro zones, retro beat's notes). */
  windows() {
    const d = join(this.out, '.probe'), out = {};
    for (const id of this.beatIds()) { try { const x = JSON.parse(readFileSync(join(d, `${id}.json`), 'utf8')); out[id] = { start: x.start, end: x.end }; } catch {} }
    return out;
  }
  /** The zooms (lib/zoom.mjs): { resolved, segs }. probes: { id: { start, end } } for every beat, on or off
      (a beat switched off hides its graphics, not its zoom). */
  zoom(probes = this.windows()) {
    const beats = this.beatIds().filter(id => probes[id]).map(id => ({ id, start: probes[id].start, end: probes[id].end, zoom: this.beat(id).zoom }));
    return zoomPlan(beats, this.faces(), { dflt: this.cfg.zoom ?? null });
  }
  /** faces.json as the faces show on screen, after the zoom: what the lint, zones and contact sheets use. */
  screenFaces(probes) { const f = this.faces(); return f && zoomFaces(f, this.zoom(probes).segs); }

  /** Write a beat's render folder (index.html with size + RETRO injected, kit, brand scripts, fonts).
      Returns { work, key }: key changes whenever anything that affects its pixels changes.
      live: for the preview, which applies moves and sizes itself (own folder, none baked in).
      pass: 'front' | 'back' for a beat with layers behind the speaker: the render draws those layers
      (back) and the rest (front) as two overlays, with the speaker cut out between them. */
  stage(id, [W, H] = this.size, { live = false, pass = null } = {}) {
    const bdir = join(this.dir, 'beats', id), src = readFileSync(join(bdir, 'index.html'), 'utf8');
    const files = beatFiles(bdir);   // the beat's own assets (screenshots, logos): copied next to its index.html
    const move = live ? {} : this.beat(id).move || {}, scale = live ? {} : this.beat(id).scale || {};
    const inject = { beat: id, words: this.words(), move, ...(Object.keys(scale).length ? { scale } : {}), time: this.beat(id).time || null, ltime: this.beat(id).ltime || null, hide: this.beat(id).hide || [], sounds: this.beat(id).sounds || null, videoEnd: this.length };   // timing applies live too
    if (pass) Object.assign(inject, { pass, behind: this.beat(id).behind || [] });
    const kit = ['retro.css', 'retro.js', 'ships.js'].map(f => readFileSync(join(KIT, f), 'utf8'));
    const brandJs = ['retro-os.js', 'retro-os-critters.js', 'retro-os-starships.js'].map(f => readFileSync(join(BRAND, 'assets', 'js', f), 'utf8'));
    const hash = createHash('sha1').update(src).update(kit.join('')).update(brandJs.join('')).update(JSON.stringify(inject)).update(`${W}x${H}`);
    for (const f of files) hash.update(f).update(readFileSync(join(bdir, f)));
    const key = hash.digest('hex').slice(0, 12);
    const work = join(this.out, live ? '.live' : '.work', pass ? `${id}~${pass}` : id);
    if (existsSync(join(work, '.key')) && readFileSync(join(work, '.key'), 'utf8') === key) return { work, key };
    rmSync(work, { recursive: true, force: true });
    mkdirSync(join(work, 'assets', 'fonts'), { recursive: true });
    let html = src
      .replace(/data-width="\d+"/g, `data-width="${W}"`).replace(/data-height="\d+"/g, `data-height="${H}"`)
      .replace(/(<meta name="viewport" content=")[^"]*"/, `$1width=${W}, height=${H}"`)
      .replace('</head>', `<style>:root{--cr-w:${W}px;--cr-h:${H}px}html,body{width:${W}px;height:${H}px}</style></head>`);
    const tag = `<script>window.RETRO=${JSON.stringify(inject).replace(/</g, '\\u003c')}</script>`;
    html = html.includes('<script src="retro.js"></script>') ? html.replace('<script src="retro.js"></script>', `${tag}\n  <script src="retro.js"></script>`) : html.replace('</head>', `${tag}</head>`);
    writeFileSync(join(work, 'index.html'), html);
    writeFileSync(join(work, 'retro.css'), kit[0]);
    writeFileSync(join(work, 'retro.js'), kit[1]);
    writeFileSync(join(work, 'ships.js'), brandJs.join('\n;\n') + '\n;\n' + kit[2]);
    cpSync(GSAP, join(work, 'gsap.min.js'));
    for (const f of ['vt323', 'inter-tight', 'jetbrains-mono']) cpSync(join(BRAND, 'assets', 'fonts', `${f}.woff2`), join(work, 'assets', 'fonts', `${f}.woff2`));
    for (const f of files) { mkdirSync(dirname(join(work, f)), { recursive: true }); cpSync(join(bdir, f), join(work, f)); }
    writeFileSync(join(work, '.key'), key);
    return { work, key };
  }
  overlayDir([W, H] = this.size) {
    const [w0, h0] = this.size;
    return join(this.out, W === w0 && H === h0 ? 'overlays' : `overlays-${W}x${H}`);
  }
}

/** Files in a beat's folder other than its index.html (relative paths, sorted; dotfiles skipped). */
function beatFiles(dir, sub = '') {
  return readdirSync(join(dir, sub), { withFileTypes: true }).filter(e => !e.name.startsWith('.')).flatMap(e => {
    const rel = sub ? `${sub}/${e.name}` : e.name;
    return e.isDirectory() ? beatFiles(dir, rel) : rel === 'index.html' ? [] : [rel];
  }).sort();
}

/** Transcribe the video into words.json (faster-whisper small.en) if it's missing, or always with redo. */
export function transcribe(project, redo = false) {
  if (!redo && existsSync(join(project.dir, 'words.json'))) return null;
  return sh(PYTHON, [join(RETRO, 'lib', 'words.py'), project.video, join(project.dir, 'words.json')]).trim();
}

/** Create a project folder for a video. */
export function createProject(video, dir) {
  const v = resolve(video);
  if (!existsSync(v)) throw new Error(`No such video: ${v}`);
  dir = resolve(dir || join(dirname(v), `${basename(v, extname(v))}-retro`));
  if (existsSync(join(dir, 'retro.json'))) throw new Error(`${dir} already has a retro.json`);
  mkdirSync(join(dir, 'beats'), { recursive: true });
  const rel = v.startsWith(dir) ? v.slice(dir.length + 1) : relativePath(dir, v);
  writeFileSync(join(dir, 'retro.json'), JSON.stringify({ video: rel, size: '1440x2560', sfxGain: 0, zoom: 'auto', beats: {} }, null, 2) + '\n');
  return dir;
}
function relativePath(from, to) {
  const a = from.split('/'), b = to.split('/');
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return [...a.slice(i).map(() => '..'), ...b.slice(i)].join('/');
}

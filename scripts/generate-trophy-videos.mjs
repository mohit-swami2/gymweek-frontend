/**
 * Renders one short unlock video per trophy into src/modules/gamification/videos.
 * The videos are committed, so this is only needed after changing the artwork.
 *
 *   npm install --prefix /tmp/gwv mp4-muxer@5 @fontsource/barlow @fontsource/barlow-condensed
 *   node scripts/generate-trophy-videos.mjs [trophy-key ...]
 *
 * Needs Google Chrome (override with CHROME_PATH). Set TOOLS_DIR if installed elsewhere.
 * PREVIEW=1 writes contact sheets of sample frames to TOOLS_DIR instead of videos.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TROPHY_CATALOG } from '../src/modules/gamification/trophyCatalog.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const mod = path.join(here, '../src/modules/gamification');
const tools = process.env.TOOLS_DIR || '/tmp/gwv';
const deps = path.join(tools, 'node_modules');
const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const preview = Boolean(process.env.PREVIEW);
const outDir = preview ? tools : path.join(mod, 'videos');

const files = {
  '/scene.js': [path.join(here, 'trophy-video-scene.js'), 'text/javascript'],
  '/designs.js': [path.join(mod, 'trophyDesigns.js'), 'text/javascript'],
  '/muxer.js': [path.join(deps, 'mp4-muxer/build/mp4-muxer.mjs'), 'text/javascript'],
  '/display.woff2': [path.join(deps, '@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2'), 'font/woff2'],
  '/body.woff2': [path.join(deps, '@fontsource/barlow/files/barlow-latin-600-normal.woff2'), 'font/woff2'],
};
for (const [file] of Object.values(files)) if (!fs.existsSync(file)) throw new Error(`Missing ${file}`);
fs.mkdirSync(outDir, { recursive: true });

const only = process.argv.slice(2);
const list = TROPHY_CATALOG.filter((t) => !only.length || only.includes(t.key));

const page = `<!doctype html><script type="module">
import { createScene, W, H, DURATION } from '/scene.js';
import { Muxer, ArrayBufferTarget } from '/muxer.js';
const post = (url, body) => fetch(url, { method: 'POST', body });
try {
  for (const [family, url, weight] of [['Display', '/display.woff2', '800'], ['Body', '/body.woff2', '600']]) {
    document.fonts.add(await new FontFace(family, 'url(' + url + ')', { weight }).load());
  }
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = canvas.getContext('2d', { alpha: false });
  for (const trophy of ${JSON.stringify(list)}) {
    const draw = createScene(trophy);
    if (${preview}) {
      const times = [0.4, 1.05, 1.45, 1.8, 2.5, 4.9];
      const sheet = Object.assign(document.createElement('canvas'), { width: 1080, height: 720 });
      const s = sheet.getContext('2d');
      times.forEach((t, i) => { draw(ctx, t); s.drawImage(canvas, (i % 3) * 360, Math.floor(i / 3) * 360, 360, 360); });
      await post('/out/' + trophy.key + '.jpg', await new Promise((r) => sheet.toBlob(r, 'image/jpeg', 0.85)));
      continue;
    }
    const fps = 30;
    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: fps }, fastStart: 'in-memory' });
    let failure;
    const encoder = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => { failure = e; } });
    encoder.configure({ codec: 'avc1.64001f', width: W, height: H, bitrate: 1100000, framerate: fps, avc: { format: 'avc' } });
    for (let i = 0; i < DURATION * fps; i += 1) {
      draw(ctx, i / fps);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: i % 60 === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 5));
      if (failure) throw failure;
    }
    await encoder.flush();
    muxer.finalize();
    await post('/out/' + trophy.key + '.mp4', muxer.target.buffer);
  }
  await post('/done', '');
} catch (e) { await post('/fail', String(e.stack || e)); }
</script>`;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gwv-'));
let chrome;
const finish = (code) => {
  chrome?.kill();
  setTimeout(() => { fs.rmSync(profile, { recursive: true, force: true }); process.exit(code); }, 500);
};
const server = http.createServer((req, res) => {
  if (req.method === 'GET') {
    if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page); return; }
    const f = files[req.url];
    if (!f) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': f[1] }).end(fs.readFileSync(f[0]));
    return;
  }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks);
    res.end('ok');
    if (req.url.startsWith('/out/')) {
      const name = path.basename(req.url);
      fs.writeFileSync(path.join(outDir, name), body);
      console.log(name, `${Math.round(body.length / 1024)} KB`);
    } else if (req.url === '/done') finish(0);
    else { console.error(String(body)); finish(1); }
  });
});
server.listen(0, '127.0.0.1', () => {
  chrome = spawn(chromePath, ['--headless=new', '--no-first-run', `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
});
setTimeout(() => { console.error('Timed out'); finish(1); }, 600000);

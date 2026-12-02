// Renderização da Retrospectiva 2026
//   node render/render.mjs storyboard            → output/storyboard/*.png + storyboard.pdf
//   node render/render.mjs video [--workers 3]   → output/frames chunks → retrospectiva_2026_1080p.mp4
//   node render/render.mjs frame <segundos>      → output/frame.png (conferência)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'output');
const FPS = 30;
const mode = process.argv[2] || 'storyboard';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const PAGE = arg('--page', 'index.html');
const W = +arg('--w', 1920), H = +arg('--h', 1080);

async function open(browser) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await page.goto(url.pathToFileURL(path.join(ROOT, PAGE)).href + '?render=1');
  await page.evaluate(() => window.RETRO.ready());
  return page;
}
const shot = async (page, T, opts = {}) => {
  await page.evaluate(t => window.RETRO.seek(t), T);
  return page.screenshot({ type: opts.type || 'png', quality: opts.quality, clip: { x: 0, y: 0, width: W, height: H } });
};

const browser = await chromium.launch();
fs.mkdirSync(OUT, { recursive: true });

if (mode === 'frame') {
  const page = await open(browser);
  fs.writeFileSync(path.join(OUT, 'frame.png'), await shot(page, parseFloat(process.argv[3] || 0)));
}

if (mode === 'storyboard') {
  const page = await open(browser);
  const { TL, TOTAL } = await page.evaluate(() => window.RETRO);
  const dir = path.join(OUT, 'storyboard'); fs.mkdirSync(dir, { recursive: true });
  const rows = [];
  for (const s of TL) {
    const t = s.start + s.sb;                 // quadro representativo da cena (data-sb)
    const f = `${String(s.i + 1).padStart(2, '0')}_${s.id}.jpg`;
    fs.writeFileSync(path.join(dir, f), await shot(page, t, { type: 'jpeg', quality: 88 }));
    rows.push({ ...s, f });
    console.log(f);
  }
  const tc = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font-family: Inter, Arial, sans-serif; color: #00335A; margin: 0; }
    h1 { font-size: 22pt; margin: 0 0 2mm; } .meta { font-size: 10pt; color: #61889B; margin-bottom: 6mm; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm 8mm; }
    .it { break-inside: avoid; } .it img { width: 100%; display: block; border: 1px solid #ccd; }
    .cap { font-size: 9.5pt; margin-top: 1.5mm; display: flex; justify-content: space-between; }
    .cap b { font-size: 10.5pt; }
  </style><body>
  <h1>Retrospectiva 2026 · LCP/LCE Ubu — Storyboard</h1>
  <div class="meta">${TL.length} cenas · duração total ${tc(TOTAL)} (${TOTAL.toFixed(1)} s) · 1920×1080 · 30 fps · transições em fusão de 0,5 s</div>
  <div class="grid">${rows.map(r => `<div class="it"><img src="${r.f}"><div class="cap"><span><b>${r.i + 1}. ${r.name}</b></span><span>${tc(r.start)}–${tc(r.start + r.dur)} · ${r.dur.toFixed(1).replace('.', ',')} s</span></div></div>`).join('')}</div>
  </body></html>`;
  fs.writeFileSync(path.join(dir, 'storyboard.html'), html);
  const p2 = await browser.newPage();
  await p2.goto(url.pathToFileURL(path.join(dir, 'storyboard.html')).href);
  await p2.pdf({ path: path.join(OUT, 'storyboard.pdf'), format: 'A4', landscape: true, printBackground: true });
  console.log('TOTAL', TOTAL.toFixed(2), 's');
}

if (mode === 'video') {
  const workers = +arg('--workers', 3);
  const name = arg('--name', 'retrospectiva_2026_1080p');
  const probe = await open(browser);
  const { TOTAL } = await probe.evaluate(() => window.RETRO);
  await probe.close();
  const N = Math.round(TOTAL * FPS);
  const per = Math.ceil(N / workers);
  const tmp = path.join(OUT, 'tmp'); fs.mkdirSync(tmp, { recursive: true });
  const t0 = Date.now();
  await Promise.all([...Array(workers).keys()].map(async w => {
    const a = w * per, b = Math.min(N, a + per);
    const page = await open(browser);
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
      path.join(tmp, `part${w}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let k = a; k < b; k++) {
      const buf = await shot(page, k / FPS, { type: 'jpeg', quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (k % 150 === 0) console.log(`w${w} ${k - a}/${b - a}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }));
  fs.writeFileSync(path.join(tmp, 'list.txt'), [...Array(workers).keys()].map(w => `file 'part${w}.mp4'`).join('\n'));
  await new Promise(r => spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'),
    '-c', 'copy', path.join(OUT, `${name}_sem_audio.mp4`)], { stdio: 'inherit' }).on('close', r));
  console.log('vídeo sem áudio pronto', ((Date.now() - t0) / 1000).toFixed(0), 's');
}
await browser.close();

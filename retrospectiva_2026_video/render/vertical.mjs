// Versão 9:16 (1080×1920) para WhatsApp/Status.
// Moldura vertical na identidade Samarco: título da cena em letras grandes no alto,
// vídeo 16:9 no centro e assinatura do laboratório embaixo.
//   node render/vertical.mjs   (requer output/retrospectiva_2026_1080p.mp4 e output/timeline.json)
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'output');
const TL = JSON.parse(fs.readFileSync(path.join(OUT, 'timeline.json'), 'utf8'));
const XF = 0.5;
const asset = p => url.pathToFileURL(path.join(ROOT, p)).href;

// títulos das cenas escuras (sem data-title)
const SPECIAL = {
  s01: ['Retrospectiva 2026', 'Inovação, segurança, qualidade e pessoas'], c01: ['Capítulo 01', 'Inovação e PD&I'], c02: ['Capítulo 02', 'Saúde e segurança'],
  c03: ['Capítulo 03', 'Equipamentos e infraestrutura'], c04: ['Capítulo 04', 'Qualidade e conhecimento'],
  c05: ['Capítulo 05', 'Pessoas'], s30: ['Retrospectiva 2026', 'Desafios 2027'], s31: ['Retrospectiva 2026', 'Obrigado, equipe!'],
};
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const html = (tag, title) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: I; src: url("${asset('assets/fonts/Inter-Regular.otf')}"); font-weight: 400; }
@font-face { font-family: I; src: url("${asset('assets/fonts/Inter-Bold.otf')}"); font-weight: 700; }
@font-face { font-family: I; src: url("${asset('assets/fonts/Inter-ExtraBold.otf')}"); font-weight: 800; }
body { margin: 0; width: 1080px; height: 1920px; background: #00335A; font-family: I, sans-serif; color: #fff; position: relative; overflow: hidden; }
.logo { position: absolute; top: 110px; left: 0; right: 0; text-align: center; }
.logo img { height: 62px; }
.top { position: absolute; left: 80px; right: 80px; top: 250px; height: 380px; display: flex; flex-direction: column; justify-content: flex-end; }
.tag { font-size: 34px; font-weight: 700; letter-spacing: .14em; color: #59C6F2; text-transform: uppercase; }
.title { font-size: 70px; line-height: 1.08; font-weight: 800; text-transform: uppercase; margin-top: 16px; }
.acc { width: 120px; height: 8px; background: #FFC000; margin-top: 30px; }
.bot { position: absolute; left: 80px; right: 80px; top: 1350px; }
.retro { font-size: 34px; font-weight: 700; letter-spacing: .5em; color: #FFC000; }
.y { font-size: 150px; font-weight: 800; line-height: 1; margin-top: 10px; }
.lab { font-size: 38px; line-height: 1.25; margin-top: 24px; color: #B5BEC4; }
</style></head><body>
<div class="logo"><img src="${asset('assets/logo_samarco_branco.png')}"></div>
<div class="top"><div class="tag">${esc(tag)}</div><div class="title">${esc(title)}</div><div class="acc"></div></div>
<div class="bot"><div class="retro">RETROSPECTIVA</div><div class="y">2026</div>
<div class="lab">Laboratório de Controle de Produção e Embarque – Ubu</div></div>
</body></html>`;

const dir = path.join(OUT, 'tmp', 'vertical'); fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
const list = [];
for (const [i, s] of TL.entries()) {
  const [tag, title] = SPECIAL[s.id] || [s.tag || 'Retrospectiva 2026', s.title];
  const hf = path.join(dir, 'card.html'); fs.writeFileSync(hf, html(tag, title));
  await page.goto(url.pathToFileURL(hf).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // título longo: reduz a fonte até caber em 3 linhas
  await page.evaluate(() => { const t = document.querySelector('.title'); let f = 70; while (t.offsetHeight > 240 && f > 48) { f -= 2; t.style.fontSize = f + 'px'; } });
  const f = path.join(dir, `bg_${String(i).padStart(2, '0')}.png`);
  await page.screenshot({ path: f });
  // troca de fundo no meio da fusão entre cenas
  const a = i === 0 ? 0 : s.start + XF / 2;
  const b = i === TL.length - 1 ? s.start + s.dur : TL[i + 1].start + XF / 2;
  list.push(`file '${f}'\nduration ${(b - a).toFixed(3)}`);
}
await browser.close();
list.push(`file '${path.join(dir, `bg_${String(TL.length - 1).padStart(2, '0')}.png`)}'`);
fs.writeFileSync(path.join(dir, 'bg.txt'), list.join('\n'));

const src = path.join(OUT, 'retrospectiva_2026_1080p.mp4');
const dst = path.join(OUT, 'retrospectiva_2026_vertical_9x16.mp4');
const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'bg.txt'), '-i', src,
  '-filter_complex', '[0:v]fps=30,format=yuv420p[bg];[1:v]scale=1080:608:flags=lanczos[v];[bg][v]overlay=0:680:shortest=1[o]',
  '-map', '[o]', '-map', '1:a?', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', '30',
  '-c:a', 'copy', '-movflags', '+faststart', dst], { stdio: 'inherit' });
console.log(r.status === 0 ? 'ok ' + dst : 'falhou');

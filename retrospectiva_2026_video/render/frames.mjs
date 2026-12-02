// Gera uma folha de conferência com quadros em tempos escolhidos: node render/frames.mjs saida.jpg 1.2 3.4 ...
import { createRequire } from 'node:module';
import path from 'node:path'; import url from 'node:url'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const [out, ...ts] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(url.pathToFileURL(path.join(ROOT, 'index.html')).href + '?render=1');
await p.evaluate(() => window.RETRO.ready());
const shots = [];
for (const t of ts) { await p.evaluate(t => window.RETRO.seek(t), +t); shots.push((await p.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')); }
const q = await b.newPage({ viewport: { width: 1920, height: Math.ceil(ts.length / 3) * 360 } });
await q.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;background:#fff">${shots.map((s, i) => `<div style="position:relative"><img src="data:image/jpeg;base64,${s}" style="width:640px;height:360px;display:block"><b style="position:absolute;left:4px;top:4px;background:#000;color:#fff;font:14px monospace;padding:2px 4px">${ts[i]}s</b></div>`).join('')}</body>`);
await q.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 85 });
await b.close();

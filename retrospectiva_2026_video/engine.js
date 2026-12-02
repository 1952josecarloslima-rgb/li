/* =========================================================
   Motor de linha do tempo – Retrospectiva 2026
   Cada <section class="scene" data-dur="segundos"> é uma cena.
   As animações CSS ficam pausadas; o motor posiciona o tempo
   de cada uma (seek) para gerar quadros determinísticos.
   ========================================================= */
(function () {
  const XF = 0.5;                 // duração da transição (fusão) entre cenas, em s
  const stage = document.getElementById('stage');
  const scenes = [...document.querySelectorAll('.scene')];

  // ---------- cabeçalhos e capítulos gerados a partir dos atributos ----------
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  scenes.forEach(el => {
    el.style.setProperty('--kbd', (parseFloat(el.dataset.dur) + 1) + 's');
    const d = el.dataset;
    if (d.title && el.classList.contains('light')) {
      const anim = d.static === undefined;   // data-static: cabeçalho sem animação (continuação)
      const A = (cls, delay) => anim ? `class="${cls}" style="--d:${delay}s"` : `class="${cls.split(' ')[0]}"`;
      el.insertAdjacentHTML('afterbegin',
        `<div class="hdr">
           ${d.tag ? `<div ${A('tag a fi', 0)}><span class="tagtxt">${esc(d.tag)}</span></div>` : ''}
           <h1 ${A('a fu', .1)}>${esc(d.title)}</h1>
           <div ${anim ? 'class="rule a growx" style="--d:.2s;--du:1.1s"' : 'class="rule"'}></div>
           <div class="brand"><div class="rt">RETROSPECTIVA<b>2026</b></div><div class="bar"></div>
             <img src="assets/logo_samarco_azul.png" alt="Samarco"></div>
         </div>
         ${d.sub ? `<div ${A('sub a fi', .45)}>${esc(d.sub)}</div>` : ''}`);
      if (!d.tag) el.querySelector('.hdr h1').style.marginTop = '30px';
    }
    if (el.classList.contains('chap')) {
      el.insertAdjacentHTML('afterbegin',
        `<div class="ph photo kb a fi" style="--du:1s;--op:${d.op || '50% 50%'}"><img src="${d.photo}" alt=""></div>
         <div class="left">
           <div class="n a fu" style="--d:.25s;--du:.9s">${esc(d.n)}</div>
           <h2 class="a fu" style="--d:.6s">${esc(d.title)}</h2>
           <div class="accent a growx" style="--d:1s;top:${d.title.length > 22 ? 720 : 630}px"></div>
           <div class="ph1 a fi" style="--d:1.25s;--du:1s;top:${d.title.length > 22 ? 760 : 670}px">${esc(d.phrase)}</div>
           <img class="logo a fi" style="--d:1.5s" src="assets/logo_samarco_branco.png" alt="Samarco">
         </div>`);
    }
  });

  // ---------- linha do tempo ----------
  let t = 0;
  const TL = scenes.map((el, i) => {
    const dur = parseFloat(el.dataset.dur);
    const item = { el, id: el.id, i, start: t, dur, name: el.dataset.name || el.id, sb: parseFloat(el.dataset.sb || (dur - .7)) };
    t += dur - XF;
    return item;
  });
  const TOTAL = TL.length ? TL[TL.length - 1].start + TL[TL.length - 1].dur : 0;

  // ---------- utilidades ----------
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const easeInOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const fmt = (v, dec) => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

  // pré-carrega quadros de vídeo (sequências de imagens)
  const vids = [...document.querySelectorAll('img.vid')].map(img => {
    const n = parseInt(img.dataset.n), fps = parseFloat(img.dataset.fps || 24);
    const frames = [];
    for (let k = 1; k <= n; k++) {
      const im = new Image();
      im.src = img.dataset.pat.replace('{n}', String(k).padStart(4, '0'));
      frames.push(im);
    }
    return { img, n, fps, frames, t0: parseFloat(img.dataset.t0 || 0) };
  });

  function sceneLocal(el, lt) {
    // animações CSS
    for (const a of el.getAnimations({ subtree: true })) {
      a.pause();
      a.currentTime = Math.max(0, lt * 1000);
    }
    // contadores: data-count="valor final"
    el.querySelectorAll('[data-count]').forEach(c => {
      const to = parseFloat(c.dataset.count), from = parseFloat(c.dataset.from || 0);
      const t0 = parseFloat(c.dataset.t0 || 0), du = parseFloat(c.dataset.du || 1.6);
      const dec = parseInt(c.dataset.dec || 0);
      const p = (c.dataset.ease === 'io' ? easeInOut : easeOut)(clamp01((lt - t0) / du));
      c.textContent = (c.dataset.pre || '') + fmt(from + (to - from) * p, dec) + (c.dataset.suf || '');
    });
    // contadores por etapas (ex.: acumulado mensal) data-steps="9,16,..." data-t0 data-dt
    el.querySelectorAll('[data-steps]').forEach(c => {
      const st = c.dataset.steps.split(',').map(Number);
      const t0 = parseFloat(c.dataset.t0 || 0), dt = parseFloat(c.dataset.dt || .4);
      const x = (lt - t0) / dt;
      let v = 0;
      if (x >= 0) {
        const k = Math.min(Math.floor(x), st.length - 1);
        const prev = k > 0 ? st[k - 1] : 0;
        v = k >= st.length - 1 && x >= st.length ? st[st.length - 1] : prev + (st[k] - prev) * easeOut(clamp01(x - k));
      }
      c.textContent = Math.round(v);
    });
    // interpolação genérica: data-tw="t0,dur" → variável CSS --p (0..1)
    el.querySelectorAll('[data-tw]').forEach(c => {
      const [t0, du] = c.dataset.tw.split(',').map(Number);
      c.style.setProperty('--p', easeInOut(clamp01((lt - t0) / du)).toFixed(4));
    });
  }

  function seek(T) {
    const pend = [];
    for (const s of TL) {
      const lt = T - s.start;
      const vis = lt >= 0 && lt < s.dur;
      s.el.classList.toggle('on', vis);
      if (!vis) continue;
      // fusão de entrada: a cena seguinte aparece por cima
      s.el.style.opacity = s.i > 0 && lt < XF ? (lt / XF).toFixed(3) : '1';
      s.el.style.zIndex = String(10 + s.i);
      sceneLocal(s.el, lt);
    }
    for (const v of vids) {
      const s = TL.find(x => x.el.contains(v.img));
      const lt = T - s.start - v.t0;
      const k = Math.max(0, Math.min(v.n - 1, Math.floor(lt * v.fps)));
      const src = v.frames[k].src;
      if (v.img.src !== src) { v.img.src = src; pend.push(v.img.decode().catch(() => {})); }
    }
    return Promise.all(pend);
  }

  // reduz a fonte de títulos longos até caberem em uma linha
  function fitTitles() {
    for (const el of scenes) {
      const h1 = el.querySelector('.hdr h1');
      if (!h1) continue;
      el.classList.add('on');
      h1.style.whiteSpace = 'nowrap'; h1.style.width = 'max-content';
      let fs = 50;
      while (h1.getBoundingClientRect().width > 1370 && fs > 34) { fs -= 1; h1.style.fontSize = fs + 'px'; }
      el.classList.remove('on');
    }
  }

  async function ready() {
    await document.fonts.ready;
    fitTitles();
    const imgs = [...document.images, ...vids.flatMap(v => v.frames)];
    await Promise.all(imgs.map(im => im.complete ? (im.decode ? im.decode().catch(() => {}) : 0)
      : new Promise(r => { im.onload = im.onerror = r; })));
    return true;
  }

  // ---------- pré-visualização no navegador ----------
  function fit() {
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `scale(${k})`;
  }
  const q = new URLSearchParams(location.search);
  window.RETRO = { TL: TL.map(({ el, ...r }) => r), TOTAL, XF, seek, ready };

  if (!q.has('render')) {
    // modo pré-visualização: espaço = play/pausa, ←/→ = cena anterior/seguinte
    fit(); addEventListener('resize', fit); document.fonts.ready.then(fitTitles);
    let T = 0, playing = true, last = performance.now();
    if (q.has('scene')) { const s = TL.find(x => x.id === q.get('scene')); if (s) T = s.start; }
    if (q.has('t')) T = parseFloat(q.get('t'));
    const hud = document.createElement('div');
    hud.style.cssText = 'position:fixed;left:8px;bottom:8px;font:12px monospace;color:#fff;background:#0008;padding:4px 8px;z-index:99';
    document.body.appendChild(hud);
    addEventListener('keydown', e => {
      if (e.code === 'Space') playing = !playing;
      const cur = TL.filter(s => s.start <= T + .01).pop() || TL[0];
      if (e.code === 'ArrowRight') T = (TL[cur.i + 1] || cur).start;
      if (e.code === 'ArrowLeft') T = (TL[cur.i - 1] || cur).start;
    });
    const loop = now => {
      if (playing) T = (T + (now - last) / 1000) % TOTAL;
      last = now; seek(T);
      const cur = TL.filter(s => s.start <= T).pop();
      hud.textContent = `${T.toFixed(1)} / ${TOTAL.toFixed(1)} s · ${cur ? cur.id + ' ' + cur.name : ''} · [espaço] play/pausa  [←/→] cenas`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();

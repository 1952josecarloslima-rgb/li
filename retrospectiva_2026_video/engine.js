/* =========================================================
   Motor de linha do tempo – Retrospectiva 2026
   Cada <section class="scene" data-dur="segundos"> é uma cena.
   As animações CSS ficam pausadas; o motor posiciona o tempo
   de cada uma (seek) para gerar quadros determinísticos.
   ========================================================= */
(function () {
  const stage = document.getElementById('stage');
  const scenes = [...document.querySelectorAll('.scene')];

  // ---------- cabeçalhos e capítulos gerados a partir dos atributos ----------
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // título com revelação palavra por palavra (máscara)
  const words = (txt, d0, step, cls = '') => esc(txt).split(' ').map((w, k) =>
    `<span class="wm"><span class="a wr ${cls}" style="--d:${(d0 + k * step).toFixed(2)}s">${w}</span></span>`).join(' ');
  scenes.forEach(el => {
    el.style.setProperty('--kbd', (parseFloat(el.dataset.dur) + 1) + 's');
    const d = el.dataset;
    if (d.title && el.classList.contains('light')) {
      const m = (d.tag || '').match(/^(\d+)\s*·\s*(.*)$/);
      el.insertAdjacentHTML('afterbegin',
        `<div class="hdr">
           ${m ? `<div class="tag a sl" style="--d:.05s"><b>${m[1]}</b><span>${esc(m[2])}</span></div>` : ''}
           <h1>${words(d.title, .15, .07)}</h1>
           <div class="acc a growx" style="--d:.5s;--du:.9s"></div>
         </div>
         <img class="bug a fi" style="--d:.6s" src="assets/logo_samarco_azul.png" alt="Samarco">
         ${d.sub ? `<div class="sub a fu" style="--d:.55s">${esc(d.sub)}</div>` : ''}`);
      if (!m) el.querySelector('.hdr h1').style.marginTop = '34px';
    }
    if (el.classList.contains('chap')) {
      const two = d.title.length > 22;
      el.insertAdjacentHTML('afterbegin',
        `<div class="ph photo kb a diag" style="--d:.15s;--du:1.1s;--op:${d.op || '50% 50%'}"><img src="${d.photo}" alt=""></div>
         <div class="ybar a growx" style="--d:.05s;--du:.7s"></div>
         <div class="left">
           <div class="n"><span class="wm"><span class="a wr" style="--d:.3s;--du:.9s">${esc(d.n)}</span></span></div>
           <h2>${words(d.title, .65, .1)}</h2>
           <div class="accent a growx" style="--d:1.1s;top:${two ? 720 : 630}px"></div>
           <div class="ph1 a fu" style="--d:1.3s;--du:1s;top:${two ? 760 : 670}px">${esc(d.phrase)}</div>
           <img class="logo a fi" style="--d:1.5s" src="assets/logo_samarco_branco.png" alt="Samarco">
         </div>`);
    }
  });

  // ---------- linha do tempo ----------
  // data-tr (transição de entrada): push | up | wipe | zoom | fade ; data-xf = duração (s)
  let t = 0;
  const TL = scenes.map((el, i) => {
    const dur = parseFloat(el.dataset.dur);
    const tr = i === 0 ? 'none' : (el.dataset.tr || 'push');
    const xf = i === 0 ? 0 : parseFloat(el.dataset.xf || (tr === 'wipe' ? .9 : .7));
    if (i > 0) t -= xf;
    const item = { el, id: el.id, i, start: t, dur, tr, xf, name: el.dataset.name || el.id, sb: parseFloat(el.dataset.sb || (dur - .7)) };
    t += dur;
    return item;
  });
  const TOTAL = TL.length ? TL[TL.length - 1].start + TL[TL.length - 1].dur : 0;
  const XF = .7;
  const wipe = document.createElement('div');
  wipe.id = 'wipe'; wipe.innerHTML = '<i class="w1"></i><i class="w2"></i>';
  stage.appendChild(wipe);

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

  const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function seek(T) {
    const pend = [];
    let wp = -1;                                   // progresso da transição em cortina
    for (const s of TL) {
      const lt = T - s.start;
      const vis = lt >= 0 && lt < s.dur;
      s.el.classList.toggle('on', vis);
      if (!vis) continue;
      const nx = TL[s.i + 1];
      const pin = s.i > 0 && lt < s.xf ? lt / s.xf : -1;                      // entrando
      const pout = nx && T >= nx.start ? (T - nx.start) / nx.xf : -1;          // saindo
      // câmera virtual: aproximação lenta e contínua
      const cam = 1 + .03 * (lt / s.dur);
      let tf = '', op = 1;
      if (pin >= 0) {
        const e = eio(pin);
        if (s.tr === 'push') tf = `translateX(${(1 - e) * 100}%)`;
        if (s.tr === 'up') tf = `translateY(${(1 - e) * 100}%)`;
        if (s.tr === 'zoom') { tf = `scale(${1.12 - .12 * e})`; op = e; }
        if (s.tr === 'fade') op = e;
        if (s.tr === 'wipe') { op = pin >= .5 ? 1 : 0; wp = pin; }
      }
      if (pout >= 0) {
        const e = eio(pout);
        if (nx.tr === 'push') tf = `translateX(${-e * 100}%)`;
        if (nx.tr === 'up') tf = `translateY(${-e * 100}%)`;
        if (nx.tr === 'zoom') tf = `scale(${1 + .06 * e})`;
        if (nx.tr === 'wipe') { op = pout < .5 ? 1 : 0; wp = pout; }
      }
      s.el.style.opacity = String(op);
      s.el.style.transform = `${tf} scale(${cam.toFixed(4)})`;
      s.el.style.zIndex = String(10 + s.i);
      s.el.style.setProperty('--lt', lt.toFixed(3));
      sceneLocal(s.el, lt);
    }
    // cortina com as cores da marca (amarelo e azul) cruzando a tela
    wipe.style.display = wp >= 0 ? 'block' : 'none';
    if (wp >= 0) {
      const x = (p, d) => (eio(clamp01((p - d) / .85)) * 300 - 150).toFixed(2);
      wipe.children[0].style.transform = `translateX(${x(wp, 0)}%) skewX(-14deg)`;
      wipe.children[1].style.transform = `translateX(${x(wp, .1)}%) skewX(-14deg)`;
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

/* Gráficos animados (dados exatamente como na apresentação) */
(function () {
  // Inventário – bulk density do pellet feed (t/m³)
  const BD = [
    ['Solto', 1.64, 'var(--cinza)'], ['1 camada', 2.00, 'var(--azul-cinza)'], ['2 camadas', 2.02, 'var(--azul-cinza)'],
    ['3 camadas', 2.09, 'var(--azul-cinza)'], ['10 quedas', 2.20, 'var(--azul)'], ['20 quedas', 2.23, 'var(--azul)'],
    ['30 quedas', 2.26, 'var(--azul)'], ['40 quedas', 2.28, 'var(--azul)'], ['50 quedas', 2.29, 'var(--azul)'],
    ['Campo', 2.42, 'var(--amarelo)']];
  const base = 1.4, H = 430;   // mesmo eixo truncado do gráfico do slide
  const bd = document.getElementById('bd-bars');
  if (bd) BD.forEach(([lab, v, c], i) => {
    const d = (0.9 + i * 0.32).toFixed(2);
    bd.insertAdjacentHTML('beforeend',
      `<div class="b"><div class="v a fi" style="--d:${(+d + .45).toFixed(2)}s">${v.toFixed(2).replace('.', ',')}</div>
       <div class="bar a growy" style="--d:${d}s;--du:.7s;height:${((v - base) / (2.42 - base) * H).toFixed(0)}px;background:${c}"></div>
       <div class="x">${lab}</div></div>`);
  });

  // Ideias de Valor – cadastradas por mês (soma = 137)
  const IV = [['Jan', 9], ['Fev', 7], ['Mar', 0], ['Abr', 22], ['Mai', 22], ['Jun', 12], ['Jul', 18], ['Ago', 19], ['Set', 13], ['Out', 13], ['Nov*', 2]];
  const iv = document.getElementById('iv-bars');
  if (iv) IV.forEach(([m, v], i) => {
    const d = (1 + i * 0.4).toFixed(2);
    iv.insertAdjacentHTML('beforeend',
      `<div class="b"><div class="v a fi" style="--d:${(+d + .3).toFixed(2)}s">${v || ''}</div>
       <div class="bar a growy" style="--d:${d}s;--du:.6s;height:${(v / 22 * 470).toFixed(0)}px;background:var(--azul)"></div>
       <div class="x">${m}</div></div>`);
  });
})();

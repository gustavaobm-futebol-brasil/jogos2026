// Seção Público: gráfico de linhas (por ano) ou de barras agrupadas (por década), em SVG, no estilo dos gráficos de /base/idade.
// Tudo montado por DOM/textContent. Cores: classes p0..p7 (publico.css); a 2ª pista além da cor é o tracejado (linhas) e a posição na barra.
import { h, s, fmtInt, mostrarDica, esconderDica, escalaBonita, comDica } from './util.js';
import { cartao } from './graficos.js';
import { escudoEl } from './escudos.js';

export const fmtPub = (v) => (v == null ? '—' : fmtInt.format(Math.round(v)));

/** categorias: [{ rot, titulo, passo }] (rot '' = sem rótulo no eixo); series: [{ nome, cls, pontos: [null | { v, vazado, txt }] }]; ref: uma série sem cls.
 *  vazado = a média inclui jogos com público projetado (marcador oco / barra com contorno tracejado). */
export function desenhar({ largura, categorias, series, ref, tipo, rotuloEixo }) {
  const todas = ref ? [...series, ref] : series;
  const K = categorias.length;
  const maxV = Math.max(1, ...todas.flatMap((sr) => sr.pontos.map((p) => (p ? p.v : 0))));
  const { max, passo } = escalaBonita(maxV, 5);
  const altura = 320, mt = 16, mb = 34, mr = 12;
  const ml = String(fmtInt.format(max)).length * 7 + 16;
  const slot = (largura - ml - mr) / K;
  const X = (k) => ml + slot * (k + 0.5);
  const Y = (v) => mt + (1 - v / max) * (altura - mt - mb);
  const svg = s('svg', { class: 'gr-svg', width: largura, height: altura, role: 'img',
    'aria-label': `${tipo === 'barras' ? 'Barras' : 'Linhas'} da média de público; os mesmos números estão na tabela` });
  for (let v = 0; v <= max + 1e-9; v += passo) svg.append(s('line', { class: v === 0 ? 'gr-eixo' : 'gr-grade', x1: ml, x2: largura - mr, y1: Y(v), y2: Y(v) }),
    s('text', { class: 'gr-txt', x: ml - 8, y: Y(v) + 4, 'text-anchor': 'end' }, fmtInt.format(v)));
  categorias.forEach((c, k) => { if (c.rot && !(c.ano != null && slot * 5 < 36 && c.ano % 10)) svg.append(s('text', { class: 'gr-txt', x: X(k), y: altura - 14, 'text-anchor': 'middle' }, c.rot)); });
  if (rotuloEixo) svg.append(s('text', { class: 'gr-txt', x: (ml + largura - mr) / 2, y: altura - 1, 'text-anchor': 'middle' }, rotuloEixo));

  const linhasDica = (k) => [categorias[k].titulo, ...todas.filter((sr) => sr.pontos[k]).map((sr) => `${sr.nome}: ${fmtPub(sr.pontos[k].v)} · ${sr.pontos[k].txt}`)];

  if (tipo === 'barras') {
    const n = series.length;
    const grupo = Math.min(slot * 0.82, 56 * n);
    const bw = Math.max(3, grupo / n - (n > 1 ? 2 : 0));
    const rotulos = bw >= 34;
    categorias.forEach((c, k) => {
      series.forEach((sr, i) => {
        const p = sr.pontos[k];
        if (!p) return;
        const x = X(k) - grupo / 2 + i * (grupo / n), y = Y(p.v), yb = Y(0), r = Math.min(4, bw / 2, yb - y);
        const d = `M${x},${yb} L${x},${y + r} A${r},${r} 0 0 1 ${x + r},${y} L${x + bw - r},${y} A${r},${r} 0 0 1 ${x + bw},${y + r} L${x + bw},${yb} Z`;
        svg.append(comDica(s('path', { class: `pg-barra ${sr.cls}${p.vazado ? ' proj' : ''}`, d, tabindex: 0 }),
          [`${fmtPub(p.v)} por jogo`, `${sr.nome} · ${c.titulo}`, p.txt]));
        if (rotulos) svg.append(s('text', { class: 'gr-val', x: x + bw / 2, y: y - 5, 'text-anchor': 'middle' }, fmtPub(p.v)));
      });
    });
    if (ref) {
      const pts = ref.pontos.map((p, k) => (p ? [X(k), Y(p.v)] : null));
      pts.forEach((q, k) => { if (q) svg.append(s('line', { class: 'pg-ref', x1: X(k) - slot * 0.45, x2: X(k) + slot * 0.45, y1: q[1], y2: q[1] })); });
    }
    return svg;
  }

  // linhas: um caminho por série, quebrado onde falta o ano; marcador só no ponto isolado e onde entra projeção
  const caminho = (pontos) => {
    let d = '', ant = false;
    pontos.forEach((p, k) => { if (!p) { ant = false; return; } d += `${ant ? 'L' : 'M'}${X(k)},${Y(p.v)} `; ant = true; });
    return d;
  };
  if (ref) svg.append(s('path', { class: 'pg-ref', d: caminho(ref.pontos) }));
  for (const sr of series) {
    svg.append(s('path', { class: `pg-linha ${sr.cls}`, d: caminho(sr.pontos) }));
    sr.pontos.forEach((p, k) => {
      if (!p) return;
      const isolado = !sr.pontos[k - 1] && !sr.pontos[k + 1];
      if (p.vazado) svg.append(s('circle', { class: `pg-ponto vazado ${sr.cls}`, cx: X(k), cy: Y(p.v), r: 3.5 }));
      else if (isolado || K <= 16) svg.append(s('circle', { class: `pg-ponto ${sr.cls}`, cx: X(k), cy: Y(p.v), r: 3 }));
    });
  }
  const mira = s('line', { class: 'gr-mira', x1: 0, x2: 0, y1: mt, y2: altura - mb, style: 'display: none' });
  svg.append(mira);
  const fora = () => { mira.style.display = 'none'; esconderDica(); };
  svg.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect(), px = e.clientX - r.left;
    const k = Math.floor((px - ml) / slot);
    if (k < 0 || k >= K || !todas.some((sr) => sr.pontos[k])) { fora(); return; }
    mira.setAttribute('x1', X(k)); mira.setAttribute('x2', X(k)); mira.style.display = '';
    mostrarDica(e.clientX, e.clientY, linhasDica(k));
  });
  svg.addEventListener('pointerleave', fora);
  return svg;
}

/** Legenda: linha (com o tracejado da série) ou quadrado (barras); a série de referência é a linha tracejada cinza. */
export function legenda(series, tipo, ref, notaProj) {
  const item = (cls, nome, ehRef, clube) => h('span', { class: 'item' },
    tipo === 'barras' && !ehRef ? h('span', { class: `sw ${cls}` })
      : s('svg', { width: 24, height: 10, 'aria-hidden': 'true' }, s('line', { class: ehRef ? 'pg-ref' : `pg-linha ${cls}`, x1: 1, x2: 23, y1: 5, y2: 5 })),
    clube ? escudoEl(clube, 'p') : null,
    nome);
  return h('div', { class: 'gr-legenda' },
    series.map((sr) => item(sr.cls, sr.nome, false, sr.clube)),
    ref ? item('', ref.nome, true) : null,
    notaProj ? h('span', { class: 'item' },
      tipo === 'barras' ? h('span', { class: 'sw proj-amostra' })
        : s('svg', { width: 12, height: 12, 'aria-hidden': 'true' }, s('circle', { class: 'pg-ponto vazado', cx: 6, cy: 6, r: 3.5, style: 'stroke: var(--muted)' })),
      tipo === 'barras' ? 'contorno tracejado: a média inclui jogos projetados' : 'marcador oco: a média inclui jogos projetados') : null);
}

/** Cartão com o gráfico e a vista em tabela. `tabela` = { colunas, linhas }. */
export function cartaoGrafico(titulo, frase, grafico, leg, tabela) {
  return cartao(titulo, frase, h('div', null, leg, grafico), tabela);
}

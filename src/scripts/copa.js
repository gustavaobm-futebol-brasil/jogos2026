// Seção Copa do Mundo: dados (/copa/dados.json) e gráficos em SVG. Tudo montado por DOM/textContent.
import { h, s, comDica, mostrarDica, esconderDica, escalaBonita } from './util.js';
import { cartao } from './graficos.js';

// índices das listas compactas (ver lib/copa.js)
export const S = { COPA: 0, SEL: 1, CONV: 2, MEDIA: 3, SOMA: 4, TOP11: 5, JOGOS: 6, MIN: 7, PE: 8, PF: 9, FE: 10, FF: 11 };
export const J = { COPA: 0, SEL: 1, NUM: 2, POS: 3, NOME: 4, CLUBE: 5, JOGOS: 6, MIN: 7, PTS: 8, P90: 9, JSEL: 10 };
export const G = { COPA: 0, DATA: 1, FASE: 2, A: 3, GA: 4, GB: 5, B: 6, PEN: 7, MA: 8, MB: 9 };

export const f1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const f0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
export const FASES = ['fase de grupos', '16 avos', 'oitavas', 'quartas', 'semifinal', 'final'];
export const ordFase = (f) => FASES.indexOf(f);
export const fmtData = (iso) => iso.split('-').reverse().join('/');

let cache = null;
export function carregar() {
  cache ??= fetch('/copa/dados.json').then((r) => r.json()).then((d) => {
    d.copas = d.copas.map(Number);
    d.porCopa = Object.fromEntries(d.copas.map((c) => [c, d.sel.filter((r) => r[S.COPA] === c)]));
    d.selecoes = [...new Set(d.sel.map((r) => r[S.SEL]))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    return d;
  });
  return cache;
}

/** Quartil da seleção pela posição na média (1 = o quarto mais forte). */
export const quartil = (pe, n) => Math.ceil(pe / (n / 4));
/** Campanha em texto: "campeã", "vice", "semifinal" (3º/4º), ou a fase em que caiu. */
export function campanha(r) {
  if (r[S.PF] === 1) return 'campeã';
  if (r[S.PF] === 2) return 'vice';
  if (r[S.FF] === 'semifinal') return `${r[S.PF]}º lugar`;
  return r[S.FF] === 'fase de grupos' ? 'caiu na fase de grupos' : `caiu nas ${r[S.FF]}`.replace('nas 16 avos', 'nos 16 avos');
}

/** Lista de opções para um <select>. */
export const opcoes = (sel, itens, atual) => sel.replaceChildren(...itens.map(([v, t]) => h('option', { value: v, text: t, selected: String(v) === String(atual) || null })));

/** Medida da área do gráfico. */
export const larguraDe = (el, min = 300) => Math.max(min, Math.floor(el.clientWidth || 700));

// ── 1. faixas: a média de cada seleção, uma coluna por Copa, com os cortes dos quartis ──
export function faixas(d, destaque, largura) {
  const altura = 420, mt = 14, mb = 30, ml = 40, mr = 12;
  const { max, passo } = escalaBonita(Math.max(...d.sel.map((r) => r[S.MEDIA])), 4);
  const Y = (v) => mt + (1 - v / max) * (altura - mt - mb);
  const col = (largura - ml - mr) / d.copas.length;
  const svg = s('svg', { class: 'gr-svg', width: largura, height: altura, role: 'img', 'aria-label': 'Média por convocado de cada seleção, uma coluna por Copa; os números estão na tabela' });
  for (let v = 0; v <= max + 1e-9; v += passo) svg.append(s('line', { class: v ? 'gr-grade' : 'gr-eixo', x1: ml, x2: largura - mr, y1: Y(v), y2: Y(v) }),
    s('text', { class: 'gr-txt', x: ml - 8, y: Y(v) + 4, 'text-anchor': 'end' }, f0.format(v)));
  const r = largura < 520 ? 3.5 : 4.5, dest = [];
  d.copas.forEach((c, k) => {
    const cx = ml + col * (k + 0.5), lista = [...d.porCopa[c]].sort((a, b) => b[S.MEDIA] - a[S.MEDIA]), n = lista.length;
    svg.append(s('text', { class: 'gr-txt', x: cx, y: altura - 8, 'text-anchor': 'middle', style: 'font-weight:600' }, `${c} (${n})`));
    // cortes dos quartis: segmento tracejado na largura da coluna, com o valor na dica
    const [q3, md, q1] = d.cortes[c];
    [[q3, 'Entre o 1º e o 2º quartil'], [md, 'Mediana'], [q1, 'Entre o 3º e o 4º quartil']].forEach(([v, nome]) => {
      svg.append(s('line', { class: 'cp-corte', x1: cx - col * 0.44, x2: cx + col * 0.44, y1: Y(v), y2: Y(v) }));
      svg.append(comDica(s('rect', { class: 'cp-hit', x: cx - col * 0.44, y: Y(v) - 4, width: col * 0.88, height: 8 }), [f1.format(v), `${nome} · ${c}`]));
    });
    // enxame: cada ponto vai para o deslocamento lateral mais perto do centro que não encoste nos já postos
    const postos = [];
    for (const t of lista) {
      const y = Y(t[S.MEDIA]);
      let x = cx;
      for (let i = 0; i < 40; i++) {
        const dx = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (r * 1.2);
        if (Math.abs(dx) > col * 0.46) break;
        if (postos.every(([px, py]) => (px - (cx + dx)) ** 2 + (py - y) ** 2 >= (2 * r + 0.6) ** 2)) { x = cx + dx; break; }
      }
      postos.push([x, y]);
      const eDest = t[S.SEL] === destaque;
      const dica = [`${t[S.SEL]} · ${c}`, `${f1.format(t[S.MEDIA])} pontos por convocado`, `${t[S.PE]}º de ${n} pela média, ${quartil(t[S.PE], n)}º quartil`, `Na Copa: ${campanha(t)}`];
      const ponto = s('circle', { class: `cp-ponto${eDest ? ' dest' : ''}`, cx: x, cy: y, r: eDest ? r + 1.5 : r });
      const alvo = comDica(s('circle', { class: 'cp-hit', cx: x, cy: y, r: r + 3, tabindex: 0, dataset: { sel: t[S.SEL] } }), dica);
      if (eDest) dest.push({ x, y, t, ponto, alvo }); else svg.append(ponto, alvo);
    }
  });
  // a seleção em destaque por cima, ligada de Copa em Copa
  if (dest.length > 1) svg.append(s('path', { d: dest.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' '), fill: 'none', stroke: 'var(--cp-dest)', 'stroke-width': 1.5, 'stroke-opacity': .7 }));
  for (const p of dest) svg.append(p.ponto, p.alvo, s('text', { class: 'cp-rot forte', x: p.x + r + 5, y: p.y + 4 }, f1.format(p.t[S.MEDIA])));
  return svg;
}

// ── 2. boxplot por Copa (caixa = cortes dos quartis; hastes até 1,5 vez a altura da caixa; fora disso, ponto com nome) ──
export function caixas(d, destaque, largura) {
  const altura = 400, mt = 14, mb = 30, ml = 40, mr = 12;
  const { max, passo } = escalaBonita(Math.max(...d.sel.map((r) => r[S.MEDIA])), 4);
  const Y = (v) => mt + (1 - v / max) * (altura - mt - mb);
  const col = (largura - ml - mr) / d.copas.length, bw = Math.min(70, col * 0.42);
  const svg = s('svg', { class: 'gr-svg', width: largura, height: altura, role: 'img', 'aria-label': 'Boxplot da média por convocado em cada Copa; os números estão na tabela' });
  for (let v = 0; v <= max + 1e-9; v += passo) svg.append(s('line', { class: v ? 'gr-grade' : 'gr-eixo', x1: ml, x2: largura - mr, y1: Y(v), y2: Y(v) }),
    s('text', { class: 'gr-txt', x: ml - 8, y: Y(v) + 4, 'text-anchor': 'end' }, f0.format(v)));
  d.copas.forEach((c, k) => {
    const cx = ml + col * (k + 0.5), vs = d.porCopa[c].map((r) => r[S.MEDIA]).sort((a, b) => a - b);
    const [q3, md, q1] = d.cortes[c], iqr = q3 - q1;
    const lo = vs.find((v) => v >= q1 - 1.5 * iqr), hi = [...vs].reverse().find((v) => v <= q3 + 1.5 * iqr);
    svg.append(s('text', { class: 'gr-txt', x: cx, y: altura - 8, 'text-anchor': 'middle', style: 'font-weight:600' }, String(c)));
    svg.append(s('line', { class: 'cp-haste', x1: cx, x2: cx, y1: Y(hi), y2: Y(q3) }), s('line', { class: 'cp-haste', x1: cx, x2: cx, y1: Y(q1), y2: Y(lo) }),
      s('line', { class: 'cp-haste', x1: cx - bw / 4, x2: cx + bw / 4, y1: Y(hi), y2: Y(hi) }), s('line', { class: 'cp-haste', x1: cx - bw / 4, x2: cx + bw / 4, y1: Y(lo), y2: Y(lo) }));
    svg.append(comDica(s('rect', { class: 'cp-caixa', x: cx - bw / 2, y: Y(q3), width: bw, height: Y(q1) - Y(q3), rx: 4, tabindex: 0 }),
      [`${c}: ${vs.length} seleções`, `Mediana ${f1.format(md)}`, `Caixa (metade do meio) de ${f1.format(q1)} a ${f1.format(q3)}`, `Menor ${f1.format(vs[0])}, maior ${f1.format(vs.at(-1))}`]));
    svg.append(s('line', { class: 'cp-mediana', x1: cx - bw / 2, x2: cx + bw / 2, y1: Y(md), y2: Y(md) }));
    for (const t of d.porCopa[c]) {
      const v = t[S.MEDIA], fora = v > hi || v < lo, eDest = t[S.SEL] === destaque;
      if (!fora && !eDest) continue;
      const dica = [`${t[S.SEL]} · ${c}`, `${f1.format(v)} pontos por convocado`, fora ? 'Fora das hastes: valor extremo' : `${t[S.PE]}º pela média`];
      svg.append(comDica(s('circle', { class: eDest ? 'cp-ponto dest' : 'cp-extremo', cx, cy: Y(v), r: eDest ? 6 : 4.5, tabindex: 0 }), dica));
      if (fora) svg.append(s('text', { class: 'cp-rot', x: cx + 9, y: Y(v) + 4 }, t[S.SEL]));
      if (eDest) svg.append(s('text', { class: 'cp-rot forte', x: cx - 10, y: Y(v) + 4, 'text-anchor': 'end' }, `${t[S.SEL]} ${f1.format(v)}`));
    }
  });
  return svg;
}

// ── 3. posição esperada x final, um painel por Copa ──
/** Rótulos: as 3 que mais subiram, as 3 que mais caíram (10 posições ou mais) e a seleção em destaque. */
export function esperadaFinal(lista, c, destaque, largura) {
  const n = lista.length, tam = Math.min(largura, 420), m = { t: 22, r: 12, b: 34, l: 38 };
  const X = (p) => m.l + ((p - 0.5) / n) * (tam - m.l - m.r), Y = (p) => m.t + ((p - 0.5) / n) * (tam - m.t - m.b);
  const svg = s('svg', { class: 'gr-svg', width: tam, height: tam, role: 'img', 'aria-label': `Copa de ${c}: posição esperada pela média contra a posição final` });
  svg.append(s('text', { class: 'cp-tit', x: m.l, y: 13 }, `${c} · ${n} seleções`));
  const marcas = n > 40 ? [1, 12, 24, 36, 48] : [1, 8, 16, 24, 32];
  for (const p of marcas) svg.append(s('line', { class: 'gr-grade', x1: X(p), x2: X(p), y1: m.t, y2: tam - m.b }), s('line', { class: 'gr-grade', x1: m.l, x2: tam - m.r, y1: Y(p), y2: Y(p) }),
    s('text', { class: 'gr-txt', x: X(p), y: tam - m.b + 14, 'text-anchor': 'middle' }, `${p}º`), s('text', { class: 'gr-txt', x: m.l - 6, y: Y(p) + 4, 'text-anchor': 'end' }, `${p}º`));
  svg.append(s('text', { class: 'gr-txt', x: (m.l + tam - m.r) / 2, y: tam - 3, 'text-anchor': 'middle' }, 'Posição esperada pela média →'));
  svg.append(s('line', { class: 'cp-diag', x1: X(1), y1: Y(1), x2: X(n), y2: Y(n) }));
  const saldo = (t) => t[S.PE] - t[S.PF];
  const ord = [...lista].sort((a, b) => saldo(b) - saldo(a));
  const rotular = new Set([...ord.slice(0, 3).filter((t) => saldo(t) >= 10), ...ord.slice(-3).filter((t) => saldo(t) <= -10), ...lista.filter((t) => t[S.SEL] === destaque)]);
  const r = 4.5;
  for (const t of [...lista].sort((a, b) => (a[S.SEL] === destaque) - (b[S.SEL] === destaque))) {
    const x = X(t[S.PE]), y = Y(t[S.PF]), sd = saldo(t), eDest = t[S.SEL] === destaque;
    const cls = eDest ? 'br' : sd >= 10 ? 'sobe' : sd <= -10 ? 'cai' : '';
    svg.append(s('circle', { class: `cp-ponto ${cls}`, cx: x, cy: y, r: eDest ? r + 1.5 : r }));
    svg.append(comDica(s('circle', { class: 'cp-hit', cx: x, cy: y, r: r + 3, tabindex: 0 }), [`${t[S.SEL]} · ${c}`,
      `Esperada ${t[S.PE]}º, final ${t[S.PF]}º (${sd > 0 ? `${sd} acima` : sd < 0 ? `${-sd} abaixo` : 'igual'})`, `Média ${f1.format(t[S.MEDIA])}; ${campanha(t)}`]));
    if (rotular.has(t)) {
      const dir = x > tam * 0.62 ? -1 : 1;
      svg.append(s('text', { class: `cp-rot${eDest ? ' forte' : ''}`, x: x + dir * (r + 4), y: y + 4, 'text-anchor': dir > 0 ? 'start' : 'end' }, t[S.SEL]));
    }
  }
  return svg;
}

/** Cartão padrão (gráfico + "Ver como tabela"). */
export const cartaoCopa = (titulo, frase, corpo, colunas, linhas) => {
  const c = cartao(titulo, frase, corpo, { colunas, linhas });
  c.classList.add('larga');
  return c;
};

/** Desenha de novo quando a largura muda. */
export function aoRedimensionar(fn) {
  let w = 0, t;
  const obs = new ResizeObserver((es) => { const nw = Math.round(es[0].contentRect.width); if (Math.abs(nw - w) > 20) { w = nw; clearTimeout(t); t = setTimeout(fn, 120); } });
  return (el) => obs.observe(el);
}
export { h, s, comDica, mostrarDica, esconderDica };

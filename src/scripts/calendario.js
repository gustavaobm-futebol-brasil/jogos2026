// Seção Calendário Histórico: dados (/calendario/dados/...) e desenhos em SVG, no navegador.
// Um ano de um clube vem como { a, k: [[competição, tipo]], j: [[dia do ano a partir de 0, índice em k, mando C/F/N, gols pró, gols contra, índice do adversário, obs?]], s, f, w }
// (s = jogos sem data, f = quantos deles são oficiais, w = W.O.). O índice (/calendario/dados/indice.json) traz times, tipos, escudos e o resumo por ano.
import { escudoHtml, definirEscudos } from './escudos.js';

/** Nomes curtos dos tipos, para cabeçalhos de tabela (na ordem de meta.tipos). */
export const CURTO = ['Estadual', 'Outros estaduais', 'Série A', 'Séries B, C e D', 'Copa do Brasil', 'Outros nacionais', 'Libertadores', 'Outros internac.', 'Torneios amistosos', 'Amistosos'];
export const MES = 'jan fev mar abr mai jun jul ago set out nov dez'.split(' ');
const DIA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const CLARO = [1, 3, 4, 7, 9], DMS = 864e5;
export const $ = (id) => document.getElementById(id);
export const el = (t, p = {}, ...f) => { const e = document.createElement(t); Object.assign(e, p); e.append(...f.filter((x) => x != null)); return e; };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const tinta = (t) => (CLARO.includes(t) ? '#191919' : '#fff');
export const fmtN = new Intl.NumberFormat('pt-BR');
export const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// datas em UTC para não depender do fuso; semana de terça a segunda
export const j1 = (a) => Date.UTC(a, 0, 1);
const desl = (a) => (new Date(j1(a)).getUTCDay() + 5) % 7; // dias entre a terça da 1ª semana e 1º de janeiro
export const sem = (a, d) => Math.floor((d + desl(a)) / 7);
const dias = (a) => (j1(a + 1) - j1(a)) / DMS;
export const nsem = (a) => sem(a, dias(a) - 1) + 1;
export const fmt = (a, d) => { const x = new Date(j1(a) + d * DMS); return `${String(x.getUTCDate()).padStart(2, '0')}/${String(x.getUTCMonth() + 1).padStart(2, '0')}`; };
export const ds = (a, d) => DIA[new Date(j1(a) + d * DMS).getUTCDay()];
export function semana(a, s) { const i = Math.max(0, s * 7 - desl(a)), f = Math.min(dias(a) - 1, s * 7 - desl(a) + 6); return [fmt(a, i), fmt(a, f)]; }

// ---- dados ----
let INDICE = null;
const CLUBES = {};
/** Índice: { times: [[slug, nome, grupo]], grupos, tipos, escudos, res: { slug: [[ano, total, oficiais, por tipo...]] } }, com ajudas. */
export function carregarIndice() {
  INDICE ??= fetch('/calendario/dados/indice.json').then((r) => { if (!r.ok) throw r.status; return r.json(); }).then((d) => {
    definirEscudos(d.escudos);
    d.nome = Object.fromEntries(d.times.map((t) => [t[0], t[1]]));
    d.grupo = Object.fromEntries(d.times.map((t) => [t[0], t[2]]));
    d.doGrupo = d.grupos.map((_, g) => d.times.filter((t) => t[2] === g).map((t) => t[0]));
    d.anos = Object.fromEntries(Object.entries(d.res).map(([c, L]) => [c, Object.fromEntries(L.map((r) => [r[0], r]))]));
    return d;
  });
  return INDICE;
}
/** Um clube: { adv, anos: {ano: registro}, ed }. Cada registro ganha .c (slug) e .adv. */
export function carregarClube(c) {
  CLUBES[c] ??= fetch(`/calendario/dados/${c}.json`).then((r) => { if (!r.ok) throw r.status; return r.json(); }).then((d) => {
    const anos = {};
    for (const r of d.anos) { r.c = c; r.adv = d.adv; anos[r.a] = r; }
    return { adv: d.adv, anos, ed: d.ed };
  });
  return CLUBES[c];
}

// ---- contas ----
export const oficial = ([n, t]) => t < 8 && !n.startsWith('Torneio Início');
export const total = (r) => r.j.length + (r.s || 0);
export const ofi = (r) => r.j.filter((j) => oficial(r.k[j[1]])).length + (r.f || 0);
export const parcial = (c, a) => a === 2026 && c !== 'palmeiras';
export const onde = { C: 'em casa', F: 'fora', N: 'campo neutro' };

/** Uma letra por competição, sem repetir no mesmo ano; amistoso é sempre A. */
export function letras(r) {
  if (r._l) return r._l;
  const us = new Set('A');
  r._l = r.k.map(([n]) => {
    if (n === 'Amistoso') return 'A';
    const base = n.replace(/^(Brasileiro-|Torneio (d[aeo]s? )?|Torneio-|Taça |Copa d[ao]s? |Copa )/, '') || n;
    const cs = (/^Brasileiro(?!-(S|2))/.test(n) ? 'B' : '') + (base + n).normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase() + 'XYZWKJQVHUFGDNTSEIOPRLMCB';
    const l = [...cs].find((ch) => !us.has(ch)) || '•'; us.add(l); return l;
  });
  return r._l;
}
export const jogos = (r) => (r._j ??= r.j.map(([d, i, m, gp, gc, v, ob]) => ({ d, i, n: r.k[i][0], t: r.k[i][1], m, gp, gc, adv: r.adv[v], ob, s: sem(r.a, d) })));
export function placar(nome, j) {
  const g = j.gp == null ? ['', ''] : [j.gp, j.gc];
  return (j.m === 'F' ? `${j.adv} ${g[1]} x ${g[0]} ${nome}` : `${nome} ${g[0]} x ${g[1]} ${j.adv}`).replace(/ {2}x {2}/, ' x ');
}
export function pilhas(r) { const P = Array.from({ length: nsem(r.a) }, () => []); jogos(r).forEach((j) => P[j.s].push(j)); return P; }

// ---- peças ----
export function ic(t, l = '') { const i = el('i', { className: 'cal-ic', textContent: l }); i.style.background = `var(--ct${t})`; i.style.color = tinta(t); return i; }
export function escudo(nome, tam = 'm') { const s = el('span'); s.innerHTML = escudoHtml(nome, tam); return s.firstChild; }

/** Seletor de time com os dois grupos. */
export function opcoesTimes(sel, d, valor) {
  sel.replaceChildren(...d.grupos.map((g, gi) => { const o = el('optgroup'); o.label = g; o.append(...d.doGrupo[gi].map((c) => el('option', { value: c, textContent: d.nome[c] }))); return o; }));
  sel.value = valor;
}

// ---- dica ----
let TIP = null;
export function dica() { if (!TIP) { TIP = el('div', { className: 'cal-tip', hidden: true }); TIP.setAttribute('role', 'tooltip'); document.body.append(TIP); } return TIP; }
export function poe(x, y) {
  const t = dica(); t.hidden = false; const b = t.getBoundingClientRect();
  t.style.left = `${Math.max(8, Math.min(innerWidth - b.width - 8, x + 14))}px`;
  t.style.top = `${y + b.height + 20 > innerHeight ? Math.max(8, y - b.height - 12) : y + 16}px`;
}
export const esconde = () => { if (TIP) TIP.hidden = true; };
/** Dica de um jogo. */
export function dicaJogo(nome, r, j, x, y) {
  const t = dica();
  t.replaceChildren(el('p', { textContent: `${ds(r.a, j.d)} ${fmt(r.a, j.d)}/${r.a}${onde[j.m] ? `, ${onde[j.m]}` : ''}` }), el('strong', { textContent: placar(nome, j) }),
    el('div', { className: 'lin' }, ic(j.t, letras(r)[j.i]), el('span', { textContent: j.n })));
  const ob = [j.gp == null && !j.ob ? 'Placar não disponível na fonte.' : '', j.ob || ''].filter(Boolean).join(' ');
  if (ob) t.append(el('p', { className: 'ob', textContent: ob }));
  poe(x, y);
}

// ---- calendário de um ano ----
/** Desenha o ano no svg; devolve a geometria para achar o jogo sob o ponteiro. so = índice da competição em destaque (ou null). */
export function calendario(svg, r, largura, so) {
  const P = pilhas(r), le = letras(r), n = P.length, W = Math.max(n * 13, largura), c = W / n, q = c - 2, alt = Math.max(4, ...P.map((p) => p.length)), H = alt * c, y = (k) => H - (k + 1) * c + 1;
  let h = '';
  P.forEach((p, s) => {
    h += `<rect class="col" data-s="${s}" x="${s * c}" y="0" width="${c}" height="${H + 24}" fill="transparent"/><rect x="${s * c + 1}" y="${H - 2}" width="${q}" height="2" fill="var(--border)" pointer-events="none"/>`;
    p.forEach((j, k) => {
      const on = so === j.i ? ' on' : '';
      h += `<rect class="q${on}" data-k="${s}-${k}" x="${s * c + 1}" y="${y(k) - 2}" width="${q}" height="${q}" rx="${Math.min(4, q / 4)}" stroke="var(--cal-bor)" stroke-width=".75" fill="var(--ct${j.t})" pointer-events="none"/>`
        + `<text class="let${on}" x="${s * c + c / 2}" y="${y(k) - 2 + q / 2}" dy=".36em" text-anchor="middle" font-size="${Math.min(14, q * 0.72)}" style="fill:${tinta(j.t)}">${le[j.i]}</text>`;
    });
  });
  for (let m = 0; m < 12; m++) { const x = sem(r.a, (Date.UTC(r.a, m, 1) - j1(r.a)) / DMS) * c; h += `<line x1="${x}" x2="${x}" y1="${H}" y2="${H + 22}" stroke="var(--border)"/><text x="${x + 5}" y="${H + 18}" font-size="13">${MES[m]}</text>`; }
  svg.setAttribute('viewBox', `0 0 ${W} ${H + 24}`); svg.style.width = `${W}px`; svg.style.height = `${H + 24}px`; svg.innerHTML = h; svg.classList.toggle('fora', so != null);
  return { c, H };
}

/** Faixa pequena de um ano (só desenho; a dica é calculada pela posição). */
export function faixa(r, alt) {
  const P = pilhas(r), n = P.length, a = Math.max(alt || 3, ...P.map((p) => p.length)), C = Array(10).fill('');
  P.forEach((p, s) => p.forEach((j, k) => { C[j.t] += `M${s * 10 + 0.7} ${(a - k - 1) * 10 + 0.7}h8.6v8.6h-8.6z`; }));
  return `<svg class="cal-svg" viewBox="0 0 540 ${a * 10 + 9}" aria-hidden="true"><path d="M0 ${a * 10 + 2}h${n * 10}" stroke="var(--border)" stroke-width="1.5"/>`
    + `<path d="${MES.map((_, m) => `M${sem(r.a, (Date.UTC(r.a, m, 1) - j1(r.a)) / DMS) * 10} ${a * 10 + 2}v7`).join('')}" stroke="var(--muted)" stroke-width="1"/>`
    + `${C.map((d, t) => d && `<path d="${d}" fill="var(--ct${t})" stroke="var(--cal-bor)" stroke-width=".5"/>`).join('')}</svg>`;
}
/** Jogo sob o ponteiro numa faixa pequena. */
export function jogoNaFaixa(svg, r, e) {
  const q = svg.getBoundingClientRect(), u = 540 / q.width, s = Math.floor((e.clientX - q.left) * u / 10), k = Math.floor((svg.viewBox.baseVal.height - 9 - (e.clientY - q.top) * u) / 10);
  return jogos(r).filter((j) => j.s === s)[k];
}

// ---- jogos por ano (linhas) ----
export const A1 = 2026;
const f1 = (n) => n.toFixed(1);
/** Série de um clube: [{a, t, o}] do primeiro ano até 2026 (anos sem jogo = 0). */
export function serie(d, c) {
  d._s ??= {};
  return (d._s[c] ??= (() => { const L = d.res[c], S = []; for (let a = L[0][0]; a <= A1; a++) { const r = d.anos[c][a]; S.push({ a, t: r ? r[1] : 0, o: r ? r[2] : 0 }); } return S; })());
}
/** Gráfico de linhas: total e oficiais. pq = pequeno (multiplos); marca = ano marcado com linha vertical. */
export function evSvg(d, c, W, H, pq, A0, YM, marca) {
  const S = serie(d, c), m = pq ? { l: 30, r: 10, t: 8, b: 22 } : { l: 40, r: 78, t: 14, b: 28 }, pw = W - m.l - m.r;
  const x = (a) => m.l + (a - A0) / (A1 - A0) * pw, y = (v) => H - m.b - v / YM * (H - m.t - m.b), fs = pq ? 11 : 12, sw = pq ? 1.5 : 2;
  let h = '';
  for (let v = 0; v <= YM; v += pq ? 40 : 20) h += `<line x1="${m.l}" x2="${W - m.r}" y1="${f1(y(v))}" y2="${f1(y(v))}" stroke="var(--border)"${v ? ' stroke-dasharray="2 3"' : ''}/><text x="${m.l - 6}" y="${f1(y(v))}" dy=".35em" text-anchor="end" font-size="${fs}">${v}</text>`;
  const px = pq ? (pw < 260 ? 40 : 20) : (pw < 520 ? 20 : 10);
  for (let a = Math.ceil(A0 / 10) * 10; a <= A1; a += px) h += `<line x1="${f1(x(a))}" x2="${f1(x(a))}" y1="${H - m.b}" y2="${H - m.b + 4}" stroke="var(--muted)"/><text x="${f1(x(a))}" y="${H - m.b + (pq ? 16 : 20)}" text-anchor="middle" font-size="${fs}">${a}</text>`;
  if (marca) h += `<line x1="${f1(x(marca))}" x2="${f1(x(marca))}" y1="${m.t}" y2="${H - m.b}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  const P = (k, L) => L.map((s, i) => `${i ? 'L' : 'M'}${f1(x(s.a))} ${f1(y(s[k]))}`).join(''), pa = parcial(c, A1);
  h += `<path d="${P('t', S)}${S.slice().reverse().map((s) => `L${f1(x(s.a))} ${f1(y(s.o))}`).join('')}Z" fill="var(--ev-t)" opacity=".2"/>`;
  h += `<path d="${P('o', S)}" fill="none" stroke="var(--ev-o)" stroke-width="${sw}" stroke-linejoin="round"/><path d="${P('t', pa ? S.slice(0, -1) : S)}" fill="none" stroke="var(--ev-t)" stroke-width="${sw}" stroke-linejoin="round"/>`;
  if (pa) h += `<path d="${P('t', S.slice(-2))}" fill="none" stroke="var(--ev-t)" stroke-width="${sw}" stroke-dasharray="3 3"/>`;
  if (!pq) {
    const u = S[S.length - 1]; let yt = y(u.t), yo = y(u.o);
    if (yo - yt < 16) { const md = (yt + yo) / 2; yt = md - 8; yo = md + 8; }
    h += `<text x="${f1(x(A1) + 8)}" y="${f1(yt)}" dy=".35em" font-size="13" style="fill:var(--fg)">Total</text><text x="${f1(x(A1) + 8)}" y="${f1(yo)}" dy=".35em" font-size="13" style="fill:var(--fg)">Oficiais</text>`;
  }
  h += `<g class="cruz" visibility="hidden" pointer-events="none"><line y1="${m.t}" y2="${H - m.b}" stroke="var(--fg)"/><circle r="4.5" fill="var(--ev-t)" stroke="var(--card)" stroke-width="2"/><circle r="4.5" fill="var(--ev-o)" stroke="var(--card)" stroke-width="2"/></g>`;
  return `<svg class="evg" data-c="${c}" data-l="${m.l}" data-pw="${pw}" data-mt="${m.t}" data-mb="${m.b}" data-a0="${A0}" data-ym="${YM}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" tabindex="0" role="img" aria-label="Jogos por ano do ${esc(d.nome[c])}, de ${S[0].a} a ${A1}: total e oficiais. Use as setas para percorrer os anos e Enter para abrir um ano semana a semana.">${h}</svg>`;
}
export function evAno(d, v, e) {
  const q = v.getBoundingClientRect(), u = v.viewBox.baseVal.width / q.width, S = serie(d, v.dataset.c), A0 = +v.dataset.a0;
  return Math.max(S[0].a, Math.min(A1, Math.round(A0 + ((e.clientX - q.left) * u - +v.dataset.l) / +v.dataset.pw * (A1 - A0))));
}
export function evMostra(d, v, a, cx, cy, mouse) {
  const c = v.dataset.c, s = serie(d, c).find((z) => z.a === a); if (!s) return;
  v.dataset.k = a;
  const H = v.viewBox.baseVal.height, mt = +v.dataset.mt, mb = +v.dataset.mb, A0 = +v.dataset.a0, YM = +v.dataset.ym;
  const X = +v.dataset.l + (a - A0) / (A1 - A0) * +v.dataset.pw, Y = (n) => H - mb - n / YM * (H - mt - mb), g = v.querySelector('.cruz'), [ln, ct, co] = g.children;
  document.querySelectorAll('.cruz').forEach((z) => z.setAttribute('visibility', 'hidden')); g.setAttribute('visibility', 'visible');
  ln.setAttribute('x1', X); ln.setAttribute('x2', X); ct.setAttribute('cx', X); ct.setAttribute('cy', Y(s.t)); co.setAttribute('cx', X); co.setAttribute('cy', Y(s.o));
  const t = dica(), sq = (cor) => { const i = el('i', { className: 'cal-ic' }); i.style.background = `var(${cor})`; i.style.width = i.style.height = '12px'; return i; };
  t.replaceChildren(el('strong', { textContent: `${d.nome[c]} em ${a}` }));
  if (!s.t) t.append(el('p', { className: 'ob', textContent: 'Nenhum jogo registrado neste ano.' }));
  else {
    t.append(el('div', { className: 'lin' }, sq('--ev-t'), el('span', { textContent: `${s.t} ${s.t === 1 ? 'jogo' : 'jogos'} no total` })),
      el('div', { className: 'lin' }, sq('--ev-o'), el('span', { textContent: `${s.o} ${s.o === 1 ? 'oficial' : 'oficiais'}` })),
      el('p', { className: 'ob', textContent: `${s.t - s.o} não ${s.t - s.o === 1 ? 'oficial' : 'oficiais'}: amistosos, torneios amistosos e Torneio Início.${parcial(c, a) ? ' Faltam os amistosos de 2026.' : ''}` }));
    if (mouse) t.append(el('p', { className: 'ob', textContent: 'Clique para ver o ano semana a semana.' }));
  }
  poe(cx, cy);
}
export const evSome = () => { document.querySelectorAll('.cruz').forEach((z) => z.setAttribute('visibility', 'hidden')); esconde(); };

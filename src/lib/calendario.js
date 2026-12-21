// Seção Calendário Histórico: leitura, em tempo de build, dos jogos de 26 clubes desde a fundação (data_calendario/, exportada do projeto
// jogos-12-grandes por exportar_site.py; não é tocada pelo Job B). Fonte principal: Futebol80; 2026 dos dados deste site e da Wikipédia.
import fs from 'node:fs';
import path from 'node:path';
import { ESCUDOS } from '../config.js';

const DIR = path.join(process.cwd(), 'data_calendario');
const ler = (nome) => { try { return fs.readFileSync(path.join(DIR, nome), 'utf-8').replace(/^\uFEFF/, ''); } catch { return ''; } };

export const meta = JSON.parse(ler('meta.json') || '{}');
export const temDados = Array.isArray(meta.times) && meta.times.length > 0;
/** { slug: [[ano, total, oficiais, jogos por tipo...]] } — sem W.O. */
export const resumo = JSON.parse(ler('resumo.json') || '{}');
export const SLUGS = temDados ? meta.times.map((t) => t[0]) : [];
export const lerClube = (slug) => ler(`clubes/${slug}.json`);
export const caminhoPlanilha = path.join(DIR, 'planilha.xlsx');

// nome aqui -> nome no índice de escudos do site (mesmo clube)
const ALIAS = { Botafogo: 'Botafogo-RJ', 'Vitória': 'Vitória-BA' };
let indiceEscudos = {};
try { indiceEscudos = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'escudos.json'), 'utf-8')); } catch { /* sem índice */ }

/** O que todas as páginas usam no navegador: times, grupos, tipos, escudos e o resumo por ano. */
export function indiceNavegador() {
  const escudos = ESCUDOS ? Object.fromEntries(meta.times.map(([, n]) => [n, indiceEscudos[ALIAS[n] ?? n]]).filter(([, e]) => e)) : {};
  return { times: meta.times, grupos: meta.grupos, tipos: meta.tipos, lido_em: meta.lido_em, escudos, res: resumo };
}

/** Médias por clube e por ano, em cada década, para um grupo (0 = 12 grandes, 1 = outros 14): { decadas: [[rótulo, [média por tipo...], total]] }.
 *  Divisor = clubes do grupo x anos da década em que o clube já existia (ano >= primeiro ano com jogo), como na planilha. */
export function mediasPorDecada(grupo) {
  const clubes = meta.times.filter((t) => t[2] === grupo).map((t) => t[0]);
  const primeiro = Object.fromEntries(clubes.map((c) => [c, resumo[c][0][0]]));
  const ult = meta.ultimo;
  const out = [];
  for (let d = Math.floor(meta.primeiro / 10) * 10; d <= ult; d += 10) {
    const fim = Math.min(d + 9, ult);
    let div = 0; const soma = Array(meta.tipos.length).fill(0);
    for (const c of clubes) {
      for (let a = Math.max(d, primeiro[c]); a <= fim; a++) div++;
      for (const r of resumo[c]) if (r[0] >= d && r[0] <= fim) r.slice(3).forEach((v, i) => { soma[i] += v; });
    }
    if (!div) continue;
    const m = soma.map((v) => v / div);
    out.push([fim === d + 9 ? `${d}–${String(d + 9).slice(2)}` : `${d}–${String(fim).slice(2)}`, m, m.reduce((a, b) => a + b, 0)]);
  }
  return out;
}

/** Totais por clube (para a página Como é feito). */
export function totaisPorClube() {
  return meta.times.map(([c, n, g]) => {
    const R = resumo[c];
    return { c, n, g, primeiro: R[0][0], total: R.reduce((a, r) => a + r[1], 0), oficiais: R.reduce((a, r) => a + r[2], 0) };
  });
}

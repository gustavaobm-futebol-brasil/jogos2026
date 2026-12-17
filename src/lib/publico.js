// Seção Público: leitura, em tempo de build, da série histórica de público do Brasileirão (data_publico/, exportada do projeto
// "Público Brasileirão" por scratch/exportar_site.py; não é tocada pelo Job B).
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'data_publico');
const ler = (nome) => { try { return fs.readFileSync(path.join(DIR, nome), 'utf-8').replace(/^﻿/, ''); } catch { return ''; } };

export const meta = JSON.parse(ler('meta.json') || '{}');
const linhas = ler('jogos.csv').split('\n').slice(1).filter(Boolean).map((l) => l.split(','));
export const temDados = linhas.length > 0;

const CONF = { '': 0, boa: 1, media: 2, fraca: 3 };

/** Dados para o navegador: { clubes: [nomes], jogos: [[ano, mandante, visitante, público|null, projeção|null, confiança 0-3]] }.
 *  Público 0 = portão fechado. Clubes em ordem alfabética; mandante e visitante viram índices dessa lista. */
export function jogosCompactos() {
  const nomes = [...new Set(linhas.flatMap((l) => [l[2], l[3]]))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const idx = new Map(nomes.map((n, i) => [n, i]));
  const num = (x) => (x === '' ? null : Number(x));
  return { clubes: nomes, jogos: linhas.map((l) => [Number(l[0]), idx.get(l[2]), idx.get(l[3]), num(l[4]), num(l[5]), CONF[l[6]] ?? 0]) };
}

/** Cobertura por década para a página "Como é feito": jogos, com público, projetados, portões fechados e sem dado. */
export function coberturaPorDecada() {
  const por = {};
  for (const l of linhas) {
    const d = Math.floor(Number(l[0]) / 10) * 10;
    const a = (por[d] ??= { jogos: 0, publico: 0, projetados: 0, fechados: 0, sem: 0, anos: new Set() });
    a.jogos++; a.anos.add(Number(l[0]));
    if (l[4] === '0') a.fechados++;
    else if (l[4] !== '') a.publico++;
    else if (l[5] !== '') a.projetados++;
    else a.sem++;
  }
  return Object.entries(por).map(([d, a]) => ({ decada: Number(d), ...a, anos: [...a.anos].sort() }));
}

/** Cobertura por ano (confirmado, projetado) para citar anos de lacuna. */
export function coberturaPorAno() {
  const por = {};
  for (const l of linhas) {
    const a = (por[l[0]] ??= { jogos: 0, publico: 0, projetados: 0 });
    a.jogos++;
    if (l[4] !== '' && l[4] !== '0') a.publico++; else if (l[4] === '' && l[5] !== '') a.projetados++;
  }
  return por;
}

/** JSON para embutir num <script type="application/json"> sem fechar a tag por acidente. */
export const jsonEmbutido = (x) => JSON.stringify(x).replace(/</g, '\\u003c');

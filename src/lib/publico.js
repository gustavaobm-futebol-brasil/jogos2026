// Seção Público: leitura, em tempo de build, da série histórica de público do Brasileirão (data_publico/, exportada do projeto
// "Público Brasileirão" por scratch/exportar_site.py; não é tocada pelo Job B).
import fs from 'node:fs';
import path from 'node:path';
import { ESCUDOS } from '../config.js';

const DIR = path.join(process.cwd(), 'data_publico');
const ler = (nome) => { try { return fs.readFileSync(path.join(DIR, nome), 'utf-8').replace(/^﻿/, ''); } catch { return ''; } };

export const meta = JSON.parse(ler('meta.json') || '{}');
const linhas = ler('jogos.csv').split('\n').slice(1).filter(Boolean).map((l) => l.split(','));
export const temDados = linhas.length > 0;

// Clubes cujo nome aqui difere do nome no índice de escudos do site (mesmo clube; só os casos conhecidos, o resto fica com o monograma).
const ALIAS = {
  'Atlético-PR': 'Athletico-PR', 'Botafogo': 'Botafogo-RJ', 'Bragantino': 'Bragantino-SP', 'Portuguesa': 'Portuguesa-SP', 'Vitória': 'Vitória-BA',
  'Villa Nova-MG': 'Villa Nova', 'Auto Esporte': 'Auto Esporte-PB', 'Brasil': 'Brasil de Pelotas', 'Sampaio Corrêa': 'Sampaio Correa-MA',
  'XV de Jaú': 'XV Jaú', 'Fast': 'Fast Clube', 'Moto Clube': 'Moto Club', 'Desportiva': 'Desportiva Ferroviária', 'Colatina': 'CTE Colatina',
  'América-RN': 'América SAF-RN', 'Barueri': 'Grêmio Prudente', 'Inter de Santa Maria': 'Internacional-SM', 'River': 'River-PI',
  'Campo Grande': 'Campo Grande-RJ', 'Nacional': 'Nacional-AM', 'Rio Branco': 'Rio Branco-ES', 'São José': 'São José-SP', 'Juventus': 'Juventus-SP',
  'Guarany': 'Guarany de Sobral', 'Fluminense-BA': 'Fluminense de Feira',
};
let indiceEscudos = {};
try { indiceEscudos = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'escudos.json'), 'utf-8')); } catch { /* sem índice */ }
// Escudos só desta seção (clubes que o índice do site não tem), com o nome usado aqui: { nome: [slug, escuro] }; imagens em public/escudos/.
try { Object.assign(indiceEscudos, JSON.parse(ler('escudos_extra.json'))); } catch { /* sem extras */ }

const CONF = { '': 0, boa: 1, media: 2, fraca: 3 };

/** Dados para o navegador: { clubes: [nomes], escudos: { nome: [slug, escuro] }, jogos: [[ano, mandante, visitante, público|null, projeção|null, confiança 0-3]] }.
 *  Público 0 = portão fechado. Clubes em ordem alfabética; mandante e visitante viram índices dessa lista. */
export function jogosCompactos() {
  const nomes = [...new Set(linhas.flatMap((l) => [l[2], l[3]]))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const idx = new Map(nomes.map((n, i) => [n, i]));
  const num = (x) => (x === '' ? null : Number(x));
  // escudos: { nome usado aqui: [slug, escuro] }, só dos clubes que têm; vazio com o interruptor ESCUDOS desligado
  const escudos = ESCUDOS ? Object.fromEntries(nomes.map((n) => [n, indiceEscudos[ALIAS[n] ?? n]]).filter(([, e]) => e)) : {};
  return { clubes: nomes, escudos, jogos: linhas.map((l) => [Number(l[0]), idx.get(l[2]), idx.get(l[3]), num(l[4]), num(l[5]), CONF[l[6]] ?? 0]) };
}

/** Explorador de jogos: os dados compactos mais placar, estádio, fase, renda e fonte de cada jogo (data_publico/detalhes.json, na mesma ordem
 *  do jogos.csv). Cada jogo: [ano, mandante, visitante, público, projeção, confiança, data, gols mandante, gols visitante, estádio, grupo de fase,
 *  fase, renda, moeda, público total, fonte]; estádio, grupo de fase e fonte são índices das listas de mesmo nome. */
export function jogosDetalhados() {
  const d = JSON.parse(ler('detalhes.json') || '{"estadios":[],"fases":[],"fontes":[],"jogos":[]}');
  if (d.jogos.length !== linhas.length) throw new Error(`data_publico: detalhes.json (${d.jogos.length}) e jogos.csv (${linhas.length}) fora de sincronia; reexporte os dois`);
  const base = jogosCompactos();
  return { clubes: base.clubes, escudos: base.escudos, estadios: d.estadios, fases: d.fases, fontes: d.fontes,
    jogos: base.jogos.map((j, i) => [...j, linhas[i][1], ...d.jogos[i]]) };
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

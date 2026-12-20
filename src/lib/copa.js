// Seção Copa do Mundo: leitura, em tempo de build, da pontuação dos convocados (data_copa/, exportada do "Projeto Copa do Mundo"
// por exportar_site.py; não é tocada pelo Job B). Só totais por jogador: a lista de jogos de clube do Transfermarkt não vem para cá.
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'data_copa');
const ler = (nome) => { try { return fs.readFileSync(path.join(DIR, nome), 'utf-8').replace(/^\uFEFF/, ''); } catch { return ''; } };
// CSV simples (nenhum campo exportado tem vírgula: os nomes de clubes e jogadores do TM não usam)
const tabela = (nome) => ler(nome).split('\n').slice(1).filter(Boolean).map((l) => l.replace(/\r$/, '').split(','));

export const meta = JSON.parse(ler('meta.json') || '{}');
const SEL = tabela('selecoes.csv'), JOG = tabela('jogadores.csv'), JOGOS = tabela('jogos.csv');
export const temDados = SEL.length > 0 && JOG.length > 0;
const n = Number;

/** Tudo o que as páginas usam no navegador, em listas compactas (ver os índices em scripts/copa.js). */
export function dadosCompactos() {
  return {
    copas: meta.copas, janela: meta.janela, cortes: meta.cortes_quartis,
    // [copa, seleção, convocados, média, soma, top 11, jogos, minutos, posição esperada, posição final, fase esperada, fase alcançada]
    sel: SEL.map((r) => [n(r[0]), r[1], n(r[2]), n(r[3]), n(r[4]), n(r[5]), n(r[6]), n(r[7]), n(r[8]), n(r[9]), r[10], r[11]]),
    // [copa, seleção, número, posição, jogador, clube na Copa, jogos, minutos, pontos, pontos por 90 min, jogos pela seleção]
    jog: JOG.map((r) => [n(r[0]), r[1], n(r[2]), r[3], r[4], r[5], n(r[6]), n(r[7]), n(r[8]), n(r[9]), n(r[10])]),
    // [copa, data, fase, seleção A, gols A, gols B, seleção B, pênaltis "a-b" ou "", média A, média B]
    jogos: JOGOS.map((r) => [n(r[0]), r[1], r[2], r[3], n(r[4]), n(r[5]), r[6], r[7], n(r[8]), n(r[9])]),
  };
}

/** Números para o texto das páginas (em tempo de build). */
export function resumo() {
  const porCopa = Object.fromEntries((meta.copas || []).map((c) => [c, { selecoes: 0, jogadores: 0 }]));
  for (const r of SEL) porCopa[r[0]].selecoes++;
  for (const r of JOG) porCopa[r[0]].jogadores++;
  return { porCopa, jogadores: JOG.length, jogos: JOGOS.length, selecoes: new Set(SEL.map((r) => r[1])).size };
}

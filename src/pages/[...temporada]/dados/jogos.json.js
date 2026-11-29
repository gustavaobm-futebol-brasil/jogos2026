import { jogosCompactos, rotasTemporada } from '../../../lib/dados.js';

export function getStaticPaths() { return rotasTemporada(); }

// Alimenta o explorador de jogos no navegador; gerado no build a partir de data/jogos.csv.
export function GET({ props }) {
  return new Response(JSON.stringify(jogosCompactos(props.ano)), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

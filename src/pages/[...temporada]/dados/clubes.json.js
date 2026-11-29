import { clubesPorCompeticao, rotasTemporada } from '../../../lib/dados.js';

export function getStaticPaths() { return rotasTemporada(); }

// Alimenta a página de clubes (filtro por competição); gerado no build a partir de data/jogos.csv.
export function GET({ props }) {
  return new Response(JSON.stringify(clubesPorCompeticao(props.ano)), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

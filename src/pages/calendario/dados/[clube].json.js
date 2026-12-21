import { CALENDARIO } from '../../../config.js';
import { SLUGS, lerClube } from '../../../lib/calendario.js';

// Um arquivo por clube (~150 KB): os jogos de todos os anos e o início e fim de cada competição. Só é carregado quando o clube é escolhido.
export function getStaticPaths() {
  return (CALENDARIO ? SLUGS : []).map((clube) => ({ params: { clube } }));
}
export function GET({ params }) {
  return new Response(lerClube(params.clube), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

import { CALENDARIO } from '../../../config.js';
import { temDados, indiceNavegador } from '../../../lib/calendario.js';

// Times, tipos, escudos e o resumo por ano dos 26 clubes (~150 KB; o navegador guarda em cache entre as abas).
export function GET() {
  const dados = CALENDARIO && temDados ? indiceNavegador() : { times: [], grupos: [], tipos: [], escudos: {}, res: {} };
  return new Response(JSON.stringify(dados), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

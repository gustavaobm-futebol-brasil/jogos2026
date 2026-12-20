import { COPA } from '../../config.js';
import { dadosCompactos, temDados } from '../../lib/copa.js';

// Alimenta as páginas de /copa (um arquivo só, ~300 KB; o navegador guarda em cache entre as abas).
export function GET() {
  const dados = COPA && temDados ? dadosCompactos() : { copas: [], janela: {}, cortes: {}, sel: [], jog: [], jogos: [] };
  return new Response(JSON.stringify(dados), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

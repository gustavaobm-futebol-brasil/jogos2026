import { PUBLICO } from '../../config.js';
import { jogosDetalhados } from '../../lib/publico.js';

// Alimenta /publico/jogos (explorador jogo a jogo); arquivo à parte para as outras páginas da seção não baixarem os detalhes.
export function GET() {
  const dados = PUBLICO ? jogosDetalhados() : { clubes: [], escudos: {}, estadios: [], fases: [], fontes: [], jogos: [] };
  return new Response(JSON.stringify(dados), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

import { PUBLICO } from '../../config.js';
import { jogosCompactos } from '../../lib/publico.js';

// Alimenta /publico e /publico/grupo: um jogo por linha, com clubes como índices (ver jogosCompactos).
export function GET() {
  const dados = PUBLICO ? jogosCompactos() : { clubes: [], escudos: {}, jogos: [] };
  return new Response(JSON.stringify(dados), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

import fs from 'node:fs';
import { CALENDARIO } from '../../config.js';
import { temDados, caminhoPlanilha } from '../../lib/calendario.js';

// A planilha completa (jogos por clube, ano e competição; início e fim de cada edição), para baixar.
export function GET() {
  if (!CALENDARIO || !temDados || !fs.existsSync(caminhoPlanilha)) return new Response('', { status: 404 });
  return new Response(fs.readFileSync(caminhoPlanilha), {
    headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="jogos_26_clubes_por_ano.xlsx"' },
  });
}

// Seção Público: contas do navegador. Um jogo é [ano, mandante, visitante, público|null, projeção|null, confiança];
// público 0 = portão fechado (fica fora das médias); projeção só existe onde não há público confirmado.

export const decadaDe = (ano) => Math.floor(ano / 10) * 10;

/** Agrupa os jogos que passam em `quais` pela `chave` (ano ou década). Por chave:
 *  n jogos, c com público confirmado (>0), sc soma, pr projetados, sp soma das projeções, z portões fechados, ruim = projeções de confiança fraca. */
export function agregar(jogos, quais, chave) {
  const m = new Map();
  for (const j of jogos) {
    if (!quais(j)) continue;
    const k = chave(j);
    let a = m.get(k);
    if (!a) m.set(k, (a = { n: 0, c: 0, sc: 0, pr: 0, sp: 0, z: 0, ruim: 0 }));
    a.n++;
    if (j[3] != null) { if (j[3] > 0) { a.c++; a.sc += j[3]; } else a.z++; }
    else if (j[4] != null) { a.pr++; a.sp += j[4]; if (j[5] === 3) a.ruim++; }
  }
  return m;
}

/** Média por jogo: só confirmado, ou confirmado + projeção. null se não há jogo. */
export function media(a, comProjecao) {
  if (!a) return null;
  const n = comProjecao ? a.c + a.pr : a.c;
  return n ? (a.sc + (comProjecao ? a.sp : 0)) / n : null;
}

/** Junta duas agregações da mesma chave (ex.: mandante do grupo contra os dois tipos de visitante). */
export function somar(...ags) {
  const out = new Map();
  for (const ag of ags) for (const [k, a] of ag) {
    const t = out.get(k) || { n: 0, c: 0, sc: 0, pr: 0, sp: 0, z: 0, ruim: 0 };
    for (const f of Object.keys(t)) t[f] += a[f];
    out.set(k, t);
  }
  return out;
}

/** Categorias do eixo: anos de `de` a `ate`, ou as décadas que eles tocam. */
export function categorias(de, ate, porDecada) {
  const out = [];
  if (porDecada) for (let d = decadaDe(de); d <= decadaDe(ate); d += 10) out.push(d);
  else for (let a = de; a <= ate; a++) out.push(a);
  return out;
}

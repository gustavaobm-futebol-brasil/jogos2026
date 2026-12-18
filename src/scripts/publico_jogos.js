// Explorador jogo a jogo da seção Público (/publico/jogos). Os filtros vão para o endereço, para dar para compartilhar o recorte.
import { h, fmtInt } from './util.js';
import { definirEscudos, escudoEl } from './escudos.js';

const $ = (id) => document.getElementById(id);
const PASSO = 50;
// posições de cada jogo (ver jogosDetalhados em lib/publico.js)
const ANO = 0, MAN = 1, VIS = 2, PUB = 3, PROJ = 4, CONF = 5, DATA = 6, GM = 7, GV = 8, EST = 9, GRUPO = 10, FASE = 11, RENDA = 12, MOEDA = 13, TOTAL = 14, FONTE = 15;
const CONFIANCA = ['', 'boa', 'média', 'fraca'];
const CAMPOS = { clube: 'f-clube', adv: 'f-adv', mando: 'f-mando', estadio: 'f-estadio', de: 'f-de', ate: 'f-ate', fase: 'f-fase', publico: 'f-proj', ordem: 'f-ord' };
const ORDEM_FASES = ['Final', 'Semifinal', 'Quartas de final', 'Oitavas de final', 'Fase final (grupos)', 'Repescagem', '1ª fase', '2ª fase', '3ª fase', '4ª fase', 'Pontos corridos', 'Outras'];

let D, idx, lista = [], mostrados = PASSO, padrao = {};

const opcao = (valor, texto) => h('option', { value: valor, text: texto ?? valor });
const comProjecao = () => $('f-proj').value === 'proj';
/** Público que conta: o confirmado; se não houver e o filtro deixar, o projetado. null = sem dado; 0 = portões fechados. */
const publicoDe = (j) => (j[PUB] != null ? j[PUB] : comProjecao() ? j[PROJ] : null);
const chaveData = (j) => (j[DATA] ? j[DATA].split('/').reverse().join('') : `${j[ANO]}0000`);
/** Rótulo curto da fonte do público: vale a primeira citada no texto (várias citam a Placar depois, só pela renda ou como divergência). */
const FONTES = [[/boletim financeiro|border[oô]/i, 'Borderô (CBF)'], [/placar/i, 'Placar'], [/futp[eé]dia/i, 'Futpédia'], [/wikip[eé]dia/i, 'Wikipédia'],
  [/bola na [aá]rea/i, 'Bola na Área'], [/netvasco|galop[eé]dia|flaestat|fluz[aã]o|di[aá]rio celeste|usu[aá]rio/i, 'Outra fonte']];
function fonteCurta(t) {
  let melhor = null;
  for (const [rx, nome] of FONTES) { const i = t.search(rx); if (i >= 0 && (!melhor || i < melhor.i)) melhor = { i, nome }; }
  return melhor ? melhor.nome : t ? 'Outra fonte' : '';
}
const nomeFase = (f) => f.replace(/\b([1-4])a fase/g, '$1ª fase').replace(/\b([12])o turno/g, '$1º turno').replace(/^[a-z]/, (c) => c.toUpperCase());
const dinheiro = (v, moeda) => (v == null ? '' : `${moeda} ${fmtInt.format(v)}`.trim());

fetch('/publico/explorador.json').then((r) => r.json()).then((d) => {
  D = d;
  definirEscudos(d.escudos);
  idx = new Map(d.clubes.map((c, i) => [c, i]));
  $('f-clube').append(...d.clubes.map((c) => opcao(c)));
  const porEstadio = new Map();
  for (const j of d.jogos) porEstadio.set(j[EST], (porEstadio.get(j[EST]) || 0) + 1);
  $('f-estadio').append(...[...porEstadio].filter(([e]) => d.estadios[e]).sort((a, b) => d.estadios[a[0]].localeCompare(d.estadios[b[0]], 'pt-BR'))
    .map(([e, n]) => opcao(d.estadios[e], `${d.estadios[e]} (${fmtInt.format(n)})`)));
  const anos = [...new Set(d.jogos.map((j) => j[ANO]))].sort((a, b) => a - b);
  $('f-de').append(...anos.map((a) => opcao(String(a))));
  $('f-ate').append(...anos.map((a) => opcao(String(a))));
  $('f-fase').append(...ORDEM_FASES.filter((f) => d.fases.includes(f)).map((f) => opcao(f)));
  $('f-de').value = String(anos[0]);
  $('f-ate').value = String(anos.at(-1));
  padrao = Object.fromEntries(Object.entries(CAMPOS).map(([k, id]) => [k, $(id).value]));

  const params = new URLSearchParams(location.search);
  for (const [k, id] of Object.entries(CAMPOS)) if (params.has(k)) definir(id, params.get(k));
  adversarios();
  if (params.has('adv')) definir('f-adv', params.get('adv'));
  aplicar();
});

/** Só aceita valor que existe no seletor (endereço com nome errado não deixa o filtro em branco). */
function definir(id, v) {
  if ([...$(id).options].some((o) => o.value === v)) $(id).value = v;
}

/** Opções de "Contra": só quem de fato enfrentou o clube escolhido, com o número de jogos. */
function adversarios() {
  const c = idx.get($('f-clube').value), atual = $('f-adv').value;
  const n = new Map();
  if (c != null) for (const j of D.jogos) {
    const o = j[MAN] === c ? j[VIS] : j[VIS] === c ? j[MAN] : null;
    if (o != null) n.set(o, (n.get(o) || 0) + 1);
  }
  $('f-adv').replaceChildren(opcao('', 'Qualquer adversário'),
    ...[...n].sort((a, b) => D.clubes[a[0]].localeCompare(D.clubes[b[0]], 'pt-BR')).map(([o, q]) => opcao(D.clubes[o], `${D.clubes[o]} (${q})`)));
  definir('f-adv', atual);
  $('f-adv').disabled = $('f-mando').disabled = c == null;
  if (c == null) { $('f-adv').value = ''; $('f-mando').value = ''; }
}

function aplicar() {
  const c = idx.get($('f-clube').value), adv = idx.get($('f-adv').value), mando = $('f-mando').value;
  const est = $('f-estadio').value ? D.estadios.indexOf($('f-estadio').value) : null;
  const fase = $('f-fase').value ? D.fases.indexOf($('f-fase').value) : null;
  let de = Number($('f-de').value), ate = Number($('f-ate').value);
  if (de > ate) [de, ate] = [ate, de];
  lista = D.jogos.filter((j) => {
    if (j[ANO] < de || j[ANO] > ate) return false;
    if (est != null && j[EST] !== est) return false;
    if (fase != null && j[GRUPO] !== fase) return false;
    if (c != null) {
      const casa = j[MAN] === c, fora = j[VIS] === c;
      if (!casa && !fora) return false;
      if ((mando === 'casa' && !casa) || (mando === 'fora' && !fora)) return false;
      if (adv != null && (casa ? j[VIS] : j[MAN]) !== adv) return false;
    }
    return true;
  });
  const ord = $('f-ord').value;
  if (ord === 'maior' || ord === 'menor') {
    const sinal = ord === 'maior' ? -1 : 1;
    // sem dado e portões fechados vão para o fim nas duas ordens
    lista.sort((a, b) => {
      const x = publicoDe(a), y = publicoDe(b);
      if (!x || !y) return (x ? -1 : 0) + (y ? 1 : 0);
      return sinal * (x - y);
    });
  } else {
    const sinal = ord === 'novos' ? -1 : 1;
    lista.sort((a, b) => sinal * chaveData(a).localeCompare(chaveData(b)));
  }
  mostrados = PASSO;
  gravarEndereco();
  resumo(c, adv);
  tabela();
}

function gravarEndereco() {
  const p = new URLSearchParams();
  for (const [k, id] of Object.entries(CAMPOS)) if ($(id).value !== padrao[k]) p.set(k, $(id).value);
  history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
}

function resumo(c, adv) {
  let n = 0, soma = 0, proj = 0, fechados = 0, maior = null, v = 0, e = 0, dr = 0, gp = 0, gc = 0;
  for (const j of lista) {
    const p = publicoDe(j);
    if (p === 0) fechados++;
    else if (p != null) {
      n++; soma += p;
      if (j[PUB] == null) proj++;
      if (!maior || p > publicoDe(maior)) maior = j;
    }
    if (c != null && j[GM] != null && j[GV] != null) {
      const casa = j[MAN] === c, meus = casa ? j[GM] : j[GV], deles = casa ? j[GV] : j[GM];
      gp += meus; gc += deles;
      if (meus > deles) v++; else if (meus < deles) dr++; else e++;
    }
  }
  const caixa = (valor, rotulo, detalhe) => h('div', { class: 'kpi' }, h('div', { class: 'v', text: valor }), h('div', { class: 'l', text: rotulo }),
    detalhe ? h('div', { class: 'd', text: detalhe }) : null);
  const caixas = [
    caixa(fmtInt.format(lista.length), lista.length === 1 ? 'jogo no recorte' : 'jogos no recorte', fechados ? `${fmtInt.format(fechados)} com portões fechados` : ''),
    caixa(n ? fmtInt.format(Math.round(soma / n)) : '—', 'média de público', n ? `${fmtInt.format(n)} jogos com número${proj ? `, ${fmtInt.format(proj)} projetados` : ''}` : 'sem público no recorte'),
    caixa(maior ? `${fmtInt.format(publicoDe(maior))}${maior[PUB] == null ? '*' : ''}` : '—', 'maior público',
      maior ? `${D.clubes[maior[MAN]]} ${maior[GM] ?? ''} x ${maior[GV] ?? ''} ${D.clubes[maior[VIS]]}, ${maior[DATA] || maior[ANO]}` : ''),
  ];
  if (c != null) caixas.push(caixa(`${v}V ${e}E ${dr}D`, adv != null ? `${D.clubes[c]} contra ${D.clubes[adv]}` : `retrospecto do ${D.clubes[c]}`, `${fmtInt.format(gp)} gols a favor, ${fmtInt.format(gc)} contra`));
  $('resumo').replaceChildren(...caixas);
}

/** Nome que vira filtro ao clicar. */
function filtro(texto, id, filhos) {
  const b = h('button', { type: 'button', class: 'link-filtro', title: `Ver os jogos: ${texto}` }, filhos ?? texto);
  b.addEventListener('click', () => {
    $(id).value = texto;
    if (id === 'f-clube') { $('f-adv').value = ''; adversarios(); }
    aplicar();
    $('filtros').scrollIntoView({ block: 'start' });
  });
  return b;
}
const time = (i, escudoAntes) => {
  const nome = D.clubes[i], esc = escudoEl(nome, 'p');
  return filtro(nome, 'f-clube', h('span', { class: 'eq' }, escudoAntes ? [esc, nome] : [nome, esc]));
};

function linha(j) {
  const p = publicoDe(j), proj = j[PUB] == null && p != null;
  const celPublico = h('td', { class: 'n pg-pub' },
    p == null ? h('span', { class: 'muted', text: '—' }) : p === 0 ? h('span', { class: 'muted', text: 'portões fechados' })
      : h('b', { text: `${fmtInt.format(p)}${proj ? '*' : ''}`, title: proj ? `Projeção a partir da renda (confiança ${CONFIANCA[j[CONF]] || 'não informada'})` : null }),
    j[TOTAL] ? h('small', { text: `total ${fmtInt.format(j[TOTAL])}` }) : null);
  const estadio = D.estadios[j[EST]];
  const fonte = D.fontes[j[FONTE]];
  return h('tr', null,
    h('td', { class: 'pg-data' }, j[DATA] || String(j[ANO]), h('small', { text: nomeFase(j[FASE]) })),
    h('td', { class: 'pg-jogo' },
      h('div', { class: 'pg-placar' }, h('span', { class: 'pg-mand' }, time(j[MAN], false)),
        h('b', { class: 'placar', text: `${j[GM] ?? ''} x ${j[GV] ?? ''}` }), h('span', null, time(j[VIS], true))),
      h('small', null, estadio ? filtro(estadio, 'f-estadio') : 'estádio não informado')),
    celPublico,
    h('td', { class: 'n pg-renda' }, j[RENDA] == null ? h('span', { class: 'muted', text: '—' }) : dinheiro(j[RENDA], j[MOEDA])),
    h('td', { class: 'pg-fonte' }, fonte ? h('small', { title: fonte, text: fonteCurta(fonte) }) : null));
}

function tabela() {
  const cab = h('thead', null, h('tr', null, h('th', { text: 'Data' }), h('th', { text: 'Jogo' }), h('th', { class: 'n', text: 'Público' }),
    h('th', { class: 'n', text: 'Renda' }), h('th', { text: 'Fonte do público' })));
  const corpo = h('tbody', null, lista.length ? lista.slice(0, mostrados).map(linha) : h('tr', null, h('td', { class: 'muted', colspan: 5, text: 'Nenhum jogo com esses filtros.' })));
  $('tabela').replaceChildren(cab, corpo);
  $('mais').hidden = mostrados >= lista.length;
  $('contagem').textContent = lista.length ? `Mostrando ${fmtInt.format(Math.min(mostrados, lista.length))} de ${fmtInt.format(lista.length)} jogos.` : '';
}

for (const id of Object.values(CAMPOS)) $(id).addEventListener('change', () => {
  if (!D) return;
  if (id === 'f-clube') { $('f-adv').value = ''; adversarios(); }
  aplicar();
});
$('mais').addEventListener('click', () => { mostrados += PASSO; tabela(); });
$('limpar').addEventListener('click', () => {
  if (!D) return;
  for (const [k, id] of Object.entries(CAMPOS)) if (k !== 'adv') $(id).value = padrao[k];
  adversarios();
  aplicar();
});

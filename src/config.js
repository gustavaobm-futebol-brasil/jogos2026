// Interruptor dos escudos dos clubes. `false` volta ao layout anterior (sem escudos, sem cartão do clube, sem monograma):
// nada do índice de escudos chega às páginas nem aos JSON. Os arquivos (public/escudos, data/escudos.json) podem ficar.
export const ESCUDOS = true;

// Interruptor dos logos das competições (página Competições). `false` volta ao layout anterior: sem logos, sem índice carregado.
export const LOGOS = true;

// Interruptor dos destaques da última rodada na página inicial. `false` volta à página inicial anterior.
export const DESTAQUES = true;

// Interruptor da seção Base (coortes do Sub-20: src/pages/base/, dados em data_coortes/). `false` tira o item do menu e as páginas
// de /base passam a responder como a 404. Os dados ficam onde estão.
export const BASE = true;

// Interruptor da seção Público (série histórica de público do Brasileirão, 1972-2025: src/pages/publico/, dados em data_publico/). `false` tira o
// item do menu e as páginas de /publico passam a responder como a 404. Os dados ficam onde estão.
export const PUBLICO = true;

// Interruptor da seção Copa do Mundo (pontos dos convocados de 2014 a 2026 pela carreira de clube: src/pages/copa/, dados em data_copa/). `false`
// tira o item do menu e as páginas de /copa passam a responder como a 404. Os dados ficam onde estão.
export const COPA = true;

// Interruptor da seção Calendário Histórico (jogos de 26 clubes desde a fundação, semana a semana: src/pages/calendario/, dados em
// data_calendario/). `false` tira o item do menu e as páginas de /calendario passam a responder como a 404. Os dados ficam onde estão.
export const CALENDARIO = true;

// Nome do site: marca no topo e título das abas.
export const NOME_SITE = 'Público e Renda';

// Temporada mostrada nos endereços sem prefixo (/, /jogos, /clubes...). 'auto' = a mais recente que já tenha JOGOS_PARA_VIRAR jogos
// disputados: a virada de ano acontece sozinha, no primeiro Job B depois do começo dos estaduais, e a temporada anterior continua em
// /<ano>/... Um número (ex.: 2026) fixa a temporada e desliga a virada automática.
// Qualquer outra temporada com ao menos um jogo disputado ganha o seletor no topo e os endereços /<ano>/...
export const TEMPORADA_PADRAO = 'auto';
// Piso do 'auto': a temporada padrão nunca é anterior a esta (e é a usada quando um jogo vem sem a coluna temporada).
export const TEMPORADA_MINIMA = 2026;
// Quantos jogos disputados uma temporada precisa ter para virar a padrão (o primeiro fim de semana dos estaduais não deixa a
// página inicial vazia).
export const JOGOS_PARA_VIRAR = 20;

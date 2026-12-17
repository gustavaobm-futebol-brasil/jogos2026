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

// Nome do site: marca no topo e título das abas. Trocar aqui quando houver um nome sem o ano.
export const NOME_SITE = 'Jogos 2026';

// Temporada mostrada nos endereços sem prefixo (/, /jogos, /clubes...). Quando outra temporada tiver ao menos um jogo disputado,
// aparecem o seletor no topo e os endereços /<ano>/... de cada uma. Virar o site para 2027 = trocar este número.
export const TEMPORADA_PADRAO = 2026;

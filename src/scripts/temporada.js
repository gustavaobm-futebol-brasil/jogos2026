// Prefixo da temporada nos endereços: '' na temporada padrão (src/config.js), '/2027' nas outras.
export const prefixoDe = (caminho) => (/^\/20\d\d(?=\/|\.html$|$)/.exec(caminho) || [''])[0];
/** No navegador: o prefixo da página aberta (os links e o JSON de dados são os da mesma temporada). */
export const PREFIXO = typeof location === 'undefined' ? '' : prefixoDe(location.pathname);

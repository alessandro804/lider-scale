// ═══════════════════════════════════════════════════════════════════════════
// QA · onde o front comeca
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ISTO SUBSTITUI O `pastaDoFront()` QUE EXISTIA NO BACKEND, e a troca e
//   a leva 91 inteira em uma linha. La, a suite precisava SAIR do proprio
//   repositorio e procurar o front em quatro lugares possiveis, porque ela
//   morava num repositorio e testava outro. Quando o front nao estava ao
//   lado, ela dizia PULADA e seguia verde.
//
//   Aqui o front e o proprio repositorio. Nao ha o que procurar e nao ha como
//   pular: ou o arquivo esta, ou a suite reprova.
'use strict';
const path = require('path');
module.exports = { raiz: () => path.join(__dirname, '..') };

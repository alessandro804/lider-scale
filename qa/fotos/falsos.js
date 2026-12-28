// O WhatsApp e a IA de mentira, para o ambiente das fotos da ajuda.
// Nada sai para fora: o servidor local fala com esta porta e so com ela.
'use strict';
const http = require('http');
const QR = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29 29" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h29v29H0z"/><path fill="#111" d="' + desenhoDoQr() + '"/></svg>').toString('base64');
function desenhoDoQr() {
  // desenho parecido com um QR, que nao le nada: foto publica nao leva codigo de verdade
  let d = ''; let s = 7;
  const canto = (x, y) => { for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (i % 6 === 0 || j % 6 === 0 || (i > 1 && i < 5 && j > 1 && j < 5)) d += 'M' + (x + i) + ' ' + (y + j) + 'h1v1h-1z'; };
  canto(2, 2); canto(20, 2); canto(2, 20);
  for (let y = 2; y < 27; y++) for (let x = 2; x < 27; x++) {
    if ((x < 10 && y < 10) || (x > 18 && y < 10) || (x < 10 && y > 18)) continue;
    s = (s * 1103515245 + 12345) % 2147483648; if (s % 100 < 48) d += 'M' + x + ' ' + y + 'h1v1h-1z';
  }
  return d;
}
const LEITURA = {
  resumo: 'A Bela Casa quer sair das planilhas e vender pela internet até março. Gostaram da loja completa e pediram para ver o prazo de entrega de cada etapa. A decisão fica com a Renata e o sócio.',
  combinados: ['Enviar a proposta com o prazo de cada etapa', 'Conversar de novo com o sócio presente'],
  proximo_passo: 'Enviar a proposta e marcar a conversa com o sócio.', temperatura: 'quente',
  objecoes: ['O sócio acha o prazo curto para o fim do ano'],
  sugestoes: [
    { tipo: 'compromisso', titulo: 'Marcar conversa com o sócio', porque: 'A Renata disse que decide junto com ele.', alvo: { titulo: 'Conversa com o sócio da Bela Casa', tipo: 'reuniao', dias: 3, minutos: 45 } },
    { tipo: 'etapa', titulo: 'Mover para Negociação', porque: 'Já falaram de prazo e de forma de pagamento.', alvo: { etapa: 'negociacao' } },
    { tipo: 'follow_up', titulo: 'Lembrar em 2 dias', porque: 'Ficaram de responder sobre o prazo.', alvo: { dias: 2 } },
  ],
};
if (require.main === module) http.createServer((req, res) => {
  let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => {
    const manda = (o) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (/v1\/messages/.test(req.url)) return manda({ type: 'message', content: [{ type: 'text', text: JSON.stringify(LEITURA) }], model: 'prova', stop_reason: 'end_turn', usage: { input_tokens: 900, output_tokens: 300 } });
    if (/connectionState/.test(req.url)) return manda({ instance: { state: 'open' } });
    if (/instance\/(create|connect)/.test(req.url)) return manda({ qrcode: { base64: QR } });
    if (/whatsappNumbers/.test(req.url)) return manda((JSON.parse(b || '{}').numbers || []).map((n) => ({ exists: true, jid: n + '@s.whatsapp.net', number: n })));
    if (/sendText/.test(req.url)) return manda({ key: { id: 'P' + Date.now() + Math.random() } });
    return manda({});
  });
}).listen(8098, '127.0.0.1', () => console.log('falsos no ar'));

module.exports = { QR };

// ═══════════════════════════════════════════════════════════════════════════
// QA · o pedido do documento do cliente repete a acao, e so quando resolve
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTA SUITE GUARDA DUAS COISAS QUE SAO FACEIS DE QUEBRAR SEM PERCEBER.
//
//   A primeira e o fluxo invisivel: a pessoa clica em "Enviar para o cliente",
//   o servidor recusa porque falta o CPF ou CNPJ de quem assina, o pedido de
//   UM campo abre, ela preenche, e o CONTRATO VAI. Sem voltar, sem clicar de
//   novo, sem procurar onde fica o cadastro do negocio. Isso mora no
//   `chamar()`, que e o unico que sabe qual chamada foi recusada e consegue
//   refaze-la, e qualquer tela ganha o comportamento sem escrever uma linha.
//
//   A segunda e mais importante: o pedido SO ABRE QUANDO UM CAMPO RESOLVE. Com
//   mais de uma lacuna no texto, preencher o documento nao destrava, e abrir o
//   modal ali seria fazer a pessoa digitar para continuar barrada. O servidor
//   decide isso e manda `pedir_documento_cliente`; o front obedece a flag e
//   nao reinventa a conta.
//
// ★★★★ E COBRA O TETO DE UMA REPETICAO. Se a chamada refeita tambem recusar,
//   algo esta errado do outro lado, e insistir abriria o modal para sempre.
//   Uma repeticao e ajuda; duas e defeito.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');
const { esperarPor } = require('./esperar');

let falhas = 0;
const ok = (m, extra) => console.log('  ok     ' + m + (extra === undefined ? '' : '   ' + String(extra)));
const mal = (m, achado, esperado) => {
  falhas++;
  console.log('  FALHA  ' + m);
  if (achado !== undefined) {
    console.log('         achado:   ' + JSON.stringify(achado));
    console.log('         esperado: ' + JSON.stringify(esperado));
  }
};
const cmp = (m, achado, esperado) => {
  if (JSON.stringify(achado) === JSON.stringify(esperado)) ok(m, achado);
  else mal(m, achado, esperado);
};

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
};

(async () => {
  console.log('\n═══ O PEDIDO DO DOCUMENTO DO CLIENTE REPETE A ACAO ═══\n');
  const pasta = raiz();

  // ── 1 · as chaves de idioma existem nos tres ────────────────────────────
  /* ★★★★ SEM ISTO O MODAL ABRE ESCRITO "docc.titulo". O `t()` devolve a
     propria chave quando ela falta, entao a tela nao quebra: ela fica feia e
     ninguem descobre ate um cliente ver. */
  const idioma = fs.readFileSync(path.join(pasta, 'app', 'assets', 'idioma.js'), 'utf8');
  const CHAVES = ['docc.titulo', 'docc.sub', 'docc.campo', 'docc.campo_dica',
                  'docc.salvar', 'docc.salvando', 'docc.depois', 'docc.tamanho'];
  for (const k of CHAVES) {
    const quantas = (idioma.match(new RegExp("'" + k.replace('.', '\\.') + "'", 'g')) || []).length;
    if (quantas === 3) ok('"' + k + '" nos tres idiomas');
    else mal('"' + k + '" aparece ' + quantas + 'x, e tem de ser 3', quantas, 3);
  }

  // ── 2 · o mecanismo numa tela de verdade ────────────────────────────────
  let JSDOM, VirtualConsole;
  try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
  catch (e) { console.log('\nPULADA: sem jsdom\n'); process.exit(falhas ? 1 : 0); }

  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const arq = path.join(pasta, p);
    if (!arq.startsWith(pasta) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) {
      res.writeHead(404); return res.end('nao achei');
    }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
    res.end(fs.readFileSync(arq));
  });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const porta = servidor.address().port;

  const html = await new Promise((r) => {
    http.get('http://127.0.0.1:' + porta + '/app/contratos/', (s) => {
      let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
    });
  });

  // ★★★ o roteiro do servidor de mentira: cada caso troca `modo` e zera a lista
  const chamadas = [];
  let modo = 'um-campo-resolve';
  let patchFeito = false;

  const dom = new JSDOM(html, {
    url: 'http://127.0.0.1:' + porta + '/app/contratos/',
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
    beforeParse(j) {
      j.localStorage.setItem('scale_token', 'token-de-prova');
      j.localStorage.setItem('scale_usuario', JSON.stringify(
        { id: 1, nome: 'A', email: 'a@b.c', papel: 'dono', conta_id: 1 }));
      j.matchMedia = j.matchMedia || function () {
        return { matches: false, addListener() {}, removeListener() {},
                 addEventListener() {}, removeEventListener() {} };
      };
      j.Element.prototype.scrollIntoView = function () {};
      const EU = { id: 1, nome: 'A', email: 'a@b.c', papel: 'dono', conta_id: 1 };

      j.fetch = async (u, opcoes) => {
        const rota = String(u).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
        const metodo = (opcoes && opcoes.method) || 'GET';
        chamadas.push(metodo + ' ' + rota);

        if (rota === '/auth/eu') {
          return { ok: true, status: 200, json: async () => ({ ok: true, usuario: EU }) };
        }

        if (rota === '/contratos/7' && metodo === 'PATCH') {
          const corpo = JSON.parse((opcoes && opcoes.body) || '{}');
          patchFeito = corpo;
          return { ok: true, status: 200, json: async () => ({ ok: true, contrato: { id: 7 } }) };
        }

        if (rota === '/contratos/7/enviar') {
          const recusa = {
            ok: false, codigo: 'documento-do-cliente', contrato_id: 7, oportunidade_id: 3,
            erro: 'Este contrato ainda nao tem o CPF ou o CNPJ do cliente.',
            pedir_documento_cliente: modo !== 'muitas-lacunas',
            lacunas: modo === 'muitas-lacunas' ? 3 : 1,
            campos_vazios: ['o CPF ou o CNPJ do cliente'],
          };
          if (modo === 'recusa-sempre') {
            return { ok: false, status: 409, json: async () => recusa };
          }
          if (modo === 'muitas-lacunas') {
            return { ok: false, status: 409, json: async () => recusa };
          }
          if (patchFeito) {
            return { ok: true, status: 200, json: async () => ({ ok: true, contrato: { id: 7, estado: 'enviado' } }) };
          }
          return { ok: false, status: 409, json: async () => recusa };
        }

        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      };
    },
  });

  const w = dom.window, d = w.document;
  const pronto = await esperarPor(() => typeof w.chamar === 'function' && w.DocumentoDoCliente);
  if (!pronto.ok) {
    mal('sessao.js nao expos chamar/DocumentoDoCliente em ' + pronto.esperou + 'ms');
    dom.window.close(); servidor.close();
    console.log('\n' + falhas + ' FALHA(S)\n'); process.exit(1);
  }
  ok('sessao.js expos o mecanismo na tela de contratos');

  const modal = () => d.getElementById('doccFundo');

  // ── 3 · a recusa abre o pedido de um campo ──────────────────────────────
  console.log('\n3 · a recusa abre o pedido, e a acao se repete sozinha');
  chamadas.length = 0; patchFeito = false; modo = 'um-campo-resolve';

  let resposta = null;
  const emAndamento = w.chamar('/contratos/7/enviar', { method: 'POST', body: '{}' })
    .then((r) => { resposta = r; }).catch((e) => { resposta = { erro: e.message }; });

  const abriu = await esperarPor(() => !!modal());
  cmp('o modal abriu', abriu.ok, true);
  if (!abriu.ok) {
    dom.window.close(); servidor.close();
    console.log('\n' + falhas + ' FALHA(S)\n'); process.exit(1);
  }
  cmp('e o titulo nao e a chave crua', d.querySelector('#doccFundo h2').textContent.indexOf('docc.') < 0, true);

  // ── 4 · a mascara arruma o que a pessoa ve ──────────────────────────────
  const campo = d.getElementById('doccCampo');
  campo.value = '11222333000';
  campo.dispatchEvent(new w.Event('input'));
  cmp('onze digitos viram CPF', campo.value, '112.223.330-00');
  campo.value = '11222333000199';
  campo.dispatchEvent(new w.Event('input'));
  cmp('catorze viram CNPJ', campo.value, '11.222.333/0001-99');

  // ── 5 · o tamanho e conferido antes de gastar o servidor ────────────────
  chamadas.length = 0;
  campo.value = '112223';
  campo.dispatchEvent(new w.Event('input'));
  d.getElementById('doccSalvar').click();
  await new Promise((r) => setTimeout(r, 60));
  cmp('seis digitos nao viram chamada', chamadas.length, 0);
  cmp('e o erro aparece em vermelho, na propria caixa',
      /rgba\(239,68,68/.test(d.getElementById('doccErro').innerHTML), true);
  cmp('e a caixa do erro fica ACIMA do campo',
      d.getElementById('doccErro').compareDocumentPosition(campo) & 4 ? true : false, true);

  // ── 6 · preenchido, grava e a acao original vai ─────────────────────────
  campo.value = '11222333000199';
  campo.dispatchEvent(new w.Event('input'));
  d.getElementById('doccSalvar').click();

  const fechou = await esperarPor(() => !modal());
  cmp('o modal fechou depois de gravar', fechou.ok, true);
  cmp('o PATCH foi no contrato, com so os numeros', patchFeito, { cliente_documento: '11222333000199' });

  await emAndamento;
  cmp('e a acao original foi refeita e deu certo', resposta && resposta.ok, true);
  /* ★★★ a lista foi zerada na secao 5, entao o que se conta aqui e o envio
     REFEITO: um, e so um. Contar desde o comeco daria dois e a etiqueta teria
     de dizer isso; mais vale medir a repeticao sozinha, que e o que importa. */
  cmp('e o envio foi refeito uma vez, e so uma',
      chamadas.filter((x) => x === 'POST /contratos/7/enviar').length, 1);

  // ── 7 · o teto de uma repeticao ─────────────────────────────────────────
  console.log('\n7 · recusando sempre, o modal nao abre duas vezes');
  chamadas.length = 0; patchFeito = false; modo = 'recusa-sempre';
  let erroFinal = null;
  const segunda = w.chamar('/contratos/7/enviar', { method: 'POST', body: '{}' })
    .catch((e) => { erroFinal = e; });
  const abriu2 = await esperarPor(() => !!modal());
  cmp('o modal abriu', abriu2.ok, true);
  d.getElementById('doccCampo').value = '11222333000199';
  d.getElementById('doccCampo').dispatchEvent(new w.Event('input'));
  d.getElementById('doccSalvar').click();
  await segunda;
  cmp('a segunda recusa NAO abriu outro modal', !modal(), true);
  cmp('e o erro chegou na tela', !!(erroFinal && erroFinal.message), true);

  // ── 8 · com mais de uma lacuna, o pedido nao abre ───────────────────────
  console.log('\n8 · com mais de uma lacuna, nao pede o que nao resolve');
  chamadas.length = 0; patchFeito = false; modo = 'muitas-lacunas';
  let erroMuitas = null;
  await w.chamar('/contratos/7/enviar', { method: 'POST', body: '{}' })
    .catch((e) => { erroMuitas = e; });
  await new Promise((r) => setTimeout(r, 80));
  cmp('nenhum modal abriu', !modal(), true);
  cmp('nenhum PATCH foi feito', patchFeito, false);
  cmp('e o erro do servidor chegou inteiro na tela', !!(erroMuitas && erroMuitas.message), true);
  cmp('e ele leva os dados da recusa para a tela traduzir',
      !!(erroMuitas && erroMuitas.dados && erroMuitas.dados.lacunas === 3), true);

  dom.window.close();
  servidor.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nTUDO CERTO\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.log('\nESTOUROU: ' + (e && e.stack ? e.stack : e) + '\n');
  process.exit(1);
});

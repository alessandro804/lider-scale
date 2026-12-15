// ═══════════════════════════════════════════════════════════════════════════
// QA · o arquivo some do funil, e volta
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ A CONFERENCIA 3 E O MOTIVO DESTA SUITE EXISTIR, e ela nasceu de um erro
//   meu nesta mesma leva. Escrevi as tres chamadas novas como
//   `chamar(rota, { metodo: 'POST', corpo: {} })`. O ajudante espera
//   `{ method, body }`. Com os nomes errados nada estoura: o `Object.assign`
//   nao acha `method`, o pedido sai como **GET**, a rota de arquivar nunca e
//   chamada, e a tela recarrega mostrando tudo igual. Botao morto, sem erro
//   nenhum na caixa.
//
//   O proprio `sessao.js` conta que ja aconteceu quatro vezes, nas levas 35,
//   37 e 38, e ficou sem ninguem perceber. Eu seria a quinta. Peguei lendo o
//   ajudante antes de subir, e esta suite existe para a sexta nao depender de
//   eu lembrar de ler: ela cobra o METODO que saiu pelo fio.
//
// ★★★★ E A CONFIRMACAO TEM DE SER DA TELA, nunca `confirm` do navegador. O
//   padrao de tela do projeto proibe os tres nativos, e no jsdom o `confirm`
//   nem existe: um `confirm` aqui travaria a tela em silencio.
//
// ★★★★ O QUE ELA PROTEGE, em uma frase cada:
//   1. toda carta do kanban tem o botao de arquivar
//   2. clicar abre a confirmacao DENTRO da carta, e nao um nativo
//   3. confirmar chama a rota de arquivar como POST, e nao como GET
//   4. o botao do topo abre o arquivo e pede a lista com `?arquivadas=1`
//   5. no arquivo, reabrir chama a rota como POST
//   6. excluir so aparece para dono e gestor
//   7. a tela nao usa confirm, alert nem prompt em lugar nenhum
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');
const { esperarPor } = require('./esperar');

let falhas = 0;
const ok = (m) => console.log('  ok     ' + m);
const mal = (m) => { falhas++; console.log('  FALHA  ' + m); };

const DE_FORA = /fonts\.googleapis|fonts\.gstatic|accounts\.google|gstatic/;
const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
                '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon' };

const CARTA = (id, emp) => ({
  id, titulo: emp, etapa: 'novo', cliente_nome: 'Contato ' + id, cliente_empresa: emp,
  cliente_whatsapp: null, closer_id: 1, closer_nome: 'Alessandro Teste', sdr_id: null,
  sdr_nome: null, atualizada_em: '2026-12-14T12:00:00Z', criada_em: '2026-12-10T12:00:00Z',
  motivo_perda: null, dias_parada: 1, propostas: 0, maior_proposta_centavos: null,
});

/* ★★★ `total` E OBRIGATORIO NO STUB: `desenharQuadro` devolve a tela vazia
   quando ele falta, e a suite leria "0 cartas" acusando o codigo de um
   defeito que era do proprio stub. */
const FUNIL = { ok:true, total:2, motivos:[], equipe:[],
  etapas: [
    { id:'novo', n:2, centavos:0, cartas:[CARTA(11,'ALFA LTDA'), CARTA(22,'BETA LTDA')] },
    { id:'contato', n:0, centavos:0, cartas:[] },
    { id:'reuniao', n:0, centavos:0, cartas:[] },
    { id:'proposta', n:0, centavos:0, cartas:[] },
    { id:'negociacao', n:0, centavos:0, cartas:[] },
    { id:'ganho', n:0, centavos:0, cartas:[] },
    { id:'perdido', n:0, centavos:0, cartas:[] },
  ] };

const ARQUIVADAS = { ok:true, oportunidades:[
  Object.assign(CARTA(33,'GAMA ARQUIVADA LTDA'), { arquivada_em:'2026-12-14T13:00:00Z' }),
] };

function montar(papel) {
  return { JSDOM: null, papel };
}

(async function () {
  console.log('\n═══ O ARQUIVO SOME DO FUNIL, E VOLTA ═══\n');

  let JSDOM, VirtualConsole;
  try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
  catch (e) { console.log('\nPULADA: sem jsdom, nao da para rodar a tela aqui\n'); process.exit(0); }

  const pasta = raiz();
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

  // ── 7 · nada de nativo, lido no proprio arquivo ──────────────────────────
  const fonte = fs.readFileSync(path.join(pasta, 'app/oportunidades/index.html'), 'utf8');
  const nativos = (fonte.match(/(^|[^.\w])(confirm|alert|prompt)\s*\(/g) || [])
    .filter((x) => !/\.(confirm|alert|prompt)/.test(x));
  if (!nativos.length) ok('a tela nao usa confirm, alert nem prompt');
  else mal('achei nativo na tela: ' + JSON.stringify(nativos.slice(0, 3)));

  async function abrirTela(papel) {
    const html = await new Promise((r) => {
      http.get('http://127.0.0.1:' + porta + '/app/oportunidades/', (s) => {
        let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
      });
    });
    const vc = new VirtualConsole();
    const estourou = [];
    vc.on('jsdomError', (e) => {
      const txt = String(e && e.message ? e.message : e);
      if (!DE_FORA.test(txt)) estourou.push(txt);
    });
    const anotar = (e) => {
      const txt = String(e && e.message ? e.message : e);
      if (!DE_FORA.test(txt)) estourou.push(txt);
    };
    process.on('uncaughtException', anotar);
    process.on('unhandledRejection', anotar);

    /* ★★★★★ AQUI MORA A CONFERENCIA 3: a falsa guarda o METODO de cada pedido,
       e nao so a rota. A falsa que ignora o segundo argumento do `fetch`
       aceitaria alegremente o botao morto que eu escrevi, porque a rota certa
       apareceria na lista mesmo saindo como GET. */
    const pedidos = [];
    const usuario = { id:1, nome:'Alessandro Teste', email:'a@b.c', papel, conta_id:1 };
    const dom = new JSDOM(html, {
      url: 'http://127.0.0.1:' + porta + '/app/oportunidades/',
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
      virtualConsole: vc,
      beforeParse(j) {
        j.localStorage.setItem('scale_token', 'token-de-prova');
        j.localStorage.setItem('scale_usuario', JSON.stringify(usuario));
        j.matchMedia = j.matchMedia || function () {
          return { matches:false, addListener(){}, removeListener(){},
                   addEventListener(){}, removeEventListener(){} };
        };
        j.fetch = async (url, opcoes) => {
          const inteira = String(url).replace(/^https?:\/\/[^/]+/, '');
          const rota = inteira.split('?')[0];
          const metodo = String((opcoes && opcoes.method) || 'GET').toUpperCase();
          pedidos.push({ rota, inteira, metodo });
          let corpo = { ok:true };
          if (rota === '/oportunidades/funil') corpo = FUNIL;
          else if (rota === '/oportunidades') corpo = /arquivadas=1/.test(inteira) ? ARQUIVADAS : { ok:true, oportunidades:[] };
          else if (rota === '/auth/eu') corpo = { ok:true, usuario };
          else if (rota === '/catalogo') corpo = { ok:true, produtos:[] };
          return { ok:true, status:200, json: async () => corpo,
                   text: async () => JSON.stringify(corpo) };
        };
      },
    });
    const w = dom.window, d = w.document;
    await esperarPor(() => d.querySelectorAll('.carta').length > 0 || d.querySelector('#quadro .cartao'),
      { janela: w });
    return { w, d, pedidos, estourou, dom };
  }

  // ── 1, 2 e 3 · arquivar pela carta ───────────────────────────────────────
  {
    const { w, d, pedidos, estourou, dom } = await abrirTela('dono');
    const cartas = d.querySelectorAll('.carta');
    const comBotao = [...cartas].filter((c) => c.querySelector('[data-arquivar]')).length;
    if (comBotao === cartas.length && cartas.length === 2) ok('as duas cartas tem o botao de arquivar');
    else mal('cartas ' + cartas.length + ', com botao ' + comBotao);

    const b = d.querySelector('[data-arquivar="11"]');
    if (b) {
      b.dispatchEvent(new w.Event('click', { bubbles:true }));
      await esperarPor(() => d.querySelector('[data-arquivar-sim="11"]'), { janela: w });
      if (d.querySelector('[data-arquivar-sim="11"]')) ok('clicar abre a confirmacao dentro da carta');
      else mal('a confirmacao nao apareceu na carta');

      const sim = d.querySelector('[data-arquivar-sim="11"]');
      if (sim) {
        sim.dispatchEvent(new w.Event('click', { bubbles:true }));
        await esperarPor(() => pedidos.some((p) => p.rota === '/oportunidades/11/arquivar'),
          { janela: w });
        const chamada = pedidos.find((p) => p.rota === '/oportunidades/11/arquivar');
        if (!chamada) mal('arquivar nao chamou a rota');
        else if (chamada.metodo !== 'POST') mal('arquivar saiu como ' + chamada.metodo + ', e nao POST');
        else ok('confirmar chama a rota de arquivar como POST');
      }
    } else mal('nao achei o botao de arquivar da carta 11');

    if (!estourou.length) ok('nenhuma excecao na tela do funil');
    else mal('estourou: ' + estourou.slice(0, 2).join(' | '));
    dom.window.close();
  }

  // ── 4, 5 e 6 · o arquivo, com dono ───────────────────────────────────────
  {
    const { w, d, pedidos, estourou, dom } = await abrirTela('dono');
    const topo = d.getElementById('btnArquivo');
    if (!topo) { mal('nao achei o botao do arquivo no topo'); }
    else {
      topo.dispatchEvent(new w.Event('click', { bubbles:true }));
      await esperarPor(() => pedidos.some((p) => /arquivadas=1/.test(p.inteira)), { janela: w });
      if (pedidos.some((p) => /arquivadas=1/.test(p.inteira))) ok('o topo pede a lista com arquivadas=1');
      else mal('a lista do arquivo nao foi pedida');

      await esperarPor(() => d.querySelector('[data-reabrir="33"]'), { janela: w });
      const rea = d.querySelector('[data-reabrir="33"]');
      if (!rea) mal('a arquivada nao foi desenhada no arquivo');
      else {
        ok('a arquivada aparece na tela do arquivo');
        rea.dispatchEvent(new w.Event('click', { bubbles:true }));
        await esperarPor(() => pedidos.some((p) => p.rota === '/oportunidades/33/desarquivar'),
          { janela: w });
        const ch = pedidos.find((p) => p.rota === '/oportunidades/33/desarquivar');
        if (!ch) mal('reabrir nao chamou a rota');
        else if (ch.metodo !== 'POST') mal('reabrir saiu como ' + ch.metodo + ', e nao POST');
        else ok('reabrir chama a rota como POST');
      }
      if (d.querySelector('[data-excluir="33"]')) ok('o dono ve o botao de excluir');
      else mal('o dono deveria ver o botao de excluir');
    }
    if (!estourou.length) ok('nenhuma excecao na tela do arquivo');
    else mal('estourou: ' + estourou.slice(0, 2).join(' | '));
    dom.window.close();
  }

  // ── 6 · o closer nao ve excluir ──────────────────────────────────────────
  {
    const { w, d, dom } = await abrirTela('closer');
    const topo = d.getElementById('btnArquivo');
    if (topo) {
      topo.dispatchEvent(new w.Event('click', { bubbles:true }));
      await esperarPor(() => d.querySelector('[data-reabrir="33"]'), { janela: w });
      /* ★★★★ O CLOSER REABRE, MAS NAO VE EXCLUIR. A rota recusa com 403 de
         qualquer jeito; botao que so serve para levar recusa ensina a pessoa
         a desconfiar da tela. */
      if (d.querySelector('[data-reabrir="33"]')) ok('o closer tambem reabre');
      else mal('o closer deveria poder reabrir');
      if (!d.querySelector('[data-excluir="33"]')) ok('e o closer NAO ve o botao de excluir');
      else mal('o closer nao pode ver o botao de excluir');
    } else mal('o closer nao viu o botao do arquivo');
    dom.window.close();
  }

  servidor.close();
  console.log('\n' + (falhas ? 'FALHAS: ' + falhas : 'TUDO CERTO') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.log('\nQUEBROU: ' + (e && e.message));
  process.exit(1);
});

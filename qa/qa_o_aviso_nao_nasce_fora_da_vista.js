// ═══════════════════════════════════════════════════════════════════════════
// QA · o aviso nao nasce fora da vista
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ RESPOSTA QUE O USUARIO NAO VE E RESPOSTA QUE NAO EXISTE, e este
//   defeito foi medido com a mao, percorrendo o sistema em 09/12.
//
//   Na gaveta da proposta, o botao "Montar e enviar" fica no fim de um bloco
//   alto, e a caixa de aviso fica no topo. Clicando sem escolher a versao de
//   um item, a validacao funcionava, o texto vermelho aparecia escrito
//   certinho, e quem clicou NAO VIA NADA ACONTECER: a caixa estava bem acima
//   da borda da tela. O mesmo no sucesso, que e pior: a proposta era enviada,
//   o link do cliente era gerado, o aviso de que o cliente nao tem WhatsApp
//   aparecia, e nada disso chegava aos olhos de quem apertou o botao.
//
//   Nenhuma suite pegaria isso olhando o HTML, porque o HTML estava CERTO. O
//   texto existia, a cor estava certa, a caixa estava no lugar. O que faltava
//   era chegar aos olhos.
//
// ★★★★ A SUITE COBRA OS TRES AJUDANTES, E NAO A GAVETA DA PROPOSTA. `erro`,
//   `certo` e `atencao` sao por onde passa todo aviso do sistema. Cobrar so a
//   gaveta deixaria a armadilha montada em qualquer outra tela que cresca o
//   suficiente para rolar, e a proxima a crescer pagaria de novo.
//
// ★★★ COMO SE CONFERE ALGO QUE E ROLAGEM: o jsdom nao implementa
//   `scrollIntoView`, entao a suite poe o dela no prototipo e anota quem
//   chamou e com que opcoes. E `block: 'nearest'` e cobrado de proposito: sem
//   ele a tela pularia mesmo quando o aviso ja estava visivel, o que
//   incomoda e some com o que a pessoa estava lendo.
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

const RESPOSTAS = {
  '/auth/eu': { ok:true, usuario:{ id:1, nome:'Alessandro Teste', email:'a@b.c',
                                   papel:'dono', conta_id:1 } },
  '/oportunidades': { ok:true, funil:[], equipe:[], etapas:[] },
  '/catalogo': { ok:true, itens:[] },
  '/equipe': { ok:true, equipe:[] },
};

(async function () {
  console.log('\n═══ O AVISO NAO NASCE FORA DA VISTA ═══\n');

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

  const html = await new Promise((r) => {
    http.get('http://127.0.0.1:' + porta + '/app/oportunidades/', (s) => {
      let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
    });
  });

  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => {
    const texto = String(e && e.message ? e.message : e);
    if (!DE_FORA.test(texto)) { /* a tela sem dado pode reclamar; nao e o assunto aqui */ }
  });

  const chamadas = [];
  const dom = new JSDOM(html, {
    url: 'http://127.0.0.1:' + porta + '/app/oportunidades/',
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(j) {
      j.localStorage.setItem('scale_token', 'token-de-prova');
      j.localStorage.setItem('scale_usuario', JSON.stringify(
        { id:1, nome:'Alessandro Teste', email:'a@b.c', papel:'dono', conta_id:1 }));
      j.matchMedia = j.matchMedia || function () {
        return { matches:false, addListener(){}, removeListener(){},
                 addEventListener(){}, removeEventListener(){} };
      };
      /* ★★★ o jsdom nao tem rolagem; este e o nosso, so para anotar. */
      j.Element.prototype.scrollIntoView = function (opcoes) {
        chamadas.push({ id: this.id, opcoes: opcoes });
      };
      j.fetch = async (url) => {
        const rota = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
        const corpo = RESPOSTAS[rota] || { ok:true };
        return { ok:true, status:200, json: async () => corpo, text: async () => JSON.stringify(corpo) };
      };
    },
  });

  const w = dom.window, d = w.document;

  /* ★★★ espera os tres ajudantes existirem, e nao um tempo: ver `esperar.js`. */
  await esperarPor(() => typeof w.erro === 'function' && d.getElementById('gavetaAviso'));

  // ── 1 · os tres ajudantes existem ───────────────────────────────────────
  const nomes = ['erro', 'certo', 'atencao'];
  const faltando = nomes.filter((n) => typeof w[n] !== 'function');
  if (faltando.length) {
    mal('a tela nao publicou: ' + faltando.join(', '));
    dom.window.close(); servidor.close();
    console.log('\n' + falhas + ' FALHA(S)\n'); process.exit(1);
  }
  ok('a tela publicou erro, certo e atencao');

  // ── 2 · cada um escreve E traz para a vista ─────────────────────────────
  const caixa = 'gavetaAviso';
  if (!d.getElementById(caixa)) { mal('nao achei a caixa de aviso #' + caixa); }

  for (const nome of nomes) {
    chamadas.length = 0;
    d.getElementById(caixa).innerHTML = '';
    w[nome](caixa, 'texto de prova');

    const escreveu = (d.getElementById(caixa).textContent || '').indexOf('texto de prova') >= 0;
    if (!escreveu) { mal(nome + ': nao escreveu nada na caixa'); continue; }

    const minha = chamadas.filter((c) => c.id === caixa);
    if (!minha.length) {
      mal(nome + ': escreveu o aviso e NAO trouxe para a vista, que e o defeito da 88');
      continue;
    }
    const o = minha[minha.length - 1].opcoes;
    if (!o || o.block !== 'nearest') {
      mal(nome + ': rolou sem block nearest, entao mexe na tela mesmo com o aviso ja visivel');
    } else {
      ok(nome + ': escreveu e trouxe para a vista, com block nearest');
    }
  }

  // ── 3 · caixa vazia nao rola ────────────────────────────────────────────
  /* ★★★ `limpar` apaga o aviso, e apagar nao e motivo para mexer na tela de
     ninguem. So se rola quando ha o que mostrar. */
  chamadas.length = 0;
  d.getElementById(caixa).innerHTML = '';
  if (typeof w.trazerParaAVista === 'function') {
    w.trazerParaAVista(caixa);
    if (chamadas.filter((c) => c.id === caixa).length) {
      mal('rolou para uma caixa vazia: apagar aviso nao pode mexer na tela');
    } else ok('caixa vazia nao faz a tela rolar');
  } else {
    mal('a tela nao publicou trazerParaAVista');
  }

  dom.window.close();
  servidor.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nTUDO CERTO\n');
  process.exit(falhas ? 1 : 0);
})();

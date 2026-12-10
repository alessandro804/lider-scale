// ═══════════════════════════════════════════════════════════════════════════
// QA · a linha do tempo conta a historia certa
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ OS SEIS CARIMBOS EXISTEM DESDE A LEVA 1 E ATE A 90 NAO TINHAM TELA.
//   O closer sabia que a proposta foi aceita porque ela sumia de uma aba e
//   aparecia em outra. Nao sabia QUANDO, nao sabia se a cobranca ja tinha
//   nascido, nao sabia quanto tempo cada perna levou. A informacao estava
//   espalhada por tres telas e nenhuma mostrava a hora.
//
// ★★★★★ O QUE ESTA SUITE GUARDA NAO E O DESENHO, E A HISTORIA. Uma linha do
//   tempo que mostra os carimbos fora de ordem, ou que marca como feito o que
//   ainda nao aconteceu, e pior que nao ter tela nenhuma: ela MENTE com cara
//   de verdade, e quem olha decide em cima dela. Entao o que se cobra aqui e
//   ordem, estado e a conta do tempo.
//
// ★★★★ E COBRA OS TRES IDIOMAS. A regra de 27/11 e que nada na interface
//   estoura em pt, en ou es. Uma chave faltando num idioma aparece como a
//   propria chave na tela, `linha.titulo` escrito cru na frente do cliente.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');
const { esperarPor } = require('./esperar');

let falhas = 0;
const ok = (m) => console.log('  ok     ' + m);
const mal = (m) => { falhas++; console.log('  FALHA  ' + m); };

const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
                '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon' };

const ORDEM = ['primeiro_contato_em', 'reuniao_realizada_em', 'proposta_enviada_em',
               'aceite_em', 'assinatura_em', 'primeiro_pagamento_em'];

const CHAVES = ['linha.titulo', 'linha.falta', 'linha.ate_o_dinheiro', 'linha.em_andamento',
                'linha.sem_comeco', 'linha.dia', 'linha.dias', 'linha.hora', 'linha.horas',
                'linha.minuto', 'linha.minutos'];

(async function () {
  console.log('\n═══ A LINHA DO TEMPO CONTA A HISTORIA CERTA ═══\n');

  let JSDOM, VirtualConsole;
  try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
  catch (e) { console.log('\nPULADA: sem jsdom\n'); process.exit(0); }

  const pasta = raiz();
  /* ★★★★ A PARTE QUE COBRAVA A ROTA FICOU NO BACKEND, na leva 91, quando esta
     suite mudou de casa. Ela lia `src/routes/propostas.js`, que nao existe
     aqui. Partir a suite em duas e o certo: cada metade mora no repositorio
     daquilo que ela testa, e nenhuma depende de o outro repositorio estar ao
     lado para rodar. No backend ela virou
     `qa_o_fechamento_manda_os_carimbos.js`. */

  // ── 1 · os tres idiomas tem as chaves ──────────────────────────────────
  const idioma = fs.readFileSync(path.join(pasta, 'app', 'assets', 'idioma.js'), 'utf8');
  for (const chave of CHAVES) {
    const quantos = (idioma.match(new RegExp("'" + chave.replace('.', '\\.') + "'\\s*:", 'g')) || []).length;
    if (quantos < 3) { mal('a chave ' + chave + ' aparece ' + quantos + 'x, e precisa dos tres idiomas'); }
  }
  if (!falhas) ok('as ' + CHAVES.length + ' chaves novas existem nos tres idiomas');

  // ── 2 · a tela desenha a historia ──────────────────────────────────────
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
    http.get('http://127.0.0.1:' + porta + '/app/propostas/', (s) => {
      let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
    });
  });

  const dom = new JSDOM(html, {
    url: 'http://127.0.0.1:' + porta + '/app/propostas/',
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
    beforeParse(j) {
      j.localStorage.setItem('scale_token', 'token-de-prova');
      j.localStorage.setItem('scale_usuario', JSON.stringify(
        { id:1, nome:'A', email:'a@b.c', papel:'dono', conta_id:1 }));
      j.matchMedia = j.matchMedia || function () {
        return { matches:false, addListener(){}, removeListener(){},
                 addEventListener(){}, removeEventListener(){} };
      };
      j.fetch = async () => ({ ok:true, status:200, json: async () => ({ ok:true, propostas:[] }),
                               text: async () => '{}' });
    },
  });
  const w = dom.window;

  /* ★★★ espera a funcao existir, e nao um tempo: ver `esperar.js`. */
  await esperarPor(() => typeof w.linhaDoTempo === 'function');

  if (typeof w.linhaDoTempo !== 'function') {
    mal('a tela nao publicou linhaDoTempo');
  } else {
    ok('a tela publicou linhaDoTempo');

    const caixa = w.document.createElement('div');
    const conta = (c) => { caixa.innerHTML = w.linhaDoTempo(c); return caixa; };

    /* ── fechado: os seis carimbados ── */
    const agora = Date.now();
    const dia = 86400000;
    const todos = {};
    ORDEM.forEach((c, i) => { todos[c] = new Date(agora - (6 - i) * dia).toISOString(); });

    let n = conta(todos);
    const certos = n.querySelectorAll('.fe-marca.certo').length;
    const esperas = n.querySelectorAll('.fe-marca.espera').length;
    if (certos === 6 && esperas === 0) ok('negocio fechado: seis carimbos marcados, nenhum esperando');
    else mal('negocio fechado: ' + certos + ' marcados e ' + esperas + ' esperando, esperava 6 e 0');

    /* ★★★ A conta do tempo: do primeiro contato ao pagamento sao 5 dias. E a
       palavra "dias" vem do PROPRIO idioma, nunca cravada aqui: o jsdom
       resolve a lingua pelo ambiente, e uma suite que crava "5 dias" fica
       vermelha em ingles com o codigo certo. Isso ja aconteceu uma vez,
       nesta mesma suite, antes de ela ser entregue. */
    const texto = n.textContent || '';
    const cincoDias = w.t('linha.dias').replace('{{n}}', 5);
    if (texto.indexOf(cincoDias) >= 0) ok('a conta deu "' + cincoDias + '", do primeiro contato ao dinheiro');
    else mal('a conta nao deu "' + cincoDias + '": ' + JSON.stringify(texto.slice(-90)));

    /* ── a ordem e a do funil ── */
    const rotulos = Array.from(n.querySelectorAll('.fe-texto'))
      .map((e) => (e.childNodes[0] && e.childNodes[0].textContent || '').trim())
      .filter(Boolean).slice(0, 6);
    const esperada = ORDEM.map((c) => w.t('carimbo.' + c));
    if (rotulos.join('|') === esperada.join('|')) ok('os seis aparecem na ordem do funil');
    else mal('ordem errada: ' + rotulos.join(' > '));

    /* ── em andamento: so os tres primeiros ── */
    const meio = {};
    ORDEM.slice(0, 3).forEach((c, i) => { meio[c] = new Date(agora - (3 - i) * dia).toISOString(); });
    n = conta(meio);
    const c2 = n.querySelectorAll('.fe-marca.certo').length;
    const e2 = n.querySelectorAll('.fe-marca.espera').length;
    if (c2 === 3 && e2 === 3) ok('negocio em andamento: tres marcados e tres esperando');
    else mal('negocio em andamento: ' + c2 + ' marcados e ' + e2 + ' esperando, esperava 3 e 3');

    const t2 = n.textContent || '';
    if (t2.indexOf(w.t('linha.em_andamento').replace('{{quanto}}', '').trim().slice(0, 12)) >= 0) {
      ok('sem pagamento, o rodape diz ha quanto tempo o negocio corre');
    } else {
      mal('sem pagamento, o rodape nao diz o tempo em andamento: ' + JSON.stringify(t2.slice(-80)));
    }

    /* ── negocio sem nenhum carimbo ── */
    /* ★★★ Nao pode estourar nem marcar nada: negocio novo e negocio novo. */
    n = conta({});
    const c3 = n.querySelectorAll('.fe-marca.certo').length;
    if (c3 === 0) ok('negocio sem carimbo nenhum: nada marcado como feito');
    else mal('negocio sem carimbo marcou ' + c3 + ' como feito');

    /* ── e o painel de fechamento chama a linha ── */
    const fonteTela = fs.readFileSync(path.join(pasta, 'app', 'propostas', 'index.html'), 'utf8');
    if (/linhaDoTempo\s*\(\s*f\s*&&\s*f\.carimbos\s*\)/.test(fonteTela)) {
      ok('o painel de fechamento desenha a linha do tempo');
    } else {
      mal('o painel de fechamento nao chama mais linhaDoTempo: a tela existe e ninguem ve');
    }
  }

  dom.window.close();
  servidor.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nTUDO CERTO\n');
  process.exit(falhas ? 1 : 0);
})();

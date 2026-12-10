// ═══════════════════════════════════════════════════════════════════════════
// QA · o saldo que a rodada manda nao derruba o Radar
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTA SUITE NASCEU DE UMA TELA EM BRANCO QUE DUROU DA LEVA 84 ATE A 86,
//   e o defeito nao estava no Radar: estava na leva que passou por ele.
//
//   A leva 84 criou `/radar/rodada`, e essa rota responde o saldo como NUMERO
//   (`saldo: saldo.total`). `/radar/moedas`, que ja existia, responde o saldo
//   como OBJETO (`saldo: { total, bonus, comprado }`). A tela lia as duas na
//   mesma ida e guardava as duas na mesma variavel. A segunda ganhava.
//
//   Dai em diante `saldo` era um numero, e `fichaDoSaldo` pedia `saldo.total`.
//   `numero.total` e `undefined`, `undefined.toLocaleString()` estoura, e o
//   estouro acontecia DENTRO de quem desenha a barra de trabalho. Como a
//   barra e desenhada antes da lista, `desenhar()` morria no meio e a tela
//   ficava nos esqueletos para sempre. Nenhuma rota falhou: as seis
//   responderam 200. O Radar inteiro caiu por um campo que nao existia.
//
// ★★★★ POR ISSO A CONFERENCIA E DE TELA DESENHADA, E NAO DE FICHA CERTA. Uma
//   suite que perguntasse "a ficha do saldo mostra 1.000?" teria pegado este
//   defeito, mas so ele. A pergunta que guarda o futuro e outra: a tela
//   terminou de desenhar? Porque o que machucou nao foi a ficha errada, foi
//   uma excecao no meio do desenho levando junto a lista, os filtros e tudo
//   o mais que vinha depois. Qualquer peca nova da barra que estoure derruba
//   o Radar do mesmo jeito, e esta suite acusa sem saber o que e a peca.
//
// ★★★★ E A SEGUNDA PARTE E A BATIDA, que e onde o mesmo engano estava
//   repetido: de quatro em quatro segundos a tela rele a rodada enquanto ela
//   esta viva. Com o saldo errado chegando a cada batida, uma tela que tivesse
//   carregado bem morreria sozinha quatro segundos depois, sem ninguem tocar
//   em nada. Por isso a suite espera uma batida de verdade em vez de so
//   conferir a carga: defeito que aparece sozinho depois e o pior de achar.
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

const LEAD = (id, nome) => ({
  id, cnpj: String(id).repeat(7).slice(0,14), razao_social: nome,
  nome_fantasia: nome, contato_nome: null, cnae: '1531901',
  cnae_texto: 'Fabricacao de calcados', uf: 'MG', municipio: 'NOVA SERRANA',
  bairro: 'CENTRO', porte: '03', telefone: '37999887766', email: 'c@alfa.com.br',
  estado: 'novo', toques: 0, ultimo_toque_em: null, ultimo_canal: null,
  proximo_toque_em: null, observacao: null, capital_social: 10000000,
  abertura_em: '2015-03-10', busca_id: 1, oportunidade_id: null,
  origem: 'receita_dados_abertos', origem_em: '2026-11-26T13:00:00Z',
  busca_nome: 'Calcados em Nova Serrana', responsavel: null,
});

// ★★★★★ A RODADA VIVA E O QUE LIGA O RELOGIO, e sem ela a segunda metade desta
//   suite nao testa nada: o proprio Radar desliga a batida quando a rodada
//   acaba. `viva` vem de `paraATela`, que a marca para esperando, andando e
//   esperando_pagamento.
const RODADA_VIVA = {
  id: 7, busca_id: 1, estado: 'andando', motivo: null, recado: null,
  pedidas: 500, trouxe: 120, cobradas: 120, pedacos: 2, por_cento: 24,
  moedas_faltam: null, viva: true,
  comecou_em: '2026-12-09T12:00:00Z', terminou_em: null,
};

// ★★★★★ AQUI ESTA O CONTRATO QUE A TELA TEM DE AGUENTAR, e ele esta escrito de
//   proposito com as DUAS FORMAS, exatamente como as duas rotas respondem
//   hoje. Igualar as duas aqui para a suite ficar bonita seria apagar o
//   defeito em vez de guarda-lo: e justamente a diferenca entre elas que
//   derrubou o Radar por duas levas.
const SALDO_OBJETO = { total:1000, bonus:1000, comprado:0, do_mes:1000 };
const SALDO_NUMERO = 1000;

const RESPOSTAS = {
  '/radar/base': { ok:true, faltam:[], do_dono_do_sistema:true, pode_montar_lista:true,
    teto_padrao:500, teto_maximo:2000, teto_contagem:20000, teto_dia_whatsapp:40,
    portes:{ '03':'Empresa de pequeno porte' },
    base:{ pronta:true, banco:true, pode_escolher_ramo:true, pode_escolher_cidade:true,
      tem:{ empresas:184000, ramos:1332, cidades:5571 }, cargas:[] } },
  '/radar/buscas': { ok:true, pode_montar_lista:true, buscas:[] },
  '/radar/moedas': { ok:true, saldo: SALDO_OBJETO },
  '/radar/rodada': { ok:true, rodada: RODADA_VIVA, saldo: SALDO_NUMERO,
                     centavos:1, minimo_de_compra:1000 },
  '/radar/fila': { ok:true, canais:['whatsapp'], resultados:['enviado'],
    teto_dia_whatsapp:40, resumo:{ novos:2, leads:2 },
    leads:[LEAD(11,'CALCADOS ALFA LTDA'), LEAD(22,'BETA CALCADOS EIRELI')],
    existem:2, couberam:2, pagina:1, paginas:1 },
  '/equipe': { ok:true, equipe:[] },
  '/auth/eu': { ok:true, usuario:{ id:1, nome:'Alessandro Teste', email:'a@b.c',
                                   papel:'dono', conta_id:1 } },
};

(async function () {
  console.log('\n═══ O SALDO DA RODADA NAO DERRUBA O RADAR ═══\n');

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
    http.get('http://127.0.0.1:' + porta + '/app/leads/', (s) => {
      let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
    });
  });

  const vc = new VirtualConsole();
  const estourou = [];
  vc.on('jsdomError', (e) => {
    const texto = String(e && e.message ? e.message : e);
    if (!DE_FORA.test(texto)) estourou.push(texto);
  });

  /* ★★★★★ SEM ESTAS DUAS LINHAS A SUITE MORRE EM VEZ DE ACUSAR, e isso foi
     medido: com o defeito replantado, o estouro da tela subia como rejeicao
     nao tratada e derrubava o proprio node. O codigo de saida saia 1, entao
     o portao do deploy segurava do mesmo jeito, mas quem fosse ler a saida
     via um despejo de pilha no lugar de uma linha dizendo o que caiu. Uma
     suite que quebra junto com o que ela testa cumpre metade do trabalho:
     barra a leva e nao ensina nada a quem chegou depois.

     ★★★ `carregar()` e async, entao o estouro vira rejeicao de promessa e NAO
     passa pelo `jsdomError` acima. Por isso as duas portas, e nao uma. */
  const anotar = (e) => {
    const texto = String(e && e.message ? e.message : e);
    if (!DE_FORA.test(texto)) estourou.push(texto);
  };
  process.on('uncaughtException', anotar);
  process.on('unhandledRejection', anotar);

  let batidas = 0;
  const dom = new JSDOM(html, {
    url: 'http://127.0.0.1:' + porta + '/app/leads/',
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
      j.fetch = async (url) => {
        const rota = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
        if (rota === '/radar/rodada') batidas++;
        const corpo = RESPOSTAS[rota] || { ok:true };
        return { ok:true, status:200, json: async () => corpo, text: async () => JSON.stringify(corpo) };
      };
    },
  });

  const w = dom.window, d = w.document;
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ★★★★★ ESPERA O FATO, E NAO O RELOGIO. Ver `esperar.js`: 1500 ms fixos
     reprovavam esta suite no runner do GitHub com o codigo certo, porque la
     a tela demora mais para desenhar. */
  const carregou = await esperarPor(
    () => d.querySelectorAll('.esqueleto').length === 0 && d.querySelector('.ferramentas'));
  if (!carregou.ok) mal('a tela nao terminou de desenhar em ' + carregou.esperou + 'ms');

  // ── 1 · a tela terminou de desenhar ─────────────────────────────────────
  // ★★★★★ ESTA E A PERGUNTA PRINCIPAL DA SUITE. Esqueleto na tela depois da
  //   carga quer dizer que quem desenha morreu no caminho, e nao importa em
  //   que linha: o usuario ve uma tela que nunca enche.
  const esqueletos = d.querySelectorAll('.esqueleto').length;
  if (esqueletos > 0) mal('a tela ficou nos esqueletos: ' + esqueletos + ' ainda na pagina depois da carga');
  else ok('a tela saiu dos esqueletos');

  const leads = d.querySelectorAll('#area .lead').length;
  if (leads !== 2) mal('a lista nao desenhou as duas empresas da fila: achei ' + leads);
  else ok('a lista desenhou as duas empresas');

  const barra = d.querySelector('.ferramentas');
  if (!barra) mal('a barra de trabalho nao foi desenhada');
  else ok('a barra de trabalho foi desenhada');

  // ── 2 · a ficha do saldo leu o numero que a rodada mandou ───────────────
  // ★★★★ O NUMERO TEM DE SER O DA RODADA, e nao o do objeto: as duas rotas
  //   mandam 1000 de proposito aqui, entao o que esta sendo cobrado e que a
  //   ficha EXISTE e TRAZ numero, e nao qual das duas ganhou. Quem ganha e
  //   decisao da tela; cair nao e.
  const ficha = d.querySelector('.saldo');
  if (!ficha) {
    mal('a ficha do saldo nao existe na barra');
  } else if (!/\d/.test(ficha.textContent || '')) {
    mal('a ficha do saldo existe mas nao tem numero nenhum: "' + (ficha.textContent || '').trim() + '"');
  } else {
    ok('a ficha do saldo mostra numero: "' + (ficha.textContent || '').trim() + '"');
  }

  if (estourou.length) {
    for (const e of estourou.slice(0, 3)) mal('a tela estourou na carga: ' + e);
  } else {
    ok('nenhuma excecao na carga');
  }

  // ── 3 · a batida da rodada nao mata a tela quatro segundos depois ───────
  // ★★★★★ A TELA JA ESTAVA DE PE AQUI. O que se cobra agora e que ela continue
  //   de pe sozinha: o relogio rele a rodada, recebe o saldo em numero de
  //   novo, e um Radar que carregou bem nao pode morrer sem ninguem tocar.
  const antesDaBatida = batidas;
  const quantosLeads = d.querySelectorAll('#area .lead').length;
  estourou.length = 0;
  await esperar(5000);

  if (batidas <= antesDaBatida) {
    mal('o relogio da rodada nao bateu em 5s, entao esta parte nao testou nada');
  } else {
    ok('o relogio da rodada bateu ' + (batidas - antesDaBatida) + 'x');
    if (estourou.length) {
      for (const e of estourou.slice(0, 3)) mal('a tela estourou na batida: ' + e);
    } else {
      ok('nenhuma excecao na batida');
    }
    const depois = d.querySelectorAll('#area .lead').length;
    const sobrou = d.querySelectorAll('.esqueleto').length;
    if (sobrou > 0) mal('a batida devolveu a tela para os esqueletos: ' + sobrou);
    else if (depois !== quantosLeads) mal('a batida mudou a lista de ' + quantosLeads + ' para ' + depois + ' empresa(s)');
    else ok('a lista continua de pe depois da batida');
  }

  dom.window.close();
  servidor.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nTUDO CERTO\n');
  process.exit(falhas ? 1 : 0);
})();

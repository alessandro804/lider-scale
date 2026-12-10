// ═══════════════════════════════════════════════════════════════════════════
// QA · a barra de trabalho do Radar cabe num celular
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTA SUITE NASCEU DE UM DEFEITO MEU QUE DUROU QUATRO LEVAS, e o
//   defeito nao foi nenhuma linha errada: foi nao ter olhado o conjunto.
//
//   Na leva 48 a barra nasceu com quatro pecas: ordem, quantas por pagina, o
//   saldo e o botao de baixar. Nas levas 50, 51 e 52 eu acrescentei mais tres
//   selects, um por leva, cada um defensavel sozinho. Na 52 ela tinha NOVE
//   pecas. Nenhuma suite reclamou, porque nenhuma suite sabia contar.
//
//   Medido no navegador dele, em 06/12, num quadro de 390px: a barra ocupava
//   295px de altura, com CADA controle numa linha propria e as bordas
//   direitas todas desalinhadas, porque `flex-wrap` quebra pelo que cabe e
//   os seis selects tinham seis larguras diferentes (266, 191, 186, 150, 201
//   e 150). Somando o que vinha antes dela, a primeira empresa da lista
//   comecava a 840px do topo. A tela do celular dele tem 780.
//
// ★★★★ ENTAO A CONFERENCIA E DE CONTAGEM, e e isso que ela tem de ser: o
//   erro nao foi escrever um select ruim, foi escrever o setimo. Uma suite
//   que conferisse cada select individualmente teria passado verde nas
//   quatro levas. Esta cobra o tamanho da barra, que e a unica pergunta que
//   nenhuma das levas se fez.
//
// ★★★ O jsdom nao faz layout: ele nao sabe larguras nem quebra de linha, e
//   nao adianta pedir a ele a altura da barra. O que ele sabe responder, e o
//   que de fato guarda o futuro, e QUANTAS pecas estao ali e ONDE moram os
//   controles. Largura quem mede e o navegador, e ja foi medido.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');
const { esperarPor } = require('./esperar');

let falhas = 0;
// ★★★ quantas vezes a tela pediu a fila: e por aqui que se prova que escolher
//   um filtro nao mexe no servidor, e que aplicar mexe UMA vez.
let pedidosDeFila = 0;
const ok = (m) => console.log('  ok     ' + m);
const mal = (m) => { falhas++; console.log('  FALHA  ' + m); };

// ★★★★ O TETO E QUATRO, e o numero esta escrito aqui com a razao junto: um
//   botao de filtros, o espacador, o saldo e o botao de baixar. Subir este
//   numero e uma decisao, nao um conserto de suite vermelha: quem subir tem
//   de abrir a tela num celular antes, que e exatamente o que nao foi feito
//   entre a leva 48 e a 52.
const TETO_DA_BARRA = 4;

const CAMPOS = ['campoOrdem', 'campoDisparo', 'campoTelefone',
                'campoEstabelecimento', 'campoContador', 'campoPorPagina'];

// ★★★ fonte do Google nao sobe daqui, e isso nao e defeito da tela: a mesma
//   excecao existe na varredura das telas, pela mesma razao.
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

const RESPOSTAS = {
  '/radar/base': { ok:true, faltam:[], do_dono_do_sistema:true, pode_montar_lista:true,
    teto_padrao:500, teto_maximo:2000, teto_contagem:20000, teto_dia_whatsapp:40,
    portes:{ '03':'Empresa de pequeno porte' },
    base:{ pronta:true, banco:true, pode_escolher_ramo:true, pode_escolher_cidade:true,
      tem:{ empresas:184000, ramos:1332, cidades:5571 }, cargas:[] } },
  '/radar/buscas': { ok:true, pode_montar_lista:true, buscas:[] },
  '/radar/moedas': { ok:true, saldo:{ total:1000, bonus:1000, comprado:0, do_mes:1000 } },
  '/radar/fila': { ok:true, canais:['whatsapp'], resultados:['enviado'],
    teto_dia_whatsapp:40, resumo:{ novos:2, leads:2 },
    leads:[LEAD(11,'CALCADOS ALFA LTDA'), LEAD(22,'BETA CALCADOS EIRELI')],
    existem:2, couberam:2, pagina:1, paginas:1 },
};

(async function () {
  console.log('\n═══ A BARRA DO RADAR CABE NUM CELULAR ═══\n');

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
        if (rota === '/radar/fila') pedidosDeFila++;
        const corpo = RESPOSTAS[rota] || { ok:true };
        return { ok:true, status:200, json: async () => corpo, text: async () => JSON.stringify(corpo) };
      };
    },
  });

  const w = dom.window, d = w.document;
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ★★★ espera o fato, e nao o relogio: ver `esperar.js`. */
  await esperarPor(() => d.querySelector('.ferramentas'));

  if (estourou.length) mal('a tela estourou antes de desenhar: ' + estourou[0]);

  // ── 1 · a barra nao passa do teto ───────────────────────────────────────
  const barra = d.querySelector('.ferramentas');
  if (!barra) {
    mal('a barra de trabalho nao existe na tela');
  } else {
    const pecas = barra.children.length;
    /* ★★★★ A PROVA ENTRA COM A BARRA CHEIA, de proposito: saldo respondido e
       lista com empresas, que e quando o botao de baixar existe. Com saldo
       nulo a ficha nao aparece e a barra teria tres pecas, passando no teto
       sem nunca ter sido o caso que importa. */
    if (barra.querySelector('.saldo')) ok('a prova roda com a ficha do saldo na barra');
    else mal('a ficha do saldo nao apareceu, entao o teto esta sendo medido numa barra menor');
    if (barra.querySelector('#btnBaixar')) ok('a prova roda com o botao de baixar na barra');
    else mal('o botao de baixar nao apareceu, entao o teto esta sendo medido numa barra menor');
    if (pecas <= TETO_DA_BARRA) ok('a barra tem ' + pecas + ' pecas, dentro do teto de ' + TETO_DA_BARRA);
    else mal('a barra tem ' + pecas + ' pecas e o teto e ' + TETO_DA_BARRA +
             '. Controle novo da lista entra na gaveta de filtros, nao na barra');
  }

  // ── 2 · nenhum select mora na barra ─────────────────────────────────────
  // ★★★ Esta pergunta nao e a mesma que a de cima, e as duas precisam existir:
  //   quatro pecas sendo quatro selects passaria no teto e estaria igualmente
  //   errado. O que custa altura no celular e select, nao peca.
  const selectsNaBarra = barra ? barra.querySelectorAll('select').length : 0;
  if (!selectsNaBarra) ok('nenhum select ficou na barra');
  else mal(selectsNaBarra + ' select(s) ainda na barra: eles moram na gaveta de filtros');

  // ── 3 · os seis controles existem, uma vez cada, e dentro da gaveta ─────
  const corpo = d.getElementById('filtrosCorpo');
  if (!corpo) mal('a gaveta de filtros nao tem corpo (#filtrosCorpo)');
  let todosNaGaveta = true;
  for (const id of CAMPOS) {
    const achados = d.querySelectorAll('#' + id);
    if (achados.length !== 1) {
      todosNaGaveta = false;
      mal('o campo ' + id + ' aparece ' + achados.length + ' vez(es) na tela, e tem de aparecer 1');
    } else if (!corpo || !corpo.contains(achados[0])) {
      todosNaGaveta = false;
      mal('o campo ' + id + ' nao esta dentro da gaveta de filtros');
    }
  }
  if (todosNaGaveta) ok('os seis controles da lista moram na gaveta, um de cada');

  // ── 3b · cada um tem rotulo visivel ────────────────────────────────────
  // ★★★★ Na barra o unico indicio do que um select fazia era o texto da opcao
  //   escolhida: "Todas as empresas" nao diz que aquilo filtra disparo. Quem
  //   nunca tinha mexido nao sabia que o filtro existia.
  const semRotulo = CAMPOS.filter(function (id) {
    const r = d.querySelector('label[for="' + id + '"]');
    return !r || !(r.textContent || '').trim();
  });
  if (!semRotulo.length) ok('cada campo da gaveta tem rotulo visivel');
  else mal('sem rotulo visivel: ' + semRotulo.join(', '));

  // ── 4 · escolher NAO aplica; aplicar aplica ────────────────────────────
  // ★★★★★ ELE PEDIU O BOTAO DE CONFIRMAR (leva 54), e o que esta suite cobra
  //   nao e o botao: e que trocar um select NAO mexa na lista. Na 53 cada
  //   troca era uma ida ao servidor e um redesenho da tela inteira por baixo
  //   da gaveta aberta. Uma suite que so conferisse "existe um botao
  //   Aplicar" passaria verde com a lista ainda se refazendo a cada clique.
  const conta = () => {
    const c = d.querySelector('#btnFiltros .conta');
    return c ? Number((c.textContent || '').trim()) : 0;
  };
  const escolher = async (id, valor) => {
    const c = d.getElementById(id);
    c.value = valor;
    c.dispatchEvent(new w.Event('change', { bubbles: true }));
    await esperar(220);
  };
  const pe = () => (d.getElementById('btnFecharFiltros').textContent || '').trim();
  /* ★★★ o texto esperado vem do proprio idioma da tela, e nao escrito aqui
     em portugues: o jsdom resolve a lingua para ingles, e uma suite com a
     palavra "Fechar" cravada acusaria uma tela que esta certa. */
  const diz = (chave) => String(w.t(chave)).trim();

  if (conta() === 0) ok('sem nada mudado, o botao nao mostra contagem');
  else mal('a tela abriu no padrao e o botao ja mostra ' + conta());
  if (pe() === diz('rd.fechar')) ok('sem escolha esperando, o pe diz Fechar');
  else mal('sem escolha esperando o pe diz "' + pe() + '"');

  await escolher('campoTelefone', 'celular');
  if (conta() === 0) ok('escolher um filtro nao mexe na contagem da barra');
  else mal('escolher um filtro ja mudou a contagem para ' + conta() + ', sem ninguem aplicar');
  if (pe() === diz('rd.filtros_aplicar')) ok('com escolha esperando, o pe diz Aplicar');
  else mal('com escolha esperando o pe diz "' + pe() + '"');
  if (String(d.getElementById('campoTelefone').value) === 'celular') ok('o campo guarda a escolha');
  else mal('o campo perdeu a escolha no redesenho da gaveta');

  // ★★★★ A LISTA TEM DE ESTAR PARADA, e esta e a pergunta com dente: ler o
  //   texto do botao nao prova nada sobre o servidor. Aqui se conta quantas
  //   vezes a fila foi pedida antes e depois de escolher.
  const antes = pedidosDeFila;
  await escolher('campoContador', 'nao');
  if (pedidosDeFila === antes) ok('duas escolhas e nenhuma ida ao servidor');
  else mal((pedidosDeFila - antes) + ' ida(s) ao servidor so por escolher, sem aplicar');

  // aplica as duas de uma vez
  d.getElementById('btnFecharFiltros').dispatchEvent(new w.Event('click', { bubbles: true }));
  await esperar(320);
  if (pedidosDeFila === antes + 1) ok('aplicar faz UMA ida ao servidor, com os dois filtros juntos');
  else mal('aplicar fez ' + (pedidosDeFila - antes) + ' ida(s) ao servidor');
  if (conta() === 2) ok('depois de aplicar, a barra diz 2');
  else mal('depois de aplicar a barra diz ' + conta());
  if (!d.getElementById('gavetaFiltros').classList.contains('aberta')) ok('aplicar fecha a gaveta');
  else mal('aplicar nao fechou a gaveta');

  // ★★★★★ `porPagina` NAO ENTRA NA CONTA, e esta e a outra pergunta com
  //   dente: ele mora na mesma gaveta e sai da mesma lista de campos, entao
  //   a maneira facil de escrever a contagem (contar tudo que nao esta no
  //   padrao) passaria nas perguntas acima e erraria aqui. Quem so quis ver
  //   100 por vez nao tem filtro nenhum ligado.
  d.getElementById('btnFiltros').dispatchEvent(new w.Event('click', { bubbles: true }));
  await esperar(80);
  await escolher('campoPorPagina', '100');
  d.getElementById('btnFecharFiltros').dispatchEvent(new w.Event('click', { bubbles: true }));
  await esperar(320);
  if (conta() === 2) ok('quantas por pagina nao conta como filtro');
  else mal('depois de aplicar quantas por pagina o botao diz ' + conta() + ', e devia dizer 2');

  // ── 4b · fechar sem aplicar joga a escolha fora ────────────────────────
  d.getElementById('btnFiltros').dispatchEvent(new w.Event('click', { bubbles: true }));
  await esperar(80);
  await escolher('campoEstabelecimento', 'matriz');
  const antesDeDesistir = pedidosDeFila;
  const gavetaAgora = d.getElementById('gavetaFiltros');
  gavetaAgora.dispatchEvent(new w.Event('click', { bubbles: true }));  // clique no fundo
  await esperar(260);
  if (pedidosDeFila === antesDeDesistir) ok('desistir nao vai ao servidor');
  else mal('desistir foi ao servidor');
  if (conta() === 2) ok('desistir nao mexe na contagem');
  else mal('depois de desistir a contagem virou ' + conta());
  d.getElementById('btnFiltros').dispatchEvent(new w.Event('click', { bubbles: true }));
  await esperar(120);
  if (String(d.getElementById('campoEstabelecimento').value) === '') ok('a gaveta reabre limpa do que foi descartado');
  else mal('a gaveta reabriu com a escolha descartada ainda dentro');

  // ── 5 · voltar ao padrao escolhe o padrao, e so vale depois de aplicar ──
  const limpar = d.getElementById('btnLimparFiltros');
  if (!limpar) {
    mal('a gaveta nao tem o botao de voltar ao padrao');
  } else {
    const antesDoLimpar = pedidosDeFila;
    limpar.dispatchEvent(new w.Event('click', { bubbles: true }));
    await esperar(200);
    const sobrou = CAMPOS.filter(function (id) {
      const c = d.getElementById(id);
      const padrao = (id === 'campoOrdem') ? 'fila' : (id === 'campoPorPagina' ? '50' : '');
      return c && String(c.value) !== padrao;
    });
    if (!sobrou.length) ok('voltar ao padrao escolhe o padrao nos seis campos');
    else mal('depois de voltar ao padrao sobrou: ' + sobrou.join(', '));
    if (pedidosDeFila === antesDoLimpar) ok('voltar ao padrao nao aplica sozinho');
    else mal('voltar ao padrao foi ao servidor sem ninguem aplicar');
    d.getElementById('btnFecharFiltros').dispatchEvent(new w.Event('click', { bubbles: true }));
    await esperar(320);
    if (conta() === 0) ok('aplicado o padrao, a contagem zera');
    else mal('aplicado o padrao a contagem ficou em ' + conta());
  }

  // ── 6 · a gaveta abre pelo botao ───────────────────────────────────────
  const gaveta = d.getElementById('gavetaFiltros');
  const botao = d.getElementById('btnFiltros');
  if (!gaveta || !botao) {
    mal('falta a gaveta de filtros ou o botao que a abre');
  } else if (gaveta.classList.contains('aberta')) {
    mal('a gaveta de filtros ja nasce aberta');
  } else {
    botao.dispatchEvent(new w.Event('click', { bubbles: true }));
    await esperar(60);
    if (gaveta.classList.contains('aberta')) ok('o botao de filtros abre a gaveta');
    else mal('o botao de filtros nao abriu a gaveta');
  }

  // ── 7 · escolher com a gaveta aberta nao a fecha ───────────────────────
  if (gaveta && gaveta.classList.contains('aberta')) {
    await escolher('campoTelefone', 'fixo');
    if (gaveta.classList.contains('aberta')) ok('escolher um filtro nao fecha a gaveta');
    else mal('escolher um filtro fechou a gaveta, e escolher dois exigiria abrir de novo');
  }

  if (estourou.length) {
    for (const e of estourou.slice(0, 3)) mal('erro na tela: ' + e);
  }

  dom.window.close();
  servidor.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nTUDO CERTO\n');
  process.exit(falhas ? 1 : 0);
})();

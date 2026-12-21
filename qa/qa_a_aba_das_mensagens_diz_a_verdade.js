// ═══════════════════════════════════════════════════════════════════════════
// QA · a aba das mensagens diz a verdade, na tela
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ELE PEDIU "UM CONTADOR PARA SABER QUANTAS FORAM ENTREGUES E QUANTAS
//   NAO", E A PRIMEIRA DESCOBERTA FOI QUE O SISTEMA NAO SABIA RESPONDER. Ate a
//   113, `estado = 'enviado'` queria dizer uma coisa so: a Evolution aceitou a
//   mensagem. Numero certo que nao tem WhatsApp, aparelho desligado ha dias,
//   bloqueio do lado de la: tudo aparecia como enviado. Um numero chamado
//   "entregues" lendo essa coluna seria a quinta promessa falsa deste dia, e a
//   mais cara, porque e com ele que ele decide se a prospeccao esta
//   funcionando.
//
// ★★★★★ O QUE ELA COBRA NA TELA:
//     1. as chaves novas nas tres linguas, sem acento;
//     2. a aba existe e nao e mais um recorte da lista;
//     3. os sete contadores aparecem, e "sem recibo" e um deles;
//     4. quando nenhum recibo chegou, a tela DIZ isso, em vez de mostrar um
//        zero que parece resposta;
//     5. o selo de cada empresa nao empresta a palavra entregue;
//     6. mover, adiar, trocar o texto e cancelar chamam a rota certa;
//     7. cancelar pede dois cliques, e nao um confirm nativo;
//     8. o aviso diz o que ACONTECEU quando o dia de destino nao coube tudo.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');
const { esperarPor } = require('./esperar');

let falhas = 0;
const ok = (m) => console.log('  ok     ' + m);
const mal = (m) => { falhas++; console.log('  FALHA  ' + m); };
const conferir = (cond, m) => (cond ? ok(m) : mal(m));

const DE_FORA = /fonts\.googleapis|fonts\.gstatic|accounts\.google|gstatic/;
const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
                '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon' };

const CHAVES = ['rd.vista_lista', 'rd.vista_mensagens', 'rd.msg_contadores', 'rd.msg_na_fila',
                'rd.msg_saiu', 'rd.msg_entregue', 'rd.msg_lido', 'rd.msg_sem_recibo',
                'rd.msg_recusada', 'rd.msg_parada', 'rd.msg_no_servidor',
                'rd.msg_sem_recibo_nenhum', 'rd.msg_sem_id', 'rd.msg_esperando',
                'rd.msg_refazer_ritmo', 'rd.msg_mover', 'rd.msg_mover_para', 'rd.msg_mover_feito',
                'rd.msg_trocar_texto', 'rd.msg_texto_novo', 'rd.msg_cancelar',
                'rd.msg_cancelar_mesmo', 'rd.msg_marcadas', 'rd.msg_adiar',
                'rd.msg_movidas', 'rd.msg_movidas_parte', 'rd.msg_adiadas', 'rd.msg_adiadas_parte',
                'rd.msg_texto_trocado', 'rd.msg_texto_parte', 'rd.msg_canceladas'];

const z = (n) => String(n).padStart(2, '0');
const texto = (d) => d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
const amanha = new Date(); amanha.setDate(amanha.getDate() + 1);
const DIA = texto(amanha);
const depois = new Date(); depois.setDate(depois.getDate() + 4);
const DIA_DEPOIS = texto(depois);
const longe = new Date(); longe.setDate(longe.getDate() + 30);
const DIA_LONGE = texto(longe);

const LEADS = [{ id: 701, cnpj: '74111111000199', razao_social: 'QA MENSAGEM LTDA',
                 nome_fantasia: null, contato_nome: null, telefone: '3798888790',
                 estado: 'novo', toques: 0 }];

(async function () {
  console.log('\n═══ A ABA DAS MENSAGENS DIZ A VERDADE, NA TELA ═══\n');

  // ═════ 0 · AS CHAVES ═══════════════════════════════════════════════════
  console.log('=== 0 · AS CHAVES NOVAS NOS TRES IDIOMAS ===');
  {
    const idioma = fs.readFileSync(path.join(raiz(), 'app', 'assets', 'idioma.js'), 'utf8');
    let faltou = 0;
    for (const chave of CHAVES) {
      const quantos = (idioma.match(new RegExp("'" + chave.replace(/\./g, '\\.') + "'\\s*:", 'g')) || []).length;
      if (quantos < 3) { mal('a chave ' + chave + ' aparece ' + quantos + 'x'); faltou++; }
    }
    if (!faltou) ok('as ' + CHAVES.length + ' chaves novas existem em pt, en e es');
    const faixa = idioma.split('\n').filter((l) => CHAVES.some((c) => l.indexOf("'" + c + "'") >= 0));
    conferir(!faixa.filter((l) => /[áàâãéêíóôõúüñç]/i.test(l)).length, 'e nenhuma tem acento');
    // ★★★ sem travessao no que o usuario le, que e regra de tela do projeto
    conferir(!faixa.filter((l) => /[—–]/.test(l)).length, 'e nenhuma tem travessao');
  }

  let JSDOM, VirtualConsole;
  try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
  catch (e) { console.log('\nPULADA: sem jsdom\n'); process.exit(0); }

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

  function api(ajuste) {
    const st = Object.assign({
      recibo_chegando: true, sem_id_guardado: 0,
      contadores: { na_fila: 7, saiu: 12, sem_recibo: 2, no_servidor: 3,
                    entregue: 5, lido: 2, recusada: 1, parada: 4 },
      resposta: {},
    }, ajuste || {});
    const responder = (rota, metodo, corpo) => {
      if (rota === '/radar/base') {
        return { ok:true, pronta:true, pode_escolher_ramo:true, pode_escolher_cidade:true,
                 pode_montar_lista:true, teto_dia_whatsapp:40, teto_recomendado:40,
                 teto_maximo:500, pode_mexer_no_teto:true,
                 primeiro_toque_liberado:true, estados:['novo'], canais:['ligacao','whatsapp'] };
      }
      if (rota === '/radar/buscas') return { ok:true, buscas: [] };
      if (rota === '/radar/moedas') return { ok:true, saldo:{ total:100, centavos:1 } };
      if (rota === '/radar/rodada') return { ok:true, rodada:null, saldo:100 };
      if (rota === '/equipe') return { ok:true, usuarios: [] };
      if (rota === '/radar/fila') {
        return { ok:true, leads: LEADS, resumo:{}, canais:['ligacao','whatsapp'],
                 resultados:['sem_resposta'], existem:1, couberam:1, pagina:1, paginas:1,
                 teto_dia_whatsapp:40 };
      }
      if (rota === '/radar/agendadas') {
        return { ok:true, total: st.contadores.na_fila, teto: 40,
                 dias: [{ dia: DIA, quantas: st.contadores.na_fila }],
                 calendario: { pular_feriados:true, pular_facultativos:false,
                               dias_bloqueados: [], teto_de_dias:60 }, pode_mexer:true };
      }
      if (rota === '/radar/mensagens') {
        // ★★★ o detalhe de um dia: tres estados diferentes, para o selo ter o
        //   que mostrar de cada especie.
        return { ok:true, contadores: st.contadores,
                 recibo_chegando: st.recibo_chegando, sem_id_guardado: st.sem_id_guardado,
                 teto: 40, pode_mexer: true,
                 calendario: { pular_feriados:true, pular_facultativos:false, dias_bloqueados: [] },
                 /* ★★★ a rota devolve em ordem DECRESCENTE, que esta certo para o
                    passado: o falso imita isso para a tela ter de reordenar. */
                 dias: [
                   { dia: DIA_LONGE, na_fila: 2, saiu: 0, sem_recibo: 0, no_servidor: 0,
                     entregue: 0, lido: 0, recusada: 0, parada: 0, total: 2 },
                   { dia: DIA_DEPOIS, na_fila: 5, saiu: 0, sem_recibo: 0, no_servidor: 0,
                     entregue: 0, lido: 0, recusada: 0, parada: 0, total: 5 },
                   { dia: DIA, na_fila: st.contadores.na_fila, saiu: 0, sem_recibo: 0,
                     no_servidor: 0, entregue: 0, lido: 0, recusada: 0, parada: 0, total: 7 },
                   { dia: '2026-12-01', na_fila: 0, saiu: 12, sem_recibo: 2, no_servidor: 3,
                     entregue: 5, lido: 2, recusada: 1, parada: 4, total: 17 },
                 ],
                 mensagens: [
                   { id: 9001, lead_id: 701, empresa: 'Qa Mensagem', estado: 'pendente',
                     entrega: null, motivo: null, grupo: 'primeira_conversa',
                     texto: 'Oi Qa Mensagem, aqui e Alessandro da Lider Commerce.' },
                   { id: 9002, lead_id: 702, empresa: 'Outra Empresa', estado: 'enviado',
                     entrega: null, motivo: null, grupo: 'primeira_conversa', texto: 'Oi Outra.' },
                   { id: 9003, lead_id: 703, empresa: 'Terceira', estado: 'enviado',
                     entrega: 'entregue', motivo: null, grupo: 'primeira_conversa', texto: 'Oi Terceira.' },
                 ] };
      }
      if (rota === '/radar/agendadas/mover' && metodo === 'POST') {
        st.resposta.mover = corpo; return Object.assign({ ok:true, movidas:7, ficaram:0 }, st.mover || {});
      }
      if (rota === '/radar/agendadas/adiar' && metodo === 'POST') {
        st.resposta.adiar = corpo; return Object.assign({ ok:true, adiadas:1, nao_couberam:0 }, st.adiar || {});
      }
      if (rota === '/radar/agendadas/texto' && metodo === 'POST') {
        st.resposta.texto = corpo; return Object.assign({ ok:true, mexidas:7, sem_valores:0 }, st.texto || {});
      }
      if (rota === '/radar/agendadas/cancelar' && metodo === 'POST') {
        st.resposta.cancelar = corpo; return { ok:true, canceladas: 7 };
      }
      return { ok:true };
    };
    return { responder, st };
  }

  async function abrir(ajuste) {
    const html = await new Promise((r) => {
      http.get('http://127.0.0.1:' + porta + '/app/leads/', (s) => {
        let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
      });
    });
    const vc = new VirtualConsole();
    const estourou = [];
    vc.on('jsdomError', (e) => {
      const t = String(e && e.message ? e.message : e);
      if (!DE_FORA.test(t)) estourou.push(t);
    });
    const { responder, st } = api(ajuste);
    const pedidos = [];
    const usuario = { id: 1, nome: 'Alessandro Teste', email: 'a@b.c', papel: 'dono', conta_id: 6 };
    const dom = new JSDOM(html, {
      url: 'http://127.0.0.1:' + porta + '/app/leads/',
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
      beforeParse(j) {
        j.localStorage.setItem('scale_token', 'token-de-prova');
        j.localStorage.setItem('scale_usuario', JSON.stringify(usuario));
        j.localStorage.setItem('scale_idioma', 'pt');
        j.matchMedia = j.matchMedia || function () {
          return { matches:false, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){} };
        };
        j.fetch = async (url, opcoes) => {
          const inteira = String(url).replace(/^https?:\/\/[^/]+/, '');
          const rota = inteira.split('?')[0];
          const metodo = String((opcoes && opcoes.method) || 'GET').toUpperCase();
          let corpo = null;
          try { corpo = opcoes && opcoes.body ? JSON.parse(opcoes.body) : null; } catch (e) { corpo = opcoes.body; }
          pedidos.push({ rota, metodo, corpo, inteira });
          const resposta = rota === '/auth/eu' ? { ok:true, usuario } : (responder(rota, metodo, corpo) || { ok:true });
          return { ok:true, status:200, json: async () => resposta, text: async () => JSON.stringify(resposta) };
        };
      },
    });
    const w = dom.window, d = w.document;
    await esperarPor(() => d.querySelectorAll('.lead').length >= 1, { janela: w });
    return { w, d, pedidos, estourou, st };
  }

  const naTela = (d) => d.getElementById('area').textContent;
  async function irParaMensagens(tela) {
    const { d, w } = tela;
    d.querySelector('[data-vista="mensagens"]').click();
    await esperarPor(() => /O que aconteceu com as mensagens/.test(naTela(d)), { janela: w });
  }

  // ═════ 1 · A ABA EXISTE, E E IRMA DA LISTA ═════════════════════════════
  console.log('\n=== 1 · A ABA EXISTE, E E IRMA DA LISTA ===');
  const tela = await abrir();
  const { w, d, st } = tela;
  conferir(!tela.estourou.length,
           'a tela carregou sem estourar' + (tela.estourou.length ? ': ' + tela.estourou[0] : ''));
  conferir(!!d.querySelector('[data-vista="mensagens"]'), 'a aba Mensagens aparece');
  conferir(!!d.querySelector('[data-vista="lista"]'), 'e a aba Lista tambem');
  // ★★★★ a aba e irma da lista, e NAO mais um recorte: os recortes respondem
  //   "quais empresas" e esta responde "o que esta marcado para sair".
  conferir(!d.querySelector('[data-recorte="mensagens"]'),
           'e ela NAO entrou como recorte da lista, que responde outra pergunta');
  conferir(/\(7\)/.test(d.querySelector('[data-vista="mensagens"]').textContent),
           'e o numero do que esta agendado aparece na propria aba');

  await irParaMensagens(tela);
  conferir(tela.pedidos.some((p) => p.rota === '/radar/mensagens' && p.metodo === 'GET'),
           'abrir a aba pede as mensagens ao servidor');
  conferir(!d.querySelectorAll('.lead').length, 'e a lista de empresas sai da tela');

  // ★★★★★ O QUE ESPERA SE LE DO PROXIMO PARA O MAIS LONGE. A rota devolve tudo
  //   decrescente, que esta certo para o passado. Na tela de verdade, com 287
  //   mensagens espalhadas ate fevereiro, isso deixou o dia de AMANHA no fim de
  //   uma lista de 28 linhas: para achar o proximo envio era preciso rolar a
  //   lista inteira. Esta conferencia nasceu de olhar a tela, e nao a suite.
  const ordem = [...d.querySelectorAll('[data-abrir-dia]')].map((b) => b.dataset.abrirDia);
  conferir(ordem[0] === DIA && ordem[1] === DIA_DEPOIS && ordem[2] === DIA_LONGE,
           'e os dias que esperam vem do mais proximo para o mais longe');
  // ★★★ e a data encosta a esquerda: `.btn` e flex com justify-content:center,
  //   entao `text-align` sozinho deixava a data boiando no meio da linha.
  const botaoDia = d.querySelector('[data-abrir-dia]');
  conferir(/justify-content:\s*flex-start/.test(botaoDia.getAttribute('style') || ''),
           'e a data encosta a esquerda, e nao fica boiando no meio da linha');

  // ═════ 2 · OS SETE CONTADORES ══════════════════════════════════════════
  console.log('\n=== 2 · OS SETE CONTADORES, E "SEM RECIBO" E UM DELES ===');
  const corpo = naTela(d);
  conferir(/Na fila/.test(corpo), 'na fila aparece');
  conferir(/Saiu daqui/.test(corpo), 'saiu daqui aparece');
  conferir(/Entregue/.test(corpo), 'entregue aparece');
  conferir(/Lida/.test(corpo), 'lida aparece');
  conferir(/Recusada/.test(corpo), 'recusada aparece');
  conferir(/Parada pelo freio/.test(corpo), 'parada pelo freio aparece');
  // ★★★★★ A CONTAGEM QUE IMPEDE O NUMERO FALSO. Recibo que nao chega e
  //   informacao incompleta, nao e falha de entrega: somar essas duas no mesmo
  //   numero seria dizer que nao chegou quando ninguem sabe.
  conferir(/Sem recibo/.test(corpo),
           'e SEM RECIBO e uma contagem propria, e nao um zero somado a nao entregue');
  // ★★★ saiu 12, entregue 5, lido 2: a tela nao pode dizer que 12 chegaram
  conferir(/12/.test(corpo) && /5/.test(corpo),
           'os dois numeros aparecem lado a lado, e sao diferentes de proposito');

  // ═════ 3 · O SELO DE CADA EMPRESA ══════════════════════════════════════
  console.log('\n=== 3 · O SELO DE CADA EMPRESA NAO EMPRESTA A PALAVRA ENTREGUE ===');
  d.querySelector('[data-abrir-dia="' + DIA + '"]').click();
  await esperarPor(() => /Qa Mensagem/.test(naTela(d)), { janela: w });
  conferir(tela.pedidos.some((p) => p.inteira.indexOf('/radar/mensagens?dia=') === 0),
           'abrir o dia pede as empresas daquele dia');
  const linhas = naTela(d);
  conferir(/Qa Mensagem/.test(linhas), 'a empresa aparece pelo nome arrumado');
  conferir(/Outra Empresa/.test(linhas) && /Terceira/.test(linhas), 'as tres linhas aparecem');
  // ★★★★★ a 9002 saiu e nao tem recibo: nao pode dizer entregue
  const bloco9002 = linhas.slice(linhas.indexOf('Outra Empresa'), linhas.indexOf('Terceira'));
  conferir(/Sem recibo/.test(bloco9002),
           'quem saiu sem recibo diz SEM RECIBO, e nao entregue');
  conferir(!/Entregue/.test(bloco9002), 'e nao empresta a palavra entregue de ninguem');

  // ═════ 4 · SO O QUE ESPERA PODE SER MEXIDO ═════════════════════════════
  console.log('\n=== 4 · SO O QUE AINDA NAO SAIU PODE SER MEXIDO ===');
  // ★★★★★ O QUE JA FOI PARA O WHATSAPP DE ALGUEM NAO VOLTA, e uma caixa de
  //   marcar ao lado de uma mensagem enviada seria um botao que promete
  //   desfazer isso.
  conferir(!!d.querySelector('[data-marcar-msg="9001"]'), 'a mensagem na fila tem caixa de marcar');
  conferir(!d.querySelector('[data-marcar-msg="9002"]'),
           'a que ja saiu NAO tem caixa: nao ha o que desfazer');
  conferir(!d.querySelector('[data-marcar-msg="9003"]'), 'nem a que foi entregue');

  // ═════ 5 · MOVER O DIA ═════════════════════════════════════════════════
  console.log('\n=== 5 · MOVER O DIA ===');
  d.querySelector('[data-mover-dia="' + DIA + '"]').click();
  await esperarPor(() => !!d.getElementById('campoMoverDia'), { janela: w });
  conferir(!!d.getElementById('campoMoverDia'), 'o campo de data aparece na propria linha');
  // ★★★ nada de prompt nativo, que a regra de tela do projeto proibe
  const fonte = fs.readFileSync(path.join(raiz(), 'app', 'leads', 'index.html'), 'utf8');
  conferir(!/window\.prompt|\bconfirm\(|\balert\(/.test(fonte.replace(/\/\*[\s\S]*?\*\//g, '')),
           'e a tela nao usa confirm, alert nem prompt nativos em lugar nenhum');
  conferir(d.getElementById('btnMoverConfirma').disabled,
           'e o botao nasce desligado, porque ainda nao ha data escolhida');
  const campo = d.getElementById('campoMoverDia');
  campo.value = DIA_DEPOIS;
  campo.dispatchEvent(new w.Event('change', { bubbles: true }));
  await esperarPor(() => !d.getElementById('btnMoverConfirma').disabled, { janela: w });
  d.getElementById('btnMoverConfirma').click();
  await esperarPor(() => !!st.resposta.mover, { janela: w });
  conferir(st.resposta.mover.de === DIA && st.resposta.mover.para === DIA_DEPOIS,
           'e o pedido leva de que dia para que dia');
  await esperarPor(() => /movida/.test(naTela(d)), { janela: w });
  conferir(/7 mensagem\(ns\) movida/.test(naTela(d)), 'o aviso diz quantas se mexeram');

  // ═════ 6 · O AVISO DIZ O QUE ACONTECEU, E NAO SO "PRONTO" ══════════════
  console.log('\n=== 6 · O AVISO DIZ O QUE ACONTECEU ===');
  // ★★★★★ QUANDO O DIA DE DESTINO NAO CABE TUDO, PARTE FICA PARA TRAS. A tela
  //   nao pode dizer "pronto" e deixar ele descobrir sozinho no dia seguinte
  //   que 20 continuam no dia velho.
  const tela2 = await abrir({ mover: { movidas: 3, ficaram: 4 } });
  await irParaMensagens(tela2);
  tela2.d.querySelector('[data-mover-dia="' + DIA + '"]').click();
  await esperarPor(() => !!tela2.d.getElementById('campoMoverDia'), { janela: tela2.w });
  const c2 = tela2.d.getElementById('campoMoverDia');
  c2.value = DIA_DEPOIS;
  c2.dispatchEvent(new tela2.w.Event('change', { bubbles: true }));
  await esperarPor(() => !tela2.d.getElementById('btnMoverConfirma').disabled, { janela: tela2.w });
  tela2.d.getElementById('btnMoverConfirma').click();
  await esperarPor(() => /ficaram no dia de origem/.test(naTela(tela2.d)), { janela: tela2.w });
  conferir(/3 movida/.test(naTela(tela2.d)) && /4 ficaram/.test(naTela(tela2.d)),
           'o aviso diz quantas foram E quantas ficaram, com os dois numeros');

  // ═════ 7 · TROCAR O TEXTO ══════════════════════════════════════════════
  console.log('\n=== 7 · TROCAR O TEXTO DO QUE AINDA NAO SAIU ===');
  const tela3 = await abrir();
  await irParaMensagens(tela3);
  tela3.d.querySelector('[data-texto-dia="' + DIA + '"]').click();
  await esperarPor(() => !!tela3.d.getElementById('campoTextoNovo'), { janela: tela3.w });
  conferir(!!tela3.d.getElementById('campoTextoNovo'), 'a caixa de texto aparece');
  // ★★★★ as variaveis ficam a vista: quem escreve precisa saber o que pode usar
  conferir(/\{\{nome\}\}/.test(naTela(tela3.d)),
           'e a tela diz quais variaveis valem, porque a frase e montada por empresa');
  conferir(tela3.d.getElementById('btnTextoConfirma').disabled,
           'o botao nasce desligado com a caixa vazia');
  const ct = tela3.d.getElementById('campoTextoNovo');
  ct.value = 'Oi {{nome}}, aqui e {{vendedor}} da {{empresa}}. Texto novo.';
  ct.dispatchEvent(new tela3.w.Event('input', { bubbles: true }));
  await esperarPor(() => !tela3.d.getElementById('btnTextoConfirma').disabled, { janela: tela3.w });
  // ★★★★★ DIGITAR NAO PODE REDESENHAR A CAIXA: redesenhar a cada tecla tira o
  //   cursor do campo, e quem esta escrevendo uma frase de tres linhas perde o
  //   lugar a cada letra.
  conferir(tela3.d.getElementById('campoTextoNovo') === ct,
           'e digitar nao redesenhou a caixa, que tiraria o cursor do lugar');
  tela3.d.getElementById('btnTextoConfirma').click();
  await esperarPor(() => !!tela3.st.resposta.texto, { janela: tela3.w });
  conferir(tela3.st.resposta.texto.dia === DIA, 'o pedido leva o dia');
  conferir(/\{\{nome\}\}/.test(String(tela3.st.resposta.texto.textos.primeira_conversa)),
           'e leva o texto CRU, com as chaves, porque quem preenche por empresa e o servidor');

  // ═════ 8 · CANCELAR PEDE DOIS CLIQUES ══════════════════════════════════
  console.log('\n=== 8 · CANCELAR PEDE DOIS CLIQUES ===');
  const tela4 = await abrir();
  await irParaMensagens(tela4);
  const botaoCancelar = () => tela4.d.querySelector('[data-cancelar-dia="' + DIA + '"]');
  botaoCancelar().click();
  await esperarPor(() => /Cancelar mesmo/.test(naTela(tela4.d)), { janela: tela4.w });
  // ★★★★★ O PRIMEIRO CLIQUE NAO CANCELA NADA. Cancelar o dia some com dezenas
  //   de mensagens marcadas, e um clique torto nao pode custar isso.
  conferir(!tela4.st.resposta.cancelar, 'o primeiro clique NAO cancela nada');
  conferir(/Cancelar mesmo/.test(botaoCancelar().textContent),
           'e o proprio botao troca de palavra, sem caixa nativa');
  botaoCancelar().click();
  await esperarPor(() => !!tela4.st.resposta.cancelar, { janela: tela4.w });
  conferir(tela4.st.resposta.cancelar.dia === DIA, 'o segundo clique cancela o dia');

  // ═════ 9 · QUANDO NENHUM RECIBO CHEGOU ═════════════════════════════════
  console.log('\n=== 9 · QUANDO NENHUM RECIBO CHEGOU, A TELA DIZ ISSO ===');
  // ★★★★★ A CONFERENCIA MAIS IMPORTANTE DESTA SUITE. Se nenhum recibo chegou,
  //   "0 entregues" NAO quer dizer que nada chegou: quer dizer que ninguem
  //   contou. Mostrar o zero calado seria deixar ele decidir se a prospeccao
  //   funciona com um numero que parece resposta e nao e.
  const tela5 = await abrir({
    recibo_chegando: false, sem_id_guardado: 12,
    contadores: { na_fila: 7, saiu: 12, sem_recibo: 12, no_servidor: 0,
                  entregue: 0, lido: 0, recusada: 1, parada: 4 },
  });
  await irParaMensagens(tela5);
  const t5 = naTela(tela5.d);
  conferir(/Nenhum recibo de entrega chegou ainda/.test(t5),
           'a tela diz que nenhum recibo chegou');
  conferir(/porque ninguem contou/.test(t5),
           'e explica que o zero e falta de contagem, e nao falta de entrega');
  conferir(/nunca vao aparecer como entregues/.test(t5),
           'e separa o que NUNCA vai ter recibo do que ainda nao chegou');
  // ★★★ e quando o recibo esta chegando, o aviso some: aviso que fica sempre
  //   na tela deixa de ser lido.
  conferir(!/Nenhum recibo de entrega chegou ainda/.test(naTela(d)),
           'e some quando o recibo esta chegando, para nao virar paisagem');

  // ═════ 10 · ADIAR EMPRESAS ESCOLHIDAS ══════════════════════════════════
  console.log('\n=== 10 · ADIAR EMPRESAS ESCOLHIDAS ===');
  const tela6 = await abrir();
  await irParaMensagens(tela6);
  tela6.d.querySelector('[data-abrir-dia="' + DIA + '"]').click();
  await esperarPor(() => !!tela6.d.querySelector('[data-marcar-msg="9001"]'), { janela: tela6.w });
  const cx = tela6.d.querySelector('[data-marcar-msg="9001"]');
  cx.checked = true;
  cx.dispatchEvent(new tela6.w.Event('change', { bubbles: true }));
  await esperarPor(() => /marcada/.test(naTela(tela6.d)), { janela: tela6.w });
  // ★★★ a barra do que esta marcado subiu para o topo na leva 114, porque a
  //   selecao deixou de pertencer a um dia so: o texto mudou junto.
  conferir(/1 mensagem\(ns\) marcada\(s\) em toda a fila/.test(naTela(tela6.d)),
           'marcar uma empresa mostra quantas estao marcadas em toda a fila');
  conferir(/Qa Mensagem/.test(naTela(tela6.d)),
           'e diz QUAIS, pelo nome, para dar para conferir antes de mexer');
  tela6.d.getElementById('btnAdiarMarcadas').click();
  await esperarPor(() => !!tela6.d.getElementById('campoAdiarMarcadas'), { janela: tela6.w });
  const ca = tela6.d.getElementById('campoAdiarMarcadas');
  ca.value = DIA_DEPOIS;
  ca.dispatchEvent(new tela6.w.Event('change', { bubbles: true }));
  await esperarPor(() => !tela6.d.getElementById('btnAdiarConfirma').disabled, { janela: tela6.w });
  tela6.d.getElementById('btnAdiarConfirma').click();
  await esperarPor(() => !!tela6.st.resposta.adiar, { janela: tela6.w });
  conferir(JSON.stringify(tela6.st.resposta.adiar.ids) === '[9001]',
           'e o pedido leva so a empresa marcada, e nao o dia inteiro');
  conferir(tela6.st.resposta.adiar.para === DIA_DEPOIS, 'com o dia escolhido');

  servidor.close();
  console.log('\n' + (falhas
    ? 'VERMELHO: ' + falhas + ' falha(s)'
    : 'VERDE: a aba diz o que sabe, e so mexe no que ainda nao saiu') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.error('\nESTOUROU: ' + (e && e.stack ? e.stack : e) + '\n');
  process.exit(1);
});

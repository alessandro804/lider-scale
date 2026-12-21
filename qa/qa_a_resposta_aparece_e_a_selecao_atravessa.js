// ═══════════════════════════════════════════════════════════════════════════
// QA · a resposta aparece, o horario aparece, e a selecao atravessa os dias
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ELE OLHOU A TELA DA 113 E DISSE QUATRO COISAS: faltava o filtro das
//   empresas ja contatadas; faltavam os HORARIOS no que esta agendado e no que
//   ja saiu; queria CONFIGURAR esses horarios; e queria editar o texto em
//   massa pela selecao. Depois olhou de novo e disse que ja tinha tido
//   mensagem respondida, e aquilo nao aparecia em lugar nenhum.
//
// ★★★★★ RESPOSTA VALE MAIS QUE TODO O RESTO DAQUELA TELA. "Entregue" diz que o
//   aparelho recebeu, "lida" diz que alguem abriu, RESPONDEU diz que a empresa
//   levantou a mao. E ate a 114 nao existia: o webhook assinava so mudanca de
//   status do que NOS mandamos.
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

const CHAVES = ['rd.contatados', 'rd.msg_respondeu', 'rd.msg_ela_respondeu',
                'rd.msg_marcadas_total', 'rd.msg_limpar_selecao', 'rd.msg_texto_selecao',
                'rd.msg_janela_diz', 'rd.msg_mudar_janela', 'rd.msg_das', 'rd.msg_as',
                'rd.msg_e_mais', 'rd.msg_janela_trocada'];

const z = (n) => String(n).padStart(2, '0');
const texto = (d) => d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
const amanha = new Date(); amanha.setDate(amanha.getDate() + 1);
const DIA = texto(amanha);
const depois = new Date(); depois.setDate(depois.getDate() + 4);
const DIA_DEPOIS = texto(depois);

const LEADS = [{ id: 801, cnpj: '75444444000104', razao_social: 'QA RESPOSTA LTDA',
                 nome_fantasia: null, contato_nome: null, telefone: '3797777660',
                 estado: 'novo', toques: 0 }];

(async function () {
  console.log('\n═══ A RESPOSTA APARECE, E A SELECAO ATRAVESSA OS DIAS ═══\n');

  console.log('=== 0 · AS CHAVES NOVAS NOS TRES IDIOMAS ===');
  {
    const idioma = fs.readFileSync(path.join(raiz(), 'app', 'assets', 'idioma.js'), 'utf8');
    let faltou = 0;
    for (const chave of CHAVES) {
      const n = (idioma.match(new RegExp("'" + chave.replace(/\./g, '\\.') + "'\\s*:", 'g')) || []).length;
      if (n < 3) { mal('a chave ' + chave + ' aparece ' + n + 'x'); faltou++; }
    }
    if (!faltou) ok('as ' + CHAVES.length + ' chaves novas existem em pt, en e es');
    const faixa = idioma.split('\n').filter((l) => CHAVES.some((c) => l.indexOf("'" + c + "'") >= 0));
    conferir(!faixa.filter((l) => /[áàâãéêíóôõúüñç]/i.test(l)).length, 'e nenhuma tem acento');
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

  // ★★★ as duas horas sao DIFERENTES de proposito: a da fila e 09:20 e a do
  //   que saiu e 14:35, para a suite poder provar que a tela nao esta
  //   mostrando sempre a mesma coluna.
  /* ★★★★★ TRES HORAS DIFERENTES, DE PROPOSITO, e isto nasceu de um plantio que
     passou VERDE. Com a resposta carimbada na MESMA hora do envio, a
     conferencia de "a que ja saiu mostra a hora em que saiu" batia no 14:35
     que vinha do bloco da RESPOSTA, e continuava passando com a coluna do
     envio quebrada. Hora repetida no falso faz a suite concordar consigo
     mesma em vez de concordar com a tela. */
  const naFilaAs = new Date(amanha); naFilaAs.setHours(9, 20, 0, 0);
  const saiuAs = new Date(); saiuAs.setHours(14, 35, 0, 0);
  const respondeuAs = new Date(); respondeuAs.setHours(16, 5, 0, 0);

  function api(ajuste) {
    const st = Object.assign({ janela: { hora_inicio: 8, hora_fim: 20 }, resposta: {} }, ajuste || {});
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
        st.resposta.fila = corpo;
        return { ok:true, leads: LEADS, resumo:{}, canais:['ligacao','whatsapp'],
                 resultados:['sem_resposta'], existem:1, couberam:1, pagina:1, paginas:1,
                 teto_dia_whatsapp:40 };
      }
      if (rota === '/radar/agendadas') {
        return { ok:true, total: 12, teto: 10,
                 dias: [{ dia: DIA, quantas: 7 }, { dia: DIA_DEPOIS, quantas: 5 }],
                 calendario: { pular_feriados:true, pular_facultativos:false,
                               dias_bloqueados: [], teto_de_dias:60 }, pode_mexer:true };
      }
      if (rota === '/radar/mensagens') {
        return { ok:true,
                 contadores: { na_fila:12, saiu:9, sem_recibo:1, no_servidor:1,
                               entregue:4, lido:3, recusada:0, parada:1, respondeu:2 },
                 recibo_chegando: true, sem_id_guardado: 0,
                 teto: 10, pode_mexer: true, janela: st.janela,
                 calendario: { pular_feriados:true, pular_facultativos:false, dias_bloqueados: [] },
                 dias: [
                   { dia: DIA, na_fila: 7, saiu: 0, sem_recibo: 0, no_servidor: 0,
                     entregue: 0, lido: 0, recusada: 0, parada: 0, respondeu: 0, total: 7 },
                   { dia: DIA_DEPOIS, na_fila: 5, saiu: 0, sem_recibo: 0, no_servidor: 0,
                     entregue: 0, lido: 0, recusada: 0, parada: 0, respondeu: 0, total: 5 },
                 ],
                 // ★★★ cada dia devolve a sua propria lista, para a suite poder
                 //   marcar no primeiro, abrir o segundo e conferir se a
                 //   selecao sobreviveu.
                 mensagens: (st.diaPedido === DIA_DEPOIS
                   ? [{ id: 9101, lead_id: 804, empresa: 'Quarta Empresa', estado: 'pendente',
                        entrega: null, motivo: null, grupo: 'primeira_conversa',
                        texto: 'Oi Quarta.', proxima_em: naFilaAs.toISOString() }]
                   : [
                     { id: 9001, lead_id: 801, empresa: 'Qa Resposta', estado: 'pendente',
                       entrega: null, motivo: null, grupo: 'primeira_conversa',
                       texto: 'Oi Qa Resposta.', proxima_em: naFilaAs.toISOString() },
                     { id: 9002, lead_id: 802, empresa: 'Outra Empresa', estado: 'enviado',
                       entrega: 'entregue', motivo: null, grupo: 'primeira_conversa',
                       texto: 'Oi Outra.', saiu_em: saiuAs.toISOString() },
                     // ★★★★★ esta respondeu E teve a cadencia expirada: e o par
                     //   que mais importa nesta tela.
                     { id: 9003, lead_id: 803, empresa: 'Terceira', estado: 'expirado',
                       entrega: 'lido', motivo: 'a empresa respondeu',
                       grupo: 'primeira_conversa', texto: 'Oi Terceira.',
                       saiu_em: saiuAs.toISOString(),
                       respondeu_em: respondeuAs.toISOString(), resposta: 'pode explicar sim' },
                   ]) };
      }
      if (rota === '/radar/janela' && metodo === 'PUT') {
        st.resposta.janela = corpo;
        st.janela = { hora_inicio: Number(corpo.hora_inicio), hora_fim: Number(corpo.hora_fim) };
        return { ok:true, janela: st.janela };
      }
      if (rota === '/radar/agendadas/texto' && metodo === 'POST') {
        st.resposta.texto = corpo; return { ok:true, mexidas: (corpo.ids || []).length || 7, sem_valores:0 };
      }
      if (rota === '/radar/agendadas/adiar' && metodo === 'POST') {
        st.resposta.adiar = corpo; return { ok:true, adiadas:(corpo.ids || []).length, nao_couberam:0 };
      }
      if (rota === '/radar/agendadas/cancelar' && metodo === 'POST') {
        st.resposta.cancelar = corpo; return { ok:true, canceladas: 1 };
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
          const m = inteira.match(/[?&]dia=([^&]+)/);
          if (m) st.diaPedido = decodeURIComponent(m[1]);
          else if (rota === '/radar/mensagens') st.diaPedido = null;
          pedidos.push({ rota, metodo, corpo, inteira });
          const r = rota === '/auth/eu' ? { ok:true, usuario } : (responder(rota, metodo, corpo) || { ok:true });
          return { ok:true, status:200, json: async () => r, text: async () => JSON.stringify(r) };
        };
      },
    });
    const w = dom.window, d = w.document;
    await esperarPor(() => d.querySelectorAll('.lead').length >= 1, { janela: w });
    return { w, d, pedidos, estourou, st };
  }

  const naTela = (d) => d.getElementById('area').textContent;
  async function irParaMensagens(tela) {
    tela.d.querySelector('[data-vista="mensagens"]').click();
    await esperarPor(() => /O que aconteceu com as mensagens/.test(naTela(tela.d)), { janela: tela.w });
  }

  // ═════ 1 · O RECORTE DAS JA CONTATADAS ═════════════════════════════════
  console.log('\n=== 1 · O RECORTE DAS JA CONTATADAS ===');
  const tela = await abrir();
  const { w, d } = tela;
  conferir(!tela.estourou.length,
           'a tela carregou sem estourar' + (tela.estourou.length ? ': ' + tela.estourou[0] : ''));
  const aba = d.querySelector('[data-recorte="contatados"]');
  conferir(!!aba, 'a aba "Ja contatadas" existe na lista');
  conferir(/Ja contatadas/.test(aba ? aba.textContent : ''), 'e esta escrita por extenso');
  // ★★★★ as duas sao a mesma pergunta pelos dois lados: ler uma ao lado da
  //   outra e o que faz a conta fechar na cabeca de quem olha.
  const abas = [...d.querySelectorAll('[data-recorte]')].map((b) => b.dataset.recorte);
  conferir(abas.indexOf('contatados') === abas.indexOf('nunca') + 1,
           'e vem logo depois de "nunca procuradas", que e a mesma pergunta pelo outro lado');
  aba.click();
  await esperarPor(() => tela.pedidos.some((p) => /recorte=contatados/.test(p.inteira)), { janela: w });
  conferir(tela.pedidos.some((p) => /recorte=contatados/.test(p.inteira)),
           'e clicar nela pede esse recorte ao servidor');

  // ═════ 2 · A RESPOSTA APARECE ══════════════════════════════════════════
  console.log('\n=== 2 · A RESPOSTA APARECE ===');
  await irParaMensagens(tela);
  const corpo = naTela(d);
  conferir(/Respondeu/.test(corpo), 'respondeu e um contador proprio');
  // ★★★★★ e vem antes de entregue: e o unico destes numeros que vale dinheiro.
  conferir(corpo.indexOf('Respondeu') < corpo.indexOf('Entregue'),
           'e vem antes de entregue, porque e o unico que vale dinheiro');

  d.querySelector('[data-abrir-dia="' + DIA + '"]').click();
  await esperarPor(() => /Terceira/.test(naTela(d)), { janela: w });
  const dentro = naTela(d);
  conferir(/pode explicar sim/.test(dentro), 'o que a EMPRESA escreveu aparece na tela');
  conferir(/Ela respondeu/.test(dentro), 'com um rotulo dizendo que foi ela');
  // ★★★★★ A CONFERENCIA QUE PROTEGE A MELHOR NOTICIA DA TELA. Quando a empresa
  //   responde, a cadencia dela e expirada DE PROPOSITO. Mostrar "parada pelo
  //   freio" ali esconderia a melhor noticia atras de uma que parece problema.
  const bloco = dentro.slice(dentro.indexOf('Terceira'));
  conferir(/Respondeu/.test(bloco.slice(0, 200)),
           'e quem respondeu mostra RESPONDEU, mesmo com a cadencia expirada');
  conferir(!/Parada pelo freio/.test(bloco.slice(0, 120)),
           'e nao "parada pelo freio", que faria a melhor noticia parecer problema');

  // ═════ 3 · OS HORARIOS ═════════════════════════════════════════════════
  console.log('\n=== 3 · OS HORARIOS ===');
  conferir(/09:20/.test(dentro), 'a que esta na fila mostra a hora em que vai sair');
  conferir(/14:35/.test(dentro), 'e a que ja saiu mostra a hora em que saiu');
  // ★★★ duas colunas diferentes, e nao sempre a mesma: sem isto, o "espalhar
  //   pelo dia" desta leva nao da para conferir olhando.
  conferir(/09:20/.test(dentro) && /14:35/.test(dentro),
           'e as duas aparecem juntas, que e como se ve que nao e a mesma coluna');
  /* ★★★ e a hora da RESPOSTA e uma terceira. Sem separa-la, a conferencia de
     cima batia no carimbo da resposta e passava com a coluna do envio
     quebrada: foi um plantio verde que mostrou isso. */
  conferir(/16:05/.test(dentro), 'e a hora da resposta e uma terceira, nao a do envio');

  console.log('\n=== 4 · CONFIGURAR A JANELA ===');
  conferir(/Entre 08h e 20h/.test(naTela(d)), 'a tela diz entre que horas a conta dispara');
  d.getElementById('btnJanela').click();
  await esperarPor(() => !!d.getElementById('campoJanelaIni'), { janela: w });
  d.getElementById('campoJanelaIni').value = '10';
  d.getElementById('campoJanelaFim').value = '17';
  d.getElementById('btnJanelaSalvar').click();
  await esperarPor(() => !!tela.st.resposta.janela, { janela: w });
  conferir(tela.st.resposta.janela.hora_inicio === 10 && tela.st.resposta.janela.hora_fim === 17,
           'e da para trocar o horario');
  await esperarPor(() => /Horario trocado/.test(naTela(d)), { janela: w });
  // ★★★★★ O AVISO DIZ O QUE A TROCA ALCANCA. As que ja estao na fila tem hora
  //   gravada, e a janela nova nao as remarca: dizer so "pronto" deixaria ele
  //   achar que as 287 obedeceram.
  conferir(/ja esta na fila mantem a hora/.test(naTela(d)),
           'e o aviso diz que o que ja esta na fila NAO foi remarcado');
  conferir(/Refazer o ritmo/.test(naTela(d)),
           'e aponta o caminho para remarcar, em vez de deixar ele procurar');

  // ═════ 5 · A SELECAO ATRAVESSA OS DIAS ═════════════════════════════════
  console.log('\n=== 5 · A SELECAO ATRAVESSA OS DIAS ===');
  const t2 = await abrir();
  await irParaMensagens(t2);
  t2.d.querySelector('[data-abrir-dia="' + DIA + '"]').click();
  await esperarPor(() => !!t2.d.querySelector('[data-marcar-msg="9001"]'), { janela: t2.w });
  const cx = t2.d.querySelector('[data-marcar-msg="9001"]');
  cx.checked = true;
  cx.dispatchEvent(new t2.w.Event('change', { bubbles: true }));
  await esperarPor(() => /em toda a fila/.test(naTela(t2.d)), { janela: t2.w });
  conferir(/1 mensagem\(ns\) marcada\(s\) em toda a fila/.test(naTela(t2.d)),
           'marcar mostra o total numa barra no topo');
  conferir(/Qa Resposta/.test(naTela(t2.d)), 'e diz QUAIS, pelo nome');

  // ★★★★★ A CONFERENCIA QUE DA SENTIDO AO PEDIDO DELE. Com 287 mensagens
  //   espalhadas ate fevereiro, uma selecao que morre ao abrir outro dia so
  //   serve para mexer num dia de cada vez, que e o que o botao do dia ja
  //   fazia. "Editar em massa com base na selecao" exige que ela sobreviva.
  t2.d.querySelector('[data-abrir-dia="' + DIA_DEPOIS + '"]').click();
  await esperarPor(() => /Quarta Empresa/.test(naTela(t2.d)), { janela: t2.w });
  conferir(/1 mensagem\(ns\) marcada\(s\) em toda a fila/.test(naTela(t2.d)),
           'e abrir OUTRO dia nao perde o que ja estava marcado');
  const cx2 = t2.d.querySelector('[data-marcar-msg="9101"]');
  cx2.checked = true;
  cx2.dispatchEvent(new t2.w.Event('change', { bubbles: true }));
  await esperarPor(() => /2 mensagem/.test(naTela(t2.d)), { janela: t2.w });
  conferir(/2 mensagem\(ns\) marcada\(s\) em toda a fila/.test(naTela(t2.d)),
           'e marcar no segundo dia soma com o primeiro');
  conferir(/Qa Resposta/.test(naTela(t2.d)) && /Quarta Empresa/.test(naTela(t2.d)),
           'com os dois nomes, de dias diferentes, lado a lado');

  // ═════ 6 · O TEXTO EM MASSA PELA SELECAO ═══════════════════════════════
  console.log('\n=== 6 · O TEXTO EM MASSA PELA SELECAO ===');
  t2.d.getElementById('btnTextoSelecao').click();
  await esperarPor(() => !!t2.d.getElementById('campoTextoNovo'), { janela: t2.w });
  conferir(/Texto novo para as 2 mensagens marcadas/.test(naTela(t2.d)),
           'a caixa diz quantas vai mexer');
  const ct = t2.d.getElementById('campoTextoNovo');
  ct.value = 'Oi {{nome}}, aqui e {{vendedor}} da {{empresa}}. Texto por selecao.';
  ct.dispatchEvent(new t2.w.Event('input', { bubbles: true }));
  await esperarPor(() => !t2.d.getElementById('btnTextoConfirma').disabled, { janela: t2.w });
  t2.d.getElementById('btnTextoConfirma').click();
  await esperarPor(() => !!t2.st.resposta.texto, { janela: t2.w });
  const pedido = t2.st.resposta.texto;
  conferir(JSON.stringify((pedido.ids || []).slice().sort()) === '[9001,9101]',
           'e o pedido leva os ids das duas, de dias diferentes');
  // ★★★★★ UM CORPO OU OUTRO, NUNCA OS DOIS. Com `dia` e `ids` juntos a rota
  //   cruzaria os dois e trocaria o texto so das marcadas DAQUELE dia, que nao
  //   e o que o botao promete.
  conferir(pedido.dia === undefined,
           'e NAO manda o dia junto, que cruzaria os dois e mexeria so nas daquele dia');
  conferir(/\{\{nome\}\}/.test(String(pedido.textos.primeira_conversa)),
           'e manda o texto cru, porque quem preenche por empresa e o servidor');

  // ★★★ depois de mexer, a selecao some: ela aponta para linhas que acabaram
  //   de mudar, e deixa-la de pe convidaria a segunda acao sobre um alvo que
  //   nao e mais o que a tela mostrou.
  await esperarPor(() => !/em toda a fila/.test(naTela(t2.d)), { janela: t2.w });
  conferir(!/em toda a fila/.test(naTela(t2.d)),
           'e depois de trocar o texto a selecao some, porque aquelas linhas mudaram');

  servidor.close();
  console.log('\n' + (falhas
    ? 'VERMELHO: ' + falhas + ' falha(s)'
    : 'VERDE: a resposta aparece, o horario aparece, e a selecao atravessa os dias') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.error('\nESTOUROU: ' + (e && e.stack ? e.stack : e) + '\n');
  process.exit(1);
});

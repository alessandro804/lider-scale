// ═══════════════════════════════════════════════════════════════════════════
// QA · o WhatsApp mostra o que vai sair, antes de sair
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTA SUITE EXISTE POR CAUSA DE UM CLIQUE. Em 21/12, o botao "Mandar
//   WhatsApp" da barra de selecao chamava `emLote('whatsapp')`, que mandava na
//   hora: ninguem nesta casa tinha lido o texto que saia. A primeira pessoa a
//   ler foi o dono de uma loja de calcados, que recebeu "Como conversamos,
//   estou te chamando por aqui para continuarmos" sem nunca ter conversado.
//
//   Nenhuma guarda estava quebrada. A tela e que nao mostrava a frase.
//
// ★★★★★ O QUE ELA COBRA:
//     1. o botao ABRE um painel, e nao manda nada;
//     2. o painel mostra o texto padrao e a frase pronta, em balao;
//     3. a frase do balao vem DO SERVIDOR, e nao e montada aqui;
//     4. digitar desliga o ENVIAR ate a nova amostra chegar;
//     5. texto com erro desliga o ENVIAR, e o erro sai em caixa propria ANTES
//        da informativa;
//     6. enviar manda os TEXTOS, e nao so os ids;
//     7. marcar todas da pagina, com estado intermediario;
//     8. editar os modelos padrao so aparece para o super ADM.
//
// ★★★★ OS TEXTOS SAO LIDOS DO `t()` DA PROPRIA TELA, nunca copiados aqui: suite
//   que repete a frase da tela passa a cobrar a frase, e nao o comportamento.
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

// ── a base de prova: tres frias e uma que ja respondeu ─────────────────────
const LEADS = [
  { id: 11, cnpj: '70111111000101', razao_social: 'INDUSTRIA COMERCIO DE CALCADOS LARANJEIRAS LTDA',
    nome_fantasia: null, contato_nome: null, telefone: '37988887001', estado: 'novo', toques: 0 },
  { id: 12, cnpj: '70222222000202', razao_social: '12.345.678 ANTONIO VANDO DE ANDRADE',
    nome_fantasia: null, contato_nome: null, telefone: '37988887002', estado: 'novo', toques: 0 },
  { id: 13, cnpj: '70333333000303', razao_social: 'CALCADOS BOM PASSO - ME',
    nome_fantasia: null, contato_nome: null, telefone: '37988887003', estado: 'novo', toques: 0 },
  { id: 14, cnpj: '70444444000404', razao_social: 'HOISTER COMERCIO LTDA',
    nome_fantasia: 'Hoister', contato_nome: 'Dona Marlene', telefone: '37988887004',
    estado: 'trabalhando', toques: 1 },
];

const PADRAO_FRIO = 'Oi, tudo bem? Meu nome é {{vendedor}} e falo da {{empresa}}. Esse é o WhatsApp de {{nome}}?';
const PADRAO_QUENTE = 'Ola {{nome}}, aqui e da {{empresa}}. Como conversamos, estou te chamando por aqui para continuarmos.';

/* ★★★★★ O SERVIDOR DE MENTIRA MONTA A FRASE COMO O DE VERDADE, com um
   `preencher` so. Se ele respondesse uma frase qualquer, a suite provaria que
   o balao mostra alguma coisa, e nao que ele mostra O QUE VAI SAIR. */
function preencher(texto, valores) {
  return String(texto || '').replace(/\{\{(\w+)\}\}/g, (_, k) =>
    valores && valores[k] != null ? String(valores[k]) : '');
}
const CAMPOS = ['nome', 'empresa', 'vendedor', 'cliente', 'socio', 'cidade', 'estado', 'ramo', 'bairro'];
// a empresa 11 e a unica com socio na base, e so a 14 nao tem bairro
const daBase = (l) => ({ socio: l.id === 11 ? 'João' : '', bairro: l.id === 14 ? '' : 'Centro', cidade: 'Nova Serrana' });
function conferirTexto(texto) {
  const erros = [];
  const t = String(texto == null ? '' : texto);
  if (!t.trim()) { erros.push('Escreva o texto da mensagem antes de enviar.'); return erros; }
  const achadas = [];
  let m; const re = /\{\{(\w+)\}\}/g;
  while ((m = re.exec(t)) !== null) {
    if (CAMPOS.indexOf(m[1]) < 0 && achadas.indexOf(m[1]) < 0) achadas.push(m[1]);
  }
  for (const n of achadas) erros.push('A mensagem usa {{' + n + '}}, que nao existe.');
  if (/[{}]/.test(t.replace(re, ''))) erros.push('Ha uma chave aberta e nao fechada na mensagem.');
  return erros;
}
// o nome arrumado, do mesmo jeito que o backend arruma
function comoChamar(lead, digitado) {
  const bruto = String(digitado || lead.contato_nome || lead.nome_fantasia || lead.razao_social || '').trim();
  if (!bruto || /[a-zà-ÿ]/.test(bruto)) return bruto;
  let x = bruto.replace(/^\s*\d{2}\.\d{3}\.\d{3}\s*-?\s*/, '').trim();
  for (const s of ['LTDA', 'EIRELI', 'EPP', 'MEI', 'ME', 'S/A', 'SA']) {
    const seco = x.replace(/[\s\-,]+$/, '');
    if (seco.length > s.length && seco.slice(-s.length).toUpperCase() === s &&
        /[\s\-,]/.test(seco.charAt(seco.length - s.length - 1))) {
      x = seco.slice(0, seco.length - s.length).replace(/[\s\-,]+$/, '');
    }
  }
  return x.toLowerCase().split(/(\s+)/).map(function (p, i) {
    if (!p.trim()) return p;
    if (i > 0 && ['de', 'da', 'do', 'das', 'dos', 'e'].indexOf(p) >= 0) return p;
    return p.replace(/(^|[\-\/.])([a-zà-ÿ])/g, (_, a, l) => a + l.toUpperCase());
  }).join('');
}

// ★★★★ AS CHAVES NOVAS, CONFERIDAS NOS TRES IDIOMAS. Chave faltando numa
//   lingua nao estoura nada: ela aparece como a propria chave no meio da tela,
//   e quem usa o sistema em espanhol le "rd.zap_grupo_frio" dentro do painel.
const CHAVES = [
  'rd.marcar_todas', 'rd.marcadas_na_pagina', 'rd.zap_titulo', 'rd.zap_sub',
  'rd.zap_grupo_frio', 'rd.zap_grupo_quente', 'rd.zap_quantas_no_grupo',
  'rd.zap_variaveis', 'rd.zap_voltar_padrao', 'rd.zap_assim_chega',
  'rd.zap_montando', 'rd.zap_sem_amostra', 'rd.zap_preparando',
  'rd.zap_enviar', 'rd.zap_enviando', 'rd.zap_vao', 'rd.zap_cabem_hoje',
  'rd.zap_passa_do_teto', 'rd.zap_editar_modelos', 'rd.zap_modelo_desligado',
  'rd.zap_sem_texto', 'rd.zap_sem_campo', 'rd.zap_falta_na_amostra', 'rd.zap_falta_campo_um',
  'rd.zap_falta_campo_todas', 'rd.msg_texto_sem_campo',
  'rd.campo_nome', 'rd.campo_socio', 'rd.campo_cliente', 'rd.campo_cidade', 'rd.campo_estado',
  'rd.campo_bairro', 'rd.campo_ramo', 'rd.campo_vendedor', 'rd.campo_empresa',
];

(async function () {
  console.log('\n═══ O WHATSAPP MOSTRA O QUE VAI SAIR, ANTES DE SAIR ═══\n');

  // ═════ 0 · AS CHAVES NOVAS NOS TRES IDIOMAS ══════════════════════════════
  console.log('=== 0 · AS CHAVES NOVAS EXISTEM NOS TRES IDIOMAS ===');
  {
    const idioma = fs.readFileSync(path.join(raiz(), 'app', 'assets', 'idioma.js'), 'utf8');
    let faltou = 0;
    for (const chave of CHAVES) {
      const quantos = (idioma.match(new RegExp("'" + chave.replace(/\./g, '\\.') + "'\\s*:", 'g')) || []).length;
      if (quantos < 3) { mal('a chave ' + chave + ' aparece ' + quantos + 'x, e precisa dos tres'); faltou++; }
    }
    if (!faltou) ok('as ' + CHAVES.length + ' chaves novas existem em pt, en e es');
    const faixa = idioma.split('\n').filter(function (l) {
      return CHAVES.some(function (c) { return l.indexOf("'" + c + "'") >= 0; });
    });
    const comTravessao = faixa.filter(function (l) { return /—|–/.test(l); });
    conferir(!comTravessao.length, 'e nenhuma tem travessao');
  }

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

  // ── o servidor de mentira da tela de Leads ───────────────────────────────
  function api() {
    const st = { enviouLote: null };
    const responder = (rota, metodo, corpo) => {
      if (rota === '/radar/base') {
        return { ok: true, pronta: true, pode_escolher_ramo: true, pode_escolher_cidade: true,
                 pode_montar_lista: true, teto_dia_whatsapp: 40, primeiro_toque_liberado: true,
                 estados: ['novo', 'trabalhando'], canais: ['ligacao', 'email', 'whatsapp'] };
      }
      if (rota === '/radar/buscas') return { ok: true, buscas: [] };
      if (rota === '/radar/moedas') return { ok: true, saldo: { total: 100, centavos: 1 } };
      if (rota === '/radar/rodada') return { ok: true, rodada: null, saldo: 100 };
      if (rota === '/equipe') return { ok: true, usuarios: [] };
      if (rota === '/radar/fila') {
        return { ok: true, leads: LEADS, resumo: {},
                 canais: ['ligacao', 'email', 'whatsapp'],
                 resultados: ['sem_resposta', 'respondeu', 'recusou'],
                 existem: LEADS.length, couberam: LEADS.length, pagina: 1, paginas: 1,
                 teto_dia_whatsapp: 40 };
      }
      // ★★★★★ A PREVIA: a frase vem DAQUI, montada com o mesmo preencher.
      if (rota === '/radar/leads/lote/previa' && metodo === 'POST') {
        const ids = (corpo && corpo.ids) || [];
        const digitados = (corpo && corpo.textos) || {};
        const emUso = {
          primeira_conversa: digitados.primeira_conversa != null && String(digitados.primeira_conversa).trim()
            ? String(digitados.primeira_conversa) : PADRAO_FRIO,
          retomada: digitados.retomada != null && String(digitados.retomada).trim()
            ? String(digitados.retomada) : PADRAO_QUENTE,
        };
        const erros = { primeira_conversa: conferirTexto(emUso.primeira_conversa),
                        retomada: conferirTexto(emUso.retomada) };
        const padroes = { primeira_conversa: PADRAO_FRIO, retomada: PADRAO_QUENTE };
        const dos = LEADS.filter((l) => ids.indexOf(l.id) >= 0);
        const grupoDe = (l) => (Number(l.toques || 0) > 0 ? 'retomada' : 'primeira_conversa');
        const monta = (l, g) => ({
          lead_id: l.id, empresa_do_lead: l.nome_fantasia || l.razao_social,
          nome: comoChamar(l, corpo && corpo.contato_nome),
          texto: preencher(emUso[g], Object.assign({ nome: comoChamar(l, corpo && corpo.contato_nome),
                                       empresa: 'Lider Commerce', vendedor: 'Alessandro' }, daBase(l))),
          faltando: ['socio', 'bairro'].filter((c) => !daBase(l)[c] && emUso[g].includes('{{' + c + '}}')),
        });
        if (corpo && corpo.so_textos) {
          const amostras = {};
          for (const g of ['primeira_conversa', 'retomada']) {
            const pedido = corpo.amostras && corpo.amostras[g] ? Number(corpo.amostras[g]) : null;
            const l = pedido ? dos.find((x) => x.id === pedido) : dos[0];
            amostras[g] = l ? [monta(l, g)] : [];
          }
          return { ok: true, so_textos: true, padroes, desligados: [], erros, amostras };
        }
        const porGrupo = { primeira_conversa: [], retomada: [] };
        for (const l of dos) porGrupo[grupoDe(l)].push(l);
        const sem_campo = { primeira_conversa: {}, retomada: {} };
        for (const l of dos) {
          const k = ['socio', 'bairro'].filter((c) => !daBase(l)[c]).join(',');
          if (k) sem_campo[grupoDe(l)][k] = (sem_campo[grupoDe(l)][k] || 0) + 1;
        }
        const amostras = {}, exemplos = {};
        for (const g of ['primeira_conversa', 'retomada']) {
          const pedido = corpo.amostras && corpo.amostras[g] ? Number(corpo.amostras[g]) : null;
          const fila = pedido
            ? [...porGrupo[g].filter((x) => x.id === pedido), ...porGrupo[g].filter((x) => x.id !== pedido)]
            : porGrupo[g];
          amostras[g] = fila.slice(0, 3).map((l) => monta(l, g));
          exemplos[g] = porGrupo[g].map((l) => ({ id: l.id, rotulo: l.nome_fantasia || l.razao_social }));
        }
        return { ok: true, alcancados: dos.length,
                 grupos: { primeira_conversa: porGrupo.primeira_conversa.length,
                           retomada: porGrupo.retomada.length },
                 fora: { sem_telefone: 0, bloqueio: 0, recusou: 0, lead: 0,
                         primeiro_toque: 0, numero: 0, sem_numero: 0, a_conferir: 0 },
                 sem_campo, enviados_hoje: 6, teto: 40, cabem_hoje: 34,
                 padroes, desligados: [], erros, amostras, exemplos };
      }
      if (rota === '/radar/leads/lote' && metodo === 'POST') {
        st.enviouLote = corpo;
        return { ok: true, acao: corpo.acao, alcancados: (corpo.ids || []).length,
                 resumo: { enviados: (corpo.ids || []).length, primeira_conversa: 3 } };
      }
      return { ok: true };
    };
    return { responder, st };
  }

  async function abrir(papel) {
    const html = await new Promise((r) => {
      http.get('http://127.0.0.1:' + porta + '/app/leads/', (s) => {
        let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
      });
    });
    const vc = new VirtualConsole();
    const estourou = [];
    vc.on('jsdomError', (e) => {
      const txt = String(e && e.message ? e.message : e);
      if (!DE_FORA.test(txt)) estourou.push(txt);
    });
    const { responder, st } = api();
    const pedidos = [];
    const usuario = { id: 1, nome: 'Alessandro Teste', email: 'a@b.c', papel, conta_id: 6 };
    const dom = new JSDOM(html, {
      url: 'http://127.0.0.1:' + porta + '/app/leads/',
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
      beforeParse(j) {
        j.localStorage.setItem('scale_token', 'token-de-prova');
        j.localStorage.setItem('scale_usuario', JSON.stringify(usuario));
        /* ★★★ EM PORTUGUES DE PROPOSITO: o jsdom se apresenta como en-US, e as
           conferencias que leem palavra (o nome arrumado dentro do balao)
           valem em qualquer lingua, mas o padrao do texto nao. */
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
          pedidos.push({ rota, metodo, corpo });
          const resposta = rota === '/auth/eu' ? { ok:true, usuario } : (responder(rota, metodo, corpo) || { ok:true });
          return { ok:true, status:200, json: async () => resposta, text: async () => JSON.stringify(resposta) };
        };
      },
    });
    const w = dom.window, d = w.document;
    await esperarPor(() => d.querySelectorAll('.lead').length >= 4, { janela: w });
    return { w, d, pedidos, estourou, st, dom };
  }

  const txt = (e) => (e ? e.textContent : '');
  const marcar = (d, id) => {
    const c = d.querySelector('[data-marcar="' + id + '"]');
    if (c) { c.checked = true; c.dispatchEvent(new d.defaultView.Event('change', { bubbles: true })); }
    return !!c;
  };

  // ═════ 1 · O BOTAO ABRE O PAINEL, E NAO MANDA NADA ═══════════════════════
  console.log('=== 1 · O BOTAO ABRE O PAINEL, E NAO MANDA NADA ===');
  const tela = await abrir('dono');
  const { w, d, pedidos, estourou } = tela;
  const t = w.t;
  conferir(!estourou.length, 'a tela carregou sem estourar' + (estourou.length ? ': ' + estourou[0] : ''));
  conferir(d.querySelectorAll('.lead').length === 4, 'os quatro leads estao na tela');

  marcar(d, 11); marcar(d, 12); marcar(d, 13); marcar(d, 14);
  await esperarPor(() => !!d.getElementById('btnLoteZap'), { janela: w });
  const botaoZap = d.getElementById('btnLoteZap');
  conferir(!!botaoZap, 'com empresas marcadas, o botao de WhatsApp aparece');

  const antesDoClique = pedidos.length;
  botaoZap.click();
  // ★★★★★ ESPERA PELO FATO QUE SO ACONTECE DEPOIS DA PREVIA: o textarea do
  //   grupo frio. Esperar pela gaveta aberta seria esperar por algo que o
  //   proprio clique faz na hora, e um defeito que mandasse na mesma hora
  //   tambem deixaria a gaveta aberta.
  await esperarPor(() => !!d.getElementById('zapTexto_primeira_conversa'), { janela: w });
  conferir(!!d.getElementById('gavetaZap') && d.getElementById('gavetaZap').classList.contains('aberta'),
    'o clique abre o painel');
  const depois = pedidos.slice(antesDoClique);
  conferir(!depois.some((p) => p.rota === '/radar/leads/lote'),
    'e NAO mandou nada: era isto que ele fazia em 21/12');
  conferir(depois.some((p) => p.rota === '/radar/leads/lote/previa'),
    'o que ele faz e pedir a previa ao servidor');

  // ═════ 2 · O PAINEL MOSTRA O TEXTO E A FRASE PRONTA ══════════════════════
  console.log('\n=== 2 · O PAINEL MOSTRA O TEXTO PADRAO E A FRASE PRONTA ===');
  const areaFrio = d.getElementById('zapTexto_primeira_conversa');
  const areaQuente = d.getElementById('zapTexto_retomada');
  conferir(!!areaFrio, 'tem um texto para a primeira conversa');
  conferir(!!areaQuente, 'e outro para a retomada: um por grupo da selecao');
  conferir(areaFrio && areaFrio.value === PADRAO_FRIO, 'o da primeira conversa comeca no padrao do banco');
  conferir(areaQuente && areaQuente.value === PADRAO_QUENTE, 'e o da retomada tambem');

  const balaoFrio = d.getElementById('zapBalao_primeira_conversa');
  conferir(!!balaoFrio, 'tem balao de amostra na primeira conversa');
  // ★★★★★ A CONFERENCIA QUE DA SENTIDO A LEVA: o nome dentro do balao e o
  //   ARRUMADO, e nao a razao social crua que saiu em 21/12.
  conferir(txt(balaoFrio).includes('Industria Comercio de Calcados Laranjeiras'),
    'e o nome dentro dele vem arrumado, sem caixa alta e sem LTDA');
  conferir(!/INDUSTRIA COMERCIO/.test(txt(balaoFrio)),
    'a razao social crua nao aparece em lugar nenhum do balao');
  conferir(!/\{\{/.test(txt(balaoFrio)), 'e nenhuma chave sobrou sem preencher');
  const balaoQuente = d.getElementById('zapBalao_retomada');
  conferir(txt(balaoQuente).includes('Dona Marlene'),
    'na retomada o balao usa o contato gravado, que foi escrito por gente');

  // ★★★★ A frase do balao e a do SERVIDOR, letra por letra
  const previa = [...pedidos].reverse().find((p) => p.rota === '/radar/leads/lote/previa');
  conferir(!!previa && Array.isArray(previa.corpo.ids) && previa.corpo.ids.length === 4,
    'a previa foi pedida para as quatro empresas marcadas');

  // ── a caixa informativa ──
  const info = d.getElementById('zapInfo');
  conferir(!!info && txt(info).length > 0, 'tem caixa informativa');
  conferir(txt(info).includes('34'), 'e ela diz quantas cabem hoje');
  conferir(txt(info).includes('40'), 'com o teto do dia junto');

  // ═════ 3 · DIGITAR DESLIGA O ENVIAR ATE A AMOSTRA NOVA CHEGAR ════════════
  console.log('\n=== 3 · DIGITAR DESLIGA O ENVIAR ATE A AMOSTRA NOVA CHEGAR ===');
  const enviar = d.getElementById('btnConfirmarZap');
  conferir(!!enviar && !enviar.disabled, 'com a previa pronta e sem erro, ENVIAR esta ligado');
  areaFrio.value = 'Oi {{nome}}, aqui e {{vendedor}}. Posso mandar uma ideia?';
  areaFrio.dispatchEvent(new w.Event('input', { bubbles: true }));
  conferir(enviar.disabled, 'no instante da tecla, ENVIAR desliga: a frase ainda nao foi vista');
  await esperarPor(() => txt(d.getElementById('zapBalao_primeira_conversa'))
    .includes('Posso mandar uma ideia?'), { janela: w });
  conferir(txt(d.getElementById('zapBalao_primeira_conversa'))
    .includes('Oi Industria Comercio de Calcados Laranjeiras, aqui e Alessandro. Posso mandar uma ideia?'),
    'passada a espera, o balao mostra a frase nova ja preenchida');
  conferir(!d.getElementById('btnConfirmarZap').disabled, 'e ENVIAR volta a ligar');

  // ═════ 4 · TEXTO COM ERRO DESLIGA O ENVIAR ═══════════════════════════════
  console.log('\n=== 4 · TEXTO COM ERRO DESLIGA O ENVIAR, E O ERRO VEM ANTES ===');
  areaFrio.value = 'Oi {{primeiro_nome}}, tudo bem?';
  areaFrio.dispatchEvent(new w.Event('input', { bubbles: true }));
  await esperarPor(() => txt(d.getElementById('zapErro')).length > 0, { janela: w });
  const caixaErro = d.getElementById('zapErro');
  conferir(txt(caixaErro).includes('{{primeiro_nome}}'), 'a variavel que nao existe e acusada pelo nome');
  conferir(!!caixaErro.querySelector('.aviso-erro'), 'e o aviso sai em vermelho, na classe de erro');
  conferir(d.getElementById('btnConfirmarZap').disabled, 'e ENVIAR fica desligado');
  // ★★★★★ ERRO ANTES DA INFORMATIVA, EM CAIXA PROPRIA: regra do projeto, e
  //   aqui com dente, porque a informativa fala de outro assunto.
  conferir(caixaErro.compareDocumentPosition(d.getElementById('zapInfo')) &
           d.defaultView.Node.DOCUMENT_POSITION_FOLLOWING,
    'o erro vem ANTES da caixa informativa');
  conferir(!caixaErro.querySelector('.aviso-atencao'), 'e as duas nao dividem a mesma caixa');

  // ═════ 5 · VOLTAR AO TEXTO PADRAO ════════════════════════════════════════
  console.log('\n=== 5 · VOLTAR AO TEXTO PADRAO ===');
  const voltar = d.getElementById('btnZapPadrao_primeira_conversa');
  conferir(!!voltar, 'tem o botao de voltar ao texto padrao');
  voltar.click();
  await esperarPor(() => d.getElementById('zapTexto_primeira_conversa').value === PADRAO_FRIO, { janela: w });
  conferir(d.getElementById('zapTexto_primeira_conversa').value === PADRAO_FRIO,
    'ele devolve o texto do banco');
  await esperarPor(() => !d.getElementById('btnConfirmarZap').disabled, { janela: w });
  conferir(txt(d.getElementById('zapErro')) === '', 'e o erro some junto');

  // ═════ 6 · TROCAR A EMPRESA DA AMOSTRA ═══════════════════════════════════
  console.log('\n=== 6 · TROCAR A EMPRESA DA AMOSTRA ===');
  const seletor = d.getElementById('zapExemplo_primeira_conversa');
  conferir(!!seletor, 'tem seletor de empresa quando o grupo tem mais de uma');
  if (seletor) {
    seletor.value = '12';
    seletor.dispatchEvent(new w.Event('change', { bubbles: true }));
    await esperarPor(() => txt(d.getElementById('zapBalao_primeira_conversa'))
      .includes('Antonio Vando de Andrade'), { janela: w });
    conferir(txt(d.getElementById('zapBalao_primeira_conversa')).includes('Antonio Vando de Andrade'),
      'trocar a empresa troca a frase do balao');
    conferir(!/12\.345\.678/.test(txt(d.getElementById('zapBalao_primeira_conversa'))),
      'e o numero que a Receita cola no MEI nao aparece');
  }

  // ═════ 6.1 · OS CAMPOS DA EMPRESA (leva 139) ═════════════════════════════
  console.log('\n=== 6.1 · CLICAR NO CAMPO ESCREVE, E QUEM NAO TEM O DADO NAO RECEBE ===');
  {
    const area = d.getElementById('zapTexto_primeira_conversa');
    const botoes = [...d.querySelectorAll('[data-para="zapTexto_primeira_conversa"] [data-campo-da-frase]')];
    conferir(JSON.stringify(botoes.map((b) => b.getAttribute('data-campo-da-frase')).sort()) === JSON.stringify(CAMPOS.slice().sort()),
      'os nove campos estao na tela, e sao os que o servidor aceita');
    conferir(botoes.every((b) => txt(b) && !/rd\.|\{/.test(txt(b))), 'cada um com nome de gente');
    const balao = () => txt(d.getElementById('zapBalao_primeira_conversa'));
    const escrever = async (v, ate) => {
      area.value = v; area.dispatchEvent(new w.Event('input', { bubbles: true }));
      await esperarPor(ate, { janela: w });
    };
    await escrever('Oi , tudo bem?', () => balao() === 'Oi , tudo bem?');
    area.setSelectionRange(3, 3);
    d.querySelector('[data-para="zapTexto_primeira_conversa"] [data-campo-da-frase="bairro"]').click();
    conferir(area.value === 'Oi {{bairro}}, tudo bem?', 'o campo entra onde estava o cursor: ' + area.value);
    conferir(d.getElementById('btnConfirmarZap').disabled, 'e conta como mexer no texto: ENVIAR espera a frase nova');
    await esperarPor(() => balao() === 'Oi Centro, tudo bem?', { janela: w });
    conferir(balao() === 'Oi Centro, tudo bem?', 'o balao mostra o dado da empresa');
    conferir(txt(d.getElementById('zapInfo')).includes(w.t('rd.zap_vao').replace('{{n}}', 4)), 'as quatro continuam recebendo');
    await escrever('Oi {{socio}}, tudo bem?', () => /rd\.|Falta|Missing/.test(balao()) || balao().startsWith('Esta'));
    conferir(balao() === w.t('rd.zap_falta_na_amostra').replace('{{campos}}', w.t('rd.campo_socio')), 'empresa sem socio: a tela diz isso no lugar da frase');
    const info = txt(d.getElementById('zapInfo'));
    conferir(info.includes(w.t('rd.zap_sem_campo').replace('{{n}}', 2)) && info.includes(w.t('rd.zap_vao').replace('{{n}}', 2)),
      'e conta: duas nao recebem, duas recebem');
    conferir(!d.getElementById('btnConfirmarZap').disabled, 'com alguem para receber, ENVIAR continua ligado');
    d.getElementById('btnZapPadrao_primeira_conversa').click();
    await esperarPor(() => balao().includes('falo da Lider Commerce'), { janela: w });
    conferir(!txt(d.getElementById('zapInfo')).includes(w.t('rd.zap_sem_campo').replace('{{n}}', 2)), 'voltar ao padrao tira o aviso');
  }

  // ═════ 7 · ENVIAR MANDA OS TEXTOS ════════════════════════════════════════
  console.log('\n=== 7 · ENVIAR MANDA OS TEXTOS, E NAO SO OS IDS ===');
  await esperarPor(() => !d.getElementById('btnConfirmarZap').disabled, { janela: w });
  d.getElementById('btnConfirmarZap').click();
  await esperarPor(() => pedidos.some((p) => p.rota === '/radar/leads/lote'), { janela: w });
  const lote = pedidos.find((p) => p.rota === '/radar/leads/lote');
  conferir(!!lote, 'o envio chega ao servidor');
  conferir(!!lote && lote.corpo && lote.corpo.acao === 'whatsapp', 'com a acao whatsapp');
  conferir(!!lote && lote.corpo && lote.corpo.textos, 'e com os textos dentro do corpo');
  conferir(!!lote && lote.corpo.textos && lote.corpo.textos.primeira_conversa === PADRAO_FRIO,
    'o texto da primeira conversa e o que estava na tela');
  conferir(!!lote && lote.corpo.textos && lote.corpo.textos.retomada === PADRAO_QUENTE,
    'e o da retomada tambem');
  conferir(!!lote && (lote.corpo.ids || []).length === 4, 'com as quatro empresas');
  conferir(!d.getElementById('gavetaZap').classList.contains('aberta'), 'e o painel fecha');

  // ═════ 8 · MARCAR TODAS, COM ESTADO INTERMEDIARIO ════════════════════════
  console.log('\n=== 8 · MARCAR TODAS DA PAGINA, COM ESTADO INTERMEDIARIO ===');
  const tela2 = await abrir('dono');
  const d2 = tela2.d, w2 = tela2.w;
  const todas = d2.getElementById('marcarTodas');
  conferir(!!todas, 'a caixa de marcar todas existe no cabecalho da lista');
  conferir(!todas.checked && !todas.indeterminate, 'ela nasce vazia, com nada marcado');

  marcar(d2, 11);
  await esperarPor(() => d2.getElementById('marcarTodas').indeterminate === true, { janela: w2 });
  conferir(d2.getElementById('marcarTodas').indeterminate === true,
    'com uma de quatro marcada, ela fica intermediaria');
  conferir(!d2.getElementById('marcarTodas').checked, 'e nao marcada: 1 de 4 nao e "todas"');

  // ★★★★★ O CLIQUE NA INTERMEDIARIA COMPLETA, E NAO ESVAZIA. Esvaziar perderia
  //   a empresa que a pessoa escolheu a mao, que e o pior desfecho possivel.
  d2.getElementById('marcarTodas').click();
  await esperarPor(() => d2.querySelectorAll('[data-marcar]:checked').length === 4, { janela: w2 });
  conferir(d2.querySelectorAll('[data-marcar]:checked').length === 4,
    'o clique na intermediaria completa a pagina');
  conferir(d2.querySelectorAll('.lead.escolhida').length === 4, 'e os quatro cartoes acendem');
  conferir(!d2.getElementById('marcarTodas').indeterminate, 'e ela deixa de ser intermediaria');

  d2.getElementById('marcarTodas').click();
  await esperarPor(() => d2.querySelectorAll('[data-marcar]:checked').length === 0, { janela: w2 });
  conferir(d2.querySelectorAll('[data-marcar]:checked').length === 0,
    'com tudo marcado, o clique esvazia');

  // ═════ 9 · OS MODELOS PADRAO SO PARA O SUPER ADM ═════════════════════════
  console.log('\n=== 9 · EDITAR OS MODELOS PADRAO SO PARA O SUPER ADM ===');
  marcar(d2, 11);
  await esperarPor(() => !!d2.getElementById('btnLoteZap'), { janela: w2 });
  d2.getElementById('btnLoteZap').click();
  await esperarPor(() => !!d2.getElementById('zapTexto_primeira_conversa'), { janela: w2 });
  conferir(!d2.getElementById('btnZapModelos'),
    'o dono da conta NAO ve o atalho: as rotas /plataforma recusariam ele');

  {
    const a = d2.getElementById('zapTexto_primeira_conversa');
    a.value = 'Oi {{socio}}, tudo bem?'; a.dispatchEvent(new w2.Event('input', { bubbles: true }));
    await esperarPor(() => txt(d2.getElementById('zapBalao_primeira_conversa')) === 'Oi João, tudo bem?', { janela: w2 });
    conferir(!d2.getElementById('btnConfirmarZap').disabled, 'a empresa 11 tem socio, e recebe');
  }

  const telaS = await abrir('dono');
  marcar(telaS.d, 12);
  await esperarPor(() => !!telaS.d.getElementById('btnLoteZap'), { janela: telaS.w });
  telaS.d.getElementById('btnLoteZap').click();
  await esperarPor(() => !!telaS.d.getElementById('zapTexto_primeira_conversa'), { janela: telaS.w });
  {
    const a = telaS.d.getElementById('zapTexto_primeira_conversa');
    a.value = 'Oi {{socio}}, tudo bem?'; a.dispatchEvent(new telaS.w.Event('input', { bubbles: true }));
    await esperarPor(() => txt(telaS.d.getElementById('zapErro')).length > 0, { janela: telaS.w });
    // espera a previa nova chegar: antes dela o botao ja estaria desligado por outro motivo
    await esperarPor(() => txt(telaS.d.getElementById('zapBalao_primeira_conversa')) === telaS.w.t('rd.zap_falta_na_amostra').replace('{{campos}}', telaS.w.t('rd.campo_socio')), { janela: telaS.w });
    await new Promise((r) => setTimeout(r, 300));
    conferir(txt(telaS.d.getElementById('zapErro')).includes(telaS.w.t('rd.zap_falta_campo_todas')) && telaS.d.getElementById('btnConfirmarZap').disabled,
      'ninguem com o dado: o erro diz o que fazer, e ENVIAR fica desligado');
  }

  const tela3 = await abrir('super_adm');
  const d3 = tela3.d, w3 = tela3.w;
  marcar(d3, 11);
  await esperarPor(() => !!d3.getElementById('btnLoteZap'), { janela: w3 });
  d3.getElementById('btnLoteZap').click();
  await esperarPor(() => !!d3.getElementById('zapTexto_primeira_conversa'), { janela: w3 });
  conferir(!!d3.getElementById('btnZapModelos'), 'o super ADM ve o atalho para os modelos padrao');

  // ═════ 10 · A TELA DE DISPAROS TEM O ALVO DO ATALHO ══════════════════════
  console.log('\n=== 10 · A TELA DE DISPAROS TEM O ALVO DO ATALHO ===');
  // ★★★★ Conferencia estatica de proposito: o atalho abre OUTRA aba, e o que
  //   pode quebrar sem ninguem ver e o alvo nao existir do outro lado.
  const disparos = fs.readFileSync(path.join(pasta, 'app', 'disparos', 'index.html'), 'utf8');
  conferir(/id="' \+ esc\(d\.slug\) \+ '"/.test(disparos),
    'cada cartao de disparo ganha um id com o slug');
  conferir(/function irAteOHash/.test(disparos), 'e a tela rola ate o hash depois de desenhar');
  conferir(/hashchange/.test(disparos), 'inclusive quando o hash muda com a aba ja aberta');

  servidor.close();
  console.log('\n' + (falhas
    ? 'VERMELHO: ' + falhas + ' falha(s)'
    : 'VERDE: a tela mostra o que vai sair, e so manda o que foi mostrado') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.error('\nESTOUROU: ' + (e && e.stack ? e.stack : e) + '\n');
  process.exit(1);
});

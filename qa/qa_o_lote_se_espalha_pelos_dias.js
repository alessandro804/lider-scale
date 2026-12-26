// ═══════════════════════════════════════════════════════════════════════════
// QA · o lote se espalha pelos dias, na tela
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTA SUITE NASCEU DE UMA FRASE MINHA NA PROPRIA TELA. Na 110.2 a caixa
//   informativa dizia "As outras 263 ficam para amanha", e nao ficavam: sem
//   agendamento elas simplesmente nao saiam. Ele viu a frase, mandou a captura
//   e pediu o agendamento, decidindo que os dias e o numero por dia sao
//   escolha da conta, com a gente recomendando 40.
//
// ★★★★★ O QUE ELA COBRA:
//     1. as chaves novas existem nas tres linguas, sem acento;
//     2. a caixa do agendamento so aparece quando ha o que agendar;
//     3. ligada, ela manda a agenda na previa e o plano volta com DATAS;
//     4. desmarcar todos os dias e ERRO, e trava o envio;
//     5. enviar manda a agenda junto dos textos;
//     6. a frase do teto muda conforme o sistema de fato faz;
//     7. quem nao manda na conta nao mexe no numero por dia;
//     8. o botao do agendado so existe quando ha algo agendado, e a tela
//        cancela por dia e exige dois cliques para cancelar tudo.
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

const CHAVES = [
  'rd.agendadas_botao', 'rd.ag_ligar', 'rd.ag_por_dia', 'rd.ag_recomendado', 'rd.ag_so_dono',
  'rd.dia_seg', 'rd.dia_ter', 'rd.dia_qua', 'rd.dia_qui', 'rd.dia_sex', 'rd.dia_sab', 'rd.dia_dom',
  'rd.ag_sem_plano', 'rd.ag_sem_dia', 'rd.ag_hoje', 'rd.ag_quantas', 'rd.ag_mais_dias',
  'rd.ag_sobraram', 'rd.zap_passa_agendado', 'rd.ag_entraram', 'rd.ag_titulo', 'rd.ag_sub',
  'rd.ag_nada', 'rd.ag_destas_frias', 'rd.ag_cancelar_dia', 'rd.ag_cancelar_tudo',
  'rd.ag_cancelar_tudo_mesmo', 'rd.ag_cancelou',
];

// ── doze empresas frias, e o teto em tres: sobra o que agendar ────────────
const LEADS = [];
for (let i = 0; i < 12; i++) {
  LEADS.push({ id: 200 + i, cnpj: '7911111' + String(100000 + i),
               razao_social: 'QA ESPALHA ' + i + ' LTDA', nome_fantasia: null,
               contato_nome: null, telefone: '379888' + String(7300 + i),
               estado: 'novo', toques: 0 });
}
const PADRAO_FRIO = 'Oi, tudo bem? Aqui e {{vendedor}} da {{empresa}}. Esse e o WhatsApp de {{nome}}?';

// o mesmo calendario do servidor, para o falso nao inventar um plano proprio
const DIAS_DA_SEMANA = ['dom','seg','ter','qua','qui','sex','sab'];
function diaEmTexto(d){
  const m = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + m(d.getMonth() + 1) + '-' + m(d.getDate());
}
function planoDoLote({ quantas, por_dia, dias, comprometidos }){
  const plano = []; let faltam = quantas;
  const d = new Date(); d.setHours(0,0,0,0);
  for (let i = 0; i < 60 && faltam > 0; i++) {
    const data = new Date(d); data.setDate(d.getDate() + i);
    if (dias.indexOf(DIAS_DA_SEMANA[data.getDay()]) < 0) continue;
    const texto = diaEmTexto(data);
    const cabe = por_dia - Number((comprometidos || {})[texto] || 0);
    if (cabe <= 0) continue;
    const vao = Math.min(cabe, faltam);
    plano.push({ data: texto, quantas: vao, hoje: i === 0 });
    faltam -= vao;
  }
  return { plano, sobraram: faltam };
}

(async function () {
  console.log('\n═══ O LOTE SE ESPALHA PELOS DIAS, NA TELA ═══\n');

  console.log('=== 0 · AS CHAVES NOVAS NOS TRES IDIOMAS ===');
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
    conferir(!faixa.filter(function (l) { return /[áàâãéêíóôõúüñç]/i.test(l); }).length,
      'e nenhuma delas tem acento');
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

  function api({ podeMexerNoTeto }) {
    const st = { teto: 3, lote: null, cancelou: [], agendadas: [] };
    const responder = (rota, metodo, corpo) => {
      if (rota === '/radar/base') {
        return { ok:true, pronta:true, pode_escolher_ramo:true, pode_escolher_cidade:true,
                 pode_montar_lista:true, teto_dia_whatsapp: st.teto, teto_recomendado:40,
                 teto_maximo:500, pode_mexer_no_teto: podeMexerNoTeto,
                 primeiro_toque_liberado:true, estados:['novo'], canais:['ligacao','whatsapp'] };
      }
      if (rota === '/radar/buscas') return { ok:true, buscas: [] };
      if (rota === '/radar/moedas') return { ok:true, saldo:{ total:100, centavos:1 } };
      if (rota === '/radar/rodada') return { ok:true, rodada:null, saldo:100 };
      if (rota === '/equipe') return { ok:true, usuarios: [] };
      if (rota === '/radar/fila') {
        return { ok:true, leads: LEADS, resumo:{}, canais:['ligacao','whatsapp'],
                 resultados:['sem_resposta'], existem: LEADS.length, couberam: LEADS.length,
                 pagina:1, paginas:1, teto_dia_whatsapp: st.teto };
      }
      if (rota === '/radar/agendadas') {
        return { ok:true, dias: st.agendadas,
                 total: st.agendadas.reduce((s, x) => s + x.quantas, 0), teto: st.teto };
      }
      if (rota === '/radar/agendadas/cancelar' && metodo === 'POST') {
        st.cancelou.push(corpo);
        if (corpo.tudo) { const n = st.agendadas.reduce((s,x)=>s+x.quantas,0); st.agendadas = []; return { ok:true, cancelados:n }; }
        const achou = st.agendadas.find((x) => x.dia === corpo.dia);
        st.agendadas = st.agendadas.filter((x) => x.dia !== corpo.dia);
        return { ok:true, cancelados: achou ? achou.quantas : 0 };
      }
      if (rota === '/radar/teto-dia' && metodo === 'PUT') {
        st.teto = Number(corpo.por_dia);
        return { ok:true, teto_dia_whatsapp: st.teto, recomendado:40 };
      }
      if (rota === '/radar/leads/lote/previa' && metodo === 'POST') {
        const ids = corpo.ids || [];
        const dos = LEADS.filter((l) => ids.indexOf(l.id) >= 0);
        const padroes = { primeira_conversa: PADRAO_FRIO, retomada: 'Ola {{nome}}.' };
        const amostra = (l) => ({ lead_id: l.id, nome: 'Qa Espalha', texto: 'Oi, tudo bem? Aqui e Alessandro da Lider Commerce. Esse e o WhatsApp de Qa Espalha?' });
        if (corpo.so_textos) {
          return { ok:true, so_textos:true, padroes, desligados:[],
                   erros:{ primeira_conversa:[], retomada:[] },
                   amostras:{ primeira_conversa:[amostra(dos[0] || LEADS[0])], retomada:[] } };
        }
        const plano = corpo.agenda
          ? planoDoLote({ quantas: dos.length, por_dia: st.teto, dias: corpo.agenda.dias, comprometidos: {} })
          : { plano: null, sobraram: 0 };
        return { ok:true, alcancados: dos.length,
                 grupos:{ primeira_conversa: dos.length, retomada: 0 },
                 fora:{ sem_telefone:0, bloqueio:0, recusou:0, lead:0, primeiro_toque:0,
                        numero:0, sem_numero:0, a_conferir:0 },
                 enviados_hoje:0, teto: st.teto, cabem_hoje: st.teto,
                 teto_recomendado:40, teto_maximo:500, pode_mexer_no_teto: podeMexerNoTeto,
                 padroes, desligados:[], erros:{ primeira_conversa:[], retomada:[] },
                 amostras:{ primeira_conversa:[amostra(dos[0])], retomada:[] },
                 exemplos:{ primeira_conversa: dos.slice(0,12).map((l)=>({id:l.id,rotulo:'Qa Espalha'})), retomada:[] },
                 plano: plano.plano, sobraram: plano.sobraram };
      }
      if (rota === '/radar/leads/lote' && metodo === 'POST') {
        st.lote = corpo;
        const n = (corpo.ids || []).length;
        st.agendadas = [
          { dia: diaEmTexto(new Date(Date.now() + 86400000)), quantas: 3, primeira_conversa: 3 },
          { dia: diaEmTexto(new Date(Date.now() + 2 * 86400000)), quantas: 3, primeira_conversa: 3 },
        ];
        return { ok:true, acao:'whatsapp', alcancados:n,
                 resumo:{ enviados:n, agendadas:n-3, primeira_conversa:n } };
      }
      return { ok:true };
    };
    return { responder, st };
  }

  async function abrir(papel, podeMexerNoTeto) {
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
    const { responder, st } = api({ podeMexerNoTeto: !!podeMexerNoTeto });
    const pedidos = [];
    const usuario = { id: 1, nome: 'Alessandro Teste', email: 'a@b.c', papel, conta_id: 6 };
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
          pedidos.push({ rota, metodo, corpo });
          const resposta = rota === '/auth/eu' ? { ok:true, usuario } : (responder(rota, metodo, corpo) || { ok:true });
          return { ok:true, status:200, json: async () => resposta, text: async () => JSON.stringify(resposta) };
        };
      },
    });
    const w = dom.window, d = w.document;
    await esperarPor(() => d.querySelectorAll('.lead').length >= 12, { janela: w });
    return { w, d, pedidos, estourou, st };
  }

  const txt = (e) => (e ? e.textContent : '');
  const marcarTodas = async (d, w) => {
    const c = d.getElementById('marcarTodas');
    c.click();
    await esperarPor(() => d.querySelectorAll('[data-marcar]:checked').length === 12, { janela: w });
  };

  // ═════ 1 · A CAIXA SO APARECE QUANDO HA O QUE AGENDAR ═══════════════════
  console.log('\n=== 1 · A CAIXA DO AGENDAMENTO SO APARECE QUANDO HA O QUE AGENDAR ===');
  const tela = await abrir('dono', true);
  const { w, d, pedidos, st } = tela;
  conferir(!tela.estourou.length, 'a tela carregou sem estourar' + (tela.estourou.length ? ': ' + tela.estourou[0] : ''));

  // com UMA empresa marcada e teto 3, nada passa do dia
  const uma = d.querySelector('[data-marcar="200"]');
  uma.checked = true; uma.dispatchEvent(new d.defaultView.Event('change', { bubbles: true }));
  await esperarPor(() => !!d.getElementById('btnLoteZap'), { janela: w });
  d.getElementById('btnLoteZap').click();
  await esperarPor(() => !!d.getElementById('zapTexto_primeira_conversa'), { janela: w });
  conferir(!d.getElementById('zapAgendar'),
    'com uma empresa e teto 3, a caixa de agendar nem aparece');
  d.getElementById('btnFecharZap').click();

  // ═════ 2 · COM DOZE, ELA APARECE E O PLANO VEM COM DATAS ════════════════
  console.log('\n=== 2 · COM DOZE EMPRESAS E TETO 3, ELA APARECE ===');
  await marcarTodas(d, w);
  d.getElementById('btnLoteZap').click();
  await esperarPor(() => !!d.getElementById('zapAgendar'), { janela: w });
  conferir(!!d.getElementById('zapAgendar'), 'a caixa de agendar aparece');
  conferir(!d.getElementById('zapDias'), 'e nasce desligada, sem os dias na tela');
  const info = d.getElementById('zapInfo');
  conferir(/selecione essas de novo/i.test(txt(info)),
    'desligada, a caixa informativa diz a verdade: as outras nao saem hoje');

  d.getElementById('zapAgendar').click();
  await esperarPor(() => !!d.getElementById('zapDias'), { janela: w });
  conferir(!!d.getElementById('zapDias'), 'ligada, os dias da semana aparecem');
  conferir(d.querySelectorAll('#zapDias [data-dia]').length === 7, 'os sete dias, e nao so os uteis');
  conferir(d.querySelectorAll('#zapDias [data-dia]:checked').length === 5,
    'com segunda a sexta ja marcados, que e so o padrao');

  const comAgenda = [...pedidos].reverse().find((x) => x.rota === '/radar/leads/lote/previa' && x.corpo && x.corpo.agenda);
  conferir(!!comAgenda, 'ligar manda a agenda na previa');
  await esperarPor(() => !!d.querySelector('#zapPlano .plano .linha'), { janela: w });
  const linhas = d.querySelectorAll('#zapPlano .plano .linha');
  conferir(linhas.length === 4, 'o plano mostra quatro dias para doze empresas a tres por dia');
  // ★★★★★ A DATA DE VERDADE NA TELA E O QUE PERMITE VER UM FERIADO NO MEIO.
  // ★★★★ O PADRAO E SEGUNDA A SEXTA, entao no fim de semana a primeira linha e a
  //   segunda-feira, e nao pode dizer hoje. Ate 26/12, um sabado, a suite cobrava
  //   sempre a data de hoje, e reprovava (e travava a publicacao) todo fim de semana.
  const primeiro = new Date(); primeiro.setHours(0, 0, 0, 0);
  const ehUtil = primeiro.getDay() !== 0 && primeiro.getDay() !== 6;
  while (primeiro.getDay() === 0 || primeiro.getDay() === 6) primeiro.setDate(primeiro.getDate() + 1);
  const dd = String(primeiro.getDate()).padStart(2, '0');
  conferir(txt(linhas[0]).indexOf(dd) >= 0, 'e a primeira linha traz a data do primeiro dia de envio, por extenso');
  conferir(/hoje/i.test(txt(linhas[0])) === ehUtil, ehUtil ? 'marcada como hoje' : 'sem dizer hoje, porque hoje nao e dia de envio');
  conferir(/3 mensagens/.test(txt(linhas[0])), 'com quantas vao naquele dia');
  conferir(/ficam agendadas/i.test(txt(d.getElementById('zapInfo'))),
    'e a caixa informativa passa a dizer que as outras ficam agendadas');

  // ═════ 3 · OS DIAS SAO ESCOLHA, E NENHUM DIA E ERRO ═════════════════════
  console.log('\n=== 3 · OS DIAS SAO ESCOLHA, E NENHUM DIA E ERRO ===');
  const sab = d.querySelector('#zapDias [data-dia="sab"]');
  sab.checked = true; sab.dispatchEvent(new w.Event('change', { bubbles: true }));
  await esperarPor(() => {
    const u = [...pedidos].reverse().find((x) => x.rota === '/radar/leads/lote/previa' && x.corpo && x.corpo.agenda);
    return u && u.corpo.agenda.dias.indexOf('sab') >= 0;
  }, { janela: w });
  ok('marcar sabado vai para o servidor na previa seguinte');

  for (const c of d.querySelectorAll('#zapDias [data-dia]')) {
    if (c.checked) { c.checked = false; c.dispatchEvent(new w.Event('change', { bubbles: true })); }
  }
  /* ★★★★★ ESPERAR O BOTAO FICAR DESLIGADO AQUI SERIA ESPERAR PELA COISA
     ERRADA, e isto ja passou verde com o defeito plantado: trocar um dia
     dispara uma previa, e enquanto ela corre o botao fica desligado DE
     QUALQUER JEITO. A conferencia so vale depois de a previa assentar, que e
     quando o balao volta a mostrar a frase em vez de "Montando". */
  const assentou = () => !/montando/i.test(txt(d.getElementById('zapBalao_primeira_conversa')));
  await esperarPor(() => assentou() && /pelo menos um dia/i.test(txt(d.getElementById('zapErro'))), { janela: w });
  conferir(assentou(), 'a previa assentou antes da conferencia');
  conferir(d.getElementById('btnConfirmarZap').disabled,
    'sem nenhum dia marcado, ENVIAR continua travado DEPOIS de a previa assentar');
  conferir(/pelo menos um dia/i.test(txt(d.getElementById('zapErro'))),
    'e o erro diz para escolher pelo menos um dia');
  const seg = d.querySelector('#zapDias [data-dia="seg"]');
  seg.checked = true; seg.dispatchEvent(new w.Event('change', { bubbles: true }));
  await esperarPor(() => assentou() && !d.getElementById('btnConfirmarZap').disabled, { janela: w });
  conferir(!d.getElementById('btnConfirmarZap').disabled, 'voltando um dia, ENVIAR destrava');

  // ═════ 4 · ENVIAR MANDA A AGENDA ════════════════════════════════════════
  console.log('\n=== 4 · ENVIAR MANDA A AGENDA JUNTO DOS TEXTOS ===');
  d.getElementById('btnConfirmarZap').click();
  await esperarPor(() => pedidos.some((x) => x.rota === '/radar/leads/lote'), { janela: w });
  const lote = pedidos.find((x) => x.rota === '/radar/leads/lote');
  conferir(!!lote.corpo.agenda, 'o envio leva a agenda');
  conferir(JSON.stringify(lote.corpo.agenda.dias) === JSON.stringify(['seg']),
    'com exatamente os dias que estavam marcados');
  conferir(!!lote.corpo.textos, 'e os textos continuam indo junto');

  // ═════ 5 · O BOTAO DO AGENDADO, E A TELA DE CANCELAR ════════════════════
  console.log('\n=== 5 · O BOTAO DO AGENDADO, E A TELA DE CANCELAR ===');
  await esperarPor(() => !!d.getElementById('btnAgendadas'), { janela: w });
  conferir(!!d.getElementById('btnAgendadas'), 'depois de agendar, o botao aparece na barra');
  conferir(/6/.test(txt(d.getElementById('btnAgendadas'))), 'com o numero do que esta agendado');

  d.getElementById('btnAgendadas').click();
  await esperarPor(() => d.getElementById('gavetaAgenda').classList.contains('aberta'), { janela: w });
  conferir(d.querySelectorAll('#agCorpo .linha').length === 2, 'a tela lista os dois dias agendados');
  conferir(!!d.querySelector('#agCorpo [data-cancelar-dia]'), 'com um cancelar por dia');

  d.querySelector('#agCorpo [data-cancelar-dia]').click();
  await esperarPor(() => st.cancelou.length > 0, { janela: w });
  conferir(!!st.cancelou[0].dia, 'cancelar um dia manda o dia ao servidor');
  await esperarPor(() => d.querySelectorAll('#agCorpo .linha').length === 1, { janela: w });
  conferir(d.querySelectorAll('#agCorpo .linha').length === 1, 'e aquele dia some da tela');

  // ★★★★★ DOIS CLIQUES PARA CANCELAR TUDO, e sem `confirm` nativo: perder
  //   centenas de mensagens preparadas por um clique errado seria caro, e um
  //   dialogo do navegador nem caberia o numero.
  const antesDoTudo = st.cancelou.length;
  d.getElementById('btnCancelarTudo').click();
  conferir(st.cancelou.length === antesDoTudo, 'o primeiro clique em cancelar tudo NAO cancela');
  conferir(/toque de novo/i.test(txt(d.getElementById('btnCancelarTudo'))),
    'e o botao passa a pedir o segundo toque, com o numero');
  d.getElementById('btnCancelarTudo').click();
  await esperarPor(() => st.cancelou.length > antesDoTudo, { janela: w });
  conferir(!!st.cancelou[st.cancelou.length - 1].tudo, 'o segundo clique cancela tudo');

  // ═════ 6 · O NUMERO POR DIA TEM DONO ════════════════════════════════════
  console.log('\n=== 6 · O NUMERO POR DIA TEM DONO ===');
  const tela2 = await abrir('closer', false);
  await marcarTodas(tela2.d, tela2.w);
  tela2.d.getElementById('btnLoteZap').click();
  await esperarPor(() => !!tela2.d.getElementById('zapAgendar'), { janela: tela2.w });
  tela2.d.getElementById('zapAgendar').click();
  await esperarPor(() => !!tela2.d.getElementById('zapPorDia'), { janela: tela2.w });
  conferir(tela2.d.getElementById('zapPorDia').disabled,
    'quem nao manda na conta ve o numero, e nao mexe nele');
  conferir(/somente quem manda/i.test(txt(tela2.d.getElementById('zapCorpo'))),
    'e a tela diz por que');

  const campo = d.getElementById('zapPorDia');
  conferir(campo === null || !campo.disabled, 'e o dono mexe');

  servidor.close();
  console.log('\n' + (falhas
    ? 'VERMELHO: ' + falhas + ' falha(s)'
    : 'VERDE: a tela espalha pelos dias escolhidos, e da para desfazer') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.error('\nESTOUROU: ' + (e && e.stack ? e.stack : e) + '\n');
  process.exit(1);
});

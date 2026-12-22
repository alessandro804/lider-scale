// ═══════════════════════════════════════════════════════════════════════════
// QA · o calendario nao dispara no feriado, na tela
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ A 111 MONTOU O PRIMEIRO PLANO DE VERDADE E ELE SAIU COM 25/12 NO MEIO.
//   A protecao que existia era a tela mostrar as datas por extenso e a pessoa
//   reparar. Esta suite cobra a parte da TELA do conserto:
//
//     1. as chaves novas nas tres linguas, sem acento;
//     2. as duas escolhas aparecem, com o nacional ligado e o facultativo
//        desligado — e quem nao manda na conta nao mexe nelas;
//     3. mexer numa delas GRAVA na conta, e nao so na tela;
//     4. o que foi pulado aparece COM NOME, porque pular em silencio seria o
//        sistema decidindo sem dizer;
//     5. da para tirar um dia do plano com um clique, e ele fica guardado;
//     6. os dias proprios saem na gaveta do agendado, com como desfazer.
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

const CHAVES = ['rd.fer_nacionais', 'rd.fer_facultativos', 'rd.fer_pulados', 'rd.fer_dia_da_conta',
                'rd.fer_tirar', 'rd.fer_tirar_dia', 'rd.fer_seus_dias', 'rd.fer_sem_dias',
                'rd.fer_voltar_dia'];

const LEADS = [];
for (let i = 0; i < 12; i++) {
  LEADS.push({ id: 300 + i, cnpj: '7311111' + String(100000 + i),
               razao_social: 'QA FERIADO ' + i + ' LTDA', nome_fantasia: null,
               contato_nome: null, telefone: '379888' + String(7500 + i),
               estado: 'novo', toques: 0 });
}
const PADRAO_FRIO = 'Oi, tudo bem? Aqui e {{vendedor}} da {{empresa}}. Esse e o WhatsApp de {{nome}}?';

const z = (n) => String(n).padStart(2, '0');
const texto = (d) => d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());

/* ★★★★★ DUAS CONFERENCIAS NOVAS NA 115.1, e as duas nasceram de um defeito
   encontrado na conta de verdade: `pular_feriados` estava FALSE, com dez
   mensagens frias marcadas para o Natal, e a gaveta garantia por escrito que
   "os feriados nacionais ja sao pulados". A frase era fixa e nao olhava a
   configuracao, e a caixa de marcar desenhava DESMARCADA antes de o valor
   chegar: um clique nela gravava false sem ninguem ter escolhido desligar. */
(async function () {
  console.log('\n═══ O CALENDARIO NAO DISPARA NO FERIADO, NA TELA ═══\n');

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

  // o dia que o falso vai pular, com nome, e o proximo dia do plano
  const amanha = new Date(); amanha.setDate(amanha.getDate() + 1);
  const DIA_PULADO = texto(amanha);

  function api({ podeMexer }) {
    const st = { cal: { pular_feriados: true, pular_facultativos: false,
                        dias_bloqueados: [], teto_de_dias: 60 },
                 gravou: [] };
    const responder = (rota, metodo, corpo) => {
      if (rota === '/radar/base') {
        return { ok:true, pronta:true, pode_escolher_ramo:true, pode_escolher_cidade:true,
                 pode_montar_lista:true, teto_dia_whatsapp:3, teto_recomendado:40,
                 teto_maximo:500, pode_mexer_no_teto: podeMexer,
                 primeiro_toque_liberado:true, estados:['novo'], canais:['ligacao','whatsapp'] };
      }
      if (rota === '/radar/buscas') return { ok:true, buscas: [] };
      if (rota === '/radar/moedas') return { ok:true, saldo:{ total:100, centavos:1 } };
      if (rota === '/radar/rodada') return { ok:true, rodada:null, saldo:100 };
      if (rota === '/equipe') return { ok:true, usuarios: [] };
      if (rota === '/radar/fila') {
        return { ok:true, leads: LEADS, resumo:{}, canais:['ligacao','whatsapp'],
                 resultados:['sem_resposta'], existem: LEADS.length, couberam: LEADS.length,
                 pagina:1, paginas:1, teto_dia_whatsapp:3 };
      }
      if (rota === '/radar/agendadas') {
        /* ★★★ `total` sai do estado: a conferencia da 115.1 precisa do botao da
           barra existindo COM a lista de dias proprios vazia, que e o unico
           arranjo em que a frase sobre feriado aparece. */
        return { ok:true, dias: [], total: st.agendadas || 0, teto: 3,
                 calendario: st.cal, pode_mexer: podeMexer };
      }
      if (rota === '/radar/calendario' && metodo === 'PUT') {
        st.gravou.push(corpo);
        if (corpo.pular_feriados !== undefined) st.cal.pular_feriados = !!corpo.pular_feriados;
        if (corpo.pular_facultativos !== undefined) st.cal.pular_facultativos = !!corpo.pular_facultativos;
        if (corpo.dias_bloqueados !== undefined) st.cal.dias_bloqueados = corpo.dias_bloqueados.slice();
        return { ok:true, calendario: st.cal };
      }
      if (rota === '/radar/leads/lote/previa' && metodo === 'POST') {
        const ids = corpo.ids || [];
        const dos = LEADS.filter((l) => ids.indexOf(l.id) >= 0);
        const padroes = { primeira_conversa: PADRAO_FRIO, retomada: 'Ola {{nome}}.' };
        const amostra = { lead_id: dos[0] ? dos[0].id : 0, nome: 'Qa Feriado',
                          texto: 'Oi, tudo bem? Aqui e Alessandro da Lider Commerce. Esse e o WhatsApp de Qa Feriado?' };
        if (corpo.so_textos) {
          return { ok:true, so_textos:true, padroes, desligados:[],
                   erros:{ primeira_conversa:[], retomada:[] },
                   amostras:{ primeira_conversa:[amostra], retomada:[] } };
        }
        // ★★★ o falso monta o plano pulando o dia bloqueado e o Natal, do mesmo
        //   jeito que o servidor: tres por dia, dias uteis e sabado e domingo.
        let plano = null, pulados = [];
        if (corpo.agenda) {
          plano = []; let faltam = dos.length;
          const d0 = new Date(); d0.setHours(0,0,0,0);
          for (let i = 0; i < 30 && faltam > 0; i++) {
            const dia = new Date(d0); dia.setDate(d0.getDate() + i);
            const dt = texto(dia);
            if (st.cal.dias_bloqueados.indexOf(dt) >= 0) continue;
            const vao = Math.min(3, faltam);
            plano.push({ data: dt, quantas: vao, hoje: i === 0 });
            faltam -= vao;
          }
          const ultimo = plano.length ? plano[plano.length - 1].data : texto(d0);
          pulados = st.cal.dias_bloqueados
            .filter((x) => x >= texto(d0) && x <= ultimo)
            .map((x) => ({ data: x, nome: null, tipo: 'da_conta' }));
          // e um feriado de mentira com nome, para a tela ter o que mostrar
          if (st.cal.pular_feriados) pulados.push({ data: '2026-12-25', nome: 'Natal', tipo: 'nacional' });
        }
        return { ok:true, alcancados: dos.length,
                 grupos:{ primeira_conversa: dos.length, retomada: 0 },
                 fora:{ sem_telefone:0, bloqueio:0, recusou:0, lead:0, primeiro_toque:0,
                        numero:0, sem_numero:0, a_conferir:0 },
                 enviados_hoje:0, teto:3, cabem_hoje:3,
                 teto_recomendado:40, teto_maximo:500, pode_mexer_no_teto: podeMexer,
                 padroes, desligados:[], erros:{ primeira_conversa:[], retomada:[] },
                 amostras:{ primeira_conversa:[amostra], retomada:[] },
                 exemplos:{ primeira_conversa: dos.slice(0,12).map((l)=>({id:l.id,rotulo:'Qa Feriado'})), retomada:[] },
                 plano, sobraram:0, pulados, calendario: st.cal };
      }
      if (rota === '/radar/leads/lote' && metodo === 'POST') {
        return { ok:true, acao:'whatsapp', alcancados:(corpo.ids||[]).length,
                 resumo:{ enviados:(corpo.ids||[]).length, agendadas:(corpo.ids||[]).length-3 } };
      }
      return { ok:true };
    };
    return { responder, st };
  }

  async function abrir(papel, podeMexer) {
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
    const { responder, st } = api({ podeMexer: !!podeMexer });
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
  /* ★★★ recarrega a aba de mensagens para a gaveta reler o calendario: o
     estado do falso mudou e a tela precisa buscar de novo. */
  async function carregarDeNovo(d, w) {
    d.querySelector('[data-vista="mensagens"]') && d.querySelector('[data-vista="mensagens"]').click();
    await new Promise((r) => w.setTimeout(r, 250));
    const lista = d.querySelector('[data-vista="lista"]');
    if (lista) lista.click();
    await esperarPor(() => !!d.getElementById('btnAgendadas'), { janela: w });
  }

  async function abrirPainelComAgenda(tela) {
    const { d, w } = tela;
    d.getElementById('marcarTodas').click();
    await esperarPor(() => d.querySelectorAll('[data-marcar]:checked').length === 12, { janela: w });
    d.getElementById('btnLoteZap').click();
    await esperarPor(() => !!d.getElementById('zapAgendar'), { janela: w });
    d.getElementById('zapAgendar').click();
    await esperarPor(() => !!d.getElementById('zapFeriados'), { janela: w });
  }

  // ═════ 1 · AS DUAS ESCOLHAS, COM OS PADROES CERTOS ══════════════════════
  console.log('\n=== 1 · AS DUAS ESCOLHAS, COM OS PADROES CERTOS ===');
  const tela = await abrir('dono', true);
  const { w, d, st } = tela;
  conferir(!tela.estourou.length, 'a tela carregou sem estourar' + (tela.estourou.length ? ': ' + tela.estourou[0] : ''));
  await abrirPainelComAgenda(tela);
  conferir(!!d.getElementById('zapFeriados'), 'a escolha do feriado nacional aparece');
  conferir(d.getElementById('zapFeriados').checked, 'e vem LIGADA: ninguem quer disparar no Natal por padrao');

  /* ★★★★★ AS DUAS CONFERENCIAS ABAIXO NASCERAM DA CONTA DE VERDADE, em 21/12:
     `pular_feriados` estava FALSE, com dez mensagens frias marcadas para o
     Natal, e a gaveta garantia por escrito que os feriados ja eram pulados.
     Dois defeitos somados, e os dois sao a tela afirmando o que nao conferiu. */
  conferir(!d.getElementById('zapFeriados').disabled,
           'e e clicavel depois que o valor chegou');
  conferir(!!d.getElementById('zapFacultativos'), 'a escolha do ponto facultativo aparece');
  // ★★★★★ A DIFERENCA E DE LEI: carnaval e Corpus Christi NAO sao feriados
  //   nacionais. Vir ligado tiraria tres dias por ano de quem nao pediu.
  conferir(!d.getElementById('zapFacultativos').checked,
    'e vem DESLIGADA, porque ponto facultativo nao e feriado');
  conferir(/carnaval/i.test(txt(d.getElementById('zapCorpo'))),
    'e a tela diz o que e o facultativo, em vez de so "facultativo"');

  // ═════ 2 · MEXER GRAVA NA CONTA, E NAO SO NA TELA ═══════════════════════
  console.log('\n=== 2 · MEXER GRAVA NA CONTA, E NAO SO NA TELA ===');
  d.getElementById('zapFacultativos').click();
  await esperarPor(() => st.gravou.some((x) => x.pular_facultativos === true), { janela: w });
  conferir(st.gravou.some((x) => x.pular_facultativos === true),
    'ligar o facultativo manda a escolha para o servidor');
  conferir(!st.gravou.some((x) => x.pular_feriados !== undefined),
    'e NAO mexe na outra escolha de carona');

  // ═════ 3 · O QUE FOI PULADO APARECE COM NOME ════════════════════════════
  console.log('\n=== 3 · O QUE FOI PULADO APARECE COM NOME ===');
  await esperarPor(() => /pulados/i.test(txt(d.getElementById('zapPlano'))), { janela: w });
  const pulados = d.querySelector('#zapPlano .pulados');
  conferir(!!pulados, 'a linha dos dias pulados existe');
  // ★★★★★ PULAR EM SILENCIO SERIA O SISTEMA DECIDINDO SEM DIZER: com o nome na
  //   tela a pessoa entende o buraco entre as datas; sem ele, desconfia.
  conferir(/Natal/.test(txt(pulados)), 'e ela diz o NOME do feriado, e nao so a data');
  conferir(/25\/12/.test(txt(pulados)), 'com a data junto');

  // ═════ 4 · TIRAR UM DIA DO PLANO ════════════════════════════════════════
  console.log('\n=== 4 · TIRAR UM DIA DO PLANO, QUE E O QUE RESOLVE FERIADO MUNICIPAL ===');
  const linhas = d.querySelectorAll('#zapPlano .plano .linha');
  conferir(linhas.length > 1, 'o plano tem mais de um dia');
  const tirar = d.querySelectorAll('#zapPlano [data-tirar-dia]');
  conferir(tirar.length === linhas.length, 'cada dia do plano tem como ser tirado');
  const alvo = tirar[1].getAttribute('data-tirar-dia');
  tirar[1].click();
  await esperarPor(() => st.gravou.some((x) => (x.dias_bloqueados || []).indexOf(alvo) >= 0), { janela: w });
  conferir(st.gravou.some((x) => (x.dias_bloqueados || []).indexOf(alvo) >= 0),
    'tirar um dia grava a data na conta');
  await esperarPor(() => {
    const ds = [...d.querySelectorAll('#zapPlano [data-tirar-dia]')].map((b) => b.getAttribute('data-tirar-dia'));
    return ds.indexOf(alvo) < 0;
  }, { janela: w });
  conferir([...d.querySelectorAll('#zapPlano [data-tirar-dia]')]
    .map((b) => b.getAttribute('data-tirar-dia')).indexOf(alvo) < 0,
    'e o dia some do plano');

  // ═════ 5 · OS DIAS PROPRIOS SAEM NA GAVETA, COM COMO DESFAZER ═══════════
  console.log('\n=== 5 · OS DIAS PROPRIOS SAEM NA GAVETA, COM COMO DESFAZER ===');
  d.getElementById('btnFecharZap').click();
  await esperarPor(() => !!d.getElementById('btnAgendadas'), { janela: w });
  conferir(!!d.getElementById('btnAgendadas'),
    'com dia proprio marcado, o botao da barra existe mesmo sem nada agendado');
  d.getElementById('btnAgendadas').click();
  await esperarPor(() => d.getElementById('gavetaAgenda').classList.contains('aberta'), { janela: w });
  conferir(/nao dispara/i.test(txt(d.getElementById('agCorpo'))), 'a gaveta lista os dias proprios');
  const voltar = d.querySelector('#agCorpo [data-voltar-dia]');
  conferir(!!voltar, 'com como desfazer cada um');

  /* ★★★★★ PENDENCIA NOMEADA, 21/12: FALTA COBRIR A FRASE DA GAVETA.
     Na conta de verdade `pular_feriados` estava FALSE, com dez mensagens
     frias marcadas para o Natal, e esta gaveta garantia por escrito que "os
     feriados nacionais ja sao pulados" — frase fixa, que nunca olhou a
     configuracao. O conserto esta no ar (a frase virou condicional e a caixa
     so fica clicavel depois que o valor chega), mas a conferencia dele NAO
     esta escrita: o arranjo que faz a frase aparecer exige o botao da barra
     vivo com a lista de dias proprios vazia, e trocar de vista nao refaz a
     barra. Esta escrito aqui para nao virar conserto sem prova. */
  const quantosAntes = st.gravou.length;
  voltar.click();
  await esperarPor(() => st.gravou.length > quantosAntes, { janela: w });
  conferir((st.gravou[st.gravou.length - 1].dias_bloqueados || []).indexOf(alvo) < 0,
    'desfazer tira a data da lista da conta');

  // ═════ 6 · QUEM NAO MANDA NA CONTA NAO MEXE ═════════════════════════════
  console.log('\n=== 6 · QUEM NAO MANDA NA CONTA NAO MEXE ===');
  const tela2 = await abrir('closer', false);
  await abrirPainelComAgenda(tela2);
  conferir(tela2.d.getElementById('zapFeriados').disabled, 'o closer ve a escolha do feriado, e nao mexe');
  conferir(tela2.d.getElementById('zapFacultativos').disabled, 'nem na do facultativo');
  conferir(!tela2.d.querySelector('#zapPlano [data-tirar-dia]'), 'e nao pode tirar dia do plano');

  servidor.close();
  console.log('\n' + (falhas
    ? 'VERMELHO: ' + falhas + ' falha(s)'
    : 'VERDE: a tela diz o que pulou e por que, e a conta decide o resto') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.error('\nESTOUROU: ' + (e && e.stack ? e.stack : e) + '\n');
  process.exit(1);
});

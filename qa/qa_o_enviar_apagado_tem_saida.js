// ═══════════════════════════════════════════════════════════════════════════
// QA · o ENVIAR apagado tem saida no proprio painel
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ EM 28/12 ele marcou 43 empresas e o ENVIAR nao acendia. A chave do
//   primeiro contato estava travada em Conexoes, e o painel nao dizia isso nem
//   levava ate la. E o topo dizia "vai sair para 43" sobre 43 que nao recebiam.
//
// ★★★★ A CHAVE DO SERVIDOR DE MENTIRA MUDA QUANDO O PUT CHEGA, e a previa
//   responde por ela: se a tela so fingisse liberar, o ENVIAR nao acenderia.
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

(async function () {
  console.log('\n═══ O ENVIAR APAGADO TEM SAIDA NO PROPRIO PAINEL ═══\n');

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

  // ── abrir uma tela com a API falsa ───────────────────────────────────────
  // `responder(rota, metodo, corpo)` decide a resposta; cada pedido fica em
  // `pedidos` com metodo e corpo, que e onde moram as conferencias do fio.
  async function abrir(caminho, { papel, lingua, responder }) {
    const html = await new Promise((r) => {
      http.get('http://127.0.0.1:' + porta + caminho, (s) => {
        let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
      });
    });
    const vc = new VirtualConsole();
    const estourou = [];
    vc.on('jsdomError', (e) => {
      const txt = String(e && e.message ? e.message : e);
      if (!DE_FORA.test(txt)) estourou.push(txt);
    });
    const pedidos = [];
    const usuario = { id:1, nome:'Alessandro Teste', email:'a@b.c', papel, conta_id:6 };
    const dom = new JSDOM(html, {
      url: 'http://127.0.0.1:' + porta + caminho,
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
      virtualConsole: vc,
      beforeParse(j) {
        j.localStorage.setItem('scale_token', 'token-de-prova');
        j.localStorage.setItem('scale_usuario', JSON.stringify(usuario));
        if (lingua) j.localStorage.setItem('scale_idioma', lingua);
        j.matchMedia = j.matchMedia || function () {
          return { matches:false, addListener(){}, removeListener(){},
                   addEventListener(){}, removeEventListener(){} };
        };
        j.fetch = async (url, opcoes) => {
          const inteira = String(url).replace(/^https?:\/\/[^/]+/, '');
          const rota = inteira.split('?')[0];
          const metodo = String((opcoes && opcoes.method) || 'GET').toUpperCase();
          let corpo = null;
          try { corpo = opcoes && opcoes.body ? JSON.parse(opcoes.body) : null; } catch (e) { corpo = opcoes.body; }
          pedidos.push({ rota, inteira, metodo, corpo });
          let resposta = rota === '/auth/eu' ? { ok:true, usuario } : null;
          if (!resposta) resposta = responder(rota, metodo, corpo) || { ok:true };
          const st = resposta.__status || 200;
          return { ok: st < 400, status: st, json: async () => resposta,
                   text: async () => JSON.stringify(resposta) };
        };
      },
    });
    return { w: dom.window, d: dom.window.document, pedidos, estourou, dom };
  }

  const texto = (d, sel) => { const x = d.querySelector(sel); return x ? x.textContent : ''; };

  const LEADS = [];
  for (let i = 1; i <= 43; i++) LEADS.push({ id:i, conta_id:6, cnpj:'1122233300' + (1000 + i), razao_social:'LOJA ' + i + ' LTDA',
    nome_fantasia:null, telefone:'37988887777', email:null, estado:'novo', toques:0, contato_nome:null });

  function servidorFalso({ mesmo, falhaCanais, falhaPut, quentes }) {
    const st = { liberado:false };
    return (rota, metodo, corpo) => {
      if (rota === '/radar/base') return { ok:true, pronta:true, faltam:[], pode_montar_lista:true, teto_dia_whatsapp:40,
        primeiro_toque_liberado: st.liberado, portes:{}, base:{ pronta:true, banco:true, tem:{ empresas:1, ramos:1, cidades:1 }, cargas:[] } };
      if (rota === '/radar/buscas') return { ok:true, buscas:[] };
      if (rota === '/radar/moedas') return { ok:true, saldo:{ total:100 } };
      if (rota === '/radar/fila') return { ok:true, canais:['whatsapp'], resultados:['enviado'], teto_dia_whatsapp:40,
        resumo:{}, leads:LEADS, existem:43, couberam:43, pagina:1, paginas:1 };
      if (rota === '/radar/leads/1' && metodo === 'GET') return { ok:true, lead:LEADS[0], toques:[] };
      if (rota === '/canais') return falhaCanais ? { __status:500, ok:false, erro:'As conexoes nao carregaram.' }
        : { ok:true, canais:{}, pode_mexer:true, primeiro_toque_liberado:st.liberado, prospeccao_usa_avisos:!!mesmo };
      if (rota === '/canais/primeiro-toque' && metodo === 'PUT') {
        if (falhaPut) return { __status:403, ok:false, erro:'Somente quem manda na conta libera.' };
        st.liberado = corpo.liberado === true;
        return { ok:true, primeiro_toque_liberado:st.liberado };
      }
      if (rota === '/radar/leads/lote/previa') {
        const n = corpo.ids.length, q = Math.min(quentes || 0, n), frios = n - q;
        const am = (g) => [{ lead_id:1, nome:'Loja 1', texto:'Oi, Loja 1 (' + g + ')' }];
        return { ok:true, alcancados:n, grupos:{ primeira_conversa: st.liberado ? frios : 0, retomada:q },
          fora:{ primeiro_toque: st.liberado ? 0 : frios }, enviados_hoje:0, teto:40, cabem_hoje:40,
          pode_mexer_no_teto: papelAtual === 'dono', padroes:{ primeira_conversa:'Oi, {{nome}}', retomada:'Ola, {{nome}}' },
          desligados:[], erros:{}, exemplos:{},
          amostras:{ primeira_conversa: st.liberado ? am('frio') : [], retomada: q ? am('quente') : [] } };
      }
      return { ok:true };
    };
  }
  let papelAtual = 'dono';
  async function painel(op) {
    papelAtual = op.papel || 'dono';
    const tela = await abrir('/app/leads/', { papel:papelAtual, lingua:'pt', responder:servidorFalso(op) });
    const { w, d } = tela;
    await esperarPor(() => d.querySelector('.ferramentas'), { janela:w });
    if (op.umLead) {
      await w.abrirLead(1, 'whatsapp');
    } else {
      w.eval('for (let i = 1; i <= 43; i++) selecionados.add(i);');
      w.abrirZapDoLote();
    }
    await esperarPor(() => texto(d, '#zapInfo').length > 0, { janela:w });
    return tela;
  }
  const puts = (x) => x.pedidos.filter((p) => p.rota === '/canais/primeiro-toque');
  const envios = (x) => x.pedidos.filter((p) => p.rota === '/radar/leads/lote' || /\/whatsapp$/.test(p.rota));

  console.log('=== 1 · TRAVADO, O PAINEL DIZ POR QUE E MOSTRA A SAIDA ===');
  {
    const x = await painel({}); const { w, d } = x; const t = w.t;
    conferir(d.getElementById('btnConfirmarZap').disabled, 'com tudo travado, ENVIAR fica apagado');
    conferir(texto(d, '#zapSub') === t('rd.zap_sub_nenhuma'), 'o topo nao promete envio');
    conferir(texto(d, '#zapInfo').includes(w.tn('rd.zap_travadas', { n:43 })), 'a caixa conta as 43 e diz o motivo');
    conferir(!/40/.test(texto(d, '#zapInfo')), 'e nao fala de vagas do dia sem ter quem mandar');
    conferir(!!d.getElementById('btnZapLiberar'), 'o botao de liberar esta no painel');

    d.getElementById('btnZapLiberar').click();
    await esperarPor(() => d.getElementById('btnZapLiberarSim'), { janela:w });
    conferir(!puts(x).length, 'o primeiro clique nao libera nada');
    conferir(texto(d, '#zapLiberar').includes(t('rd.zap_liberar_custo')), 'ele mostra o custo do numero separado');
    d.getElementById('btnZapNaoLiberar').click();
    conferir(!puts(x).length && !!d.getElementById('btnZapLiberar'), 'cancelar volta sem mexer na chave');

    d.getElementById('btnZapLiberar').click();
    await esperarPor(() => d.getElementById('btnZapLiberarSim'), { janela:w });
    d.getElementById('btnZapLiberarSim').click();
    await esperarPor(() => d.getElementById('zapTexto_primeira_conversa') && !d.getElementById('btnConfirmarZap').disabled, { janela:w });
    conferir(puts(x).length === 1 && puts(x)[0].corpo.liberado === true, 'o segundo libera, uma vez, pela rota de Conexoes');
    conferir(!d.getElementById('btnConfirmarZap').disabled, 'e ENVIAR acende');
    conferir(texto(d, '#zapBalao_primeira_conversa').includes('Loja 1'), 'com a frase na tela');
    conferir(!envios(x).length, 'e NADA foi enviado por liberar');
    conferir(!d.getElementById('btnZapLiberar') && !d.getElementById('btnZapLiberarSim'), 'o convite some');
    conferir(texto(d, '#zapSub') === w.tn('rd.zap_sub', { n:40 }), 'o topo diz 40, que e o que sai hoje');
    conferir(texto(d, '#zapInfo').includes(t('rd.zap_passa_do_teto').replace('{{n}}', 3)), 'e a caixa diz o que acontece com as outras 3');
    conferir(!!d.getElementById('zapAgendar'), 'com a opcao de agendar essas 3');
    conferir(!x.estourou.length, 'sem estourar ' + x.estourou.slice(0, 1).join(''));
    x.dom.window.close();
  }

  console.log('\n=== 2 · O NUMERO DE AVISOS TEM OUTRO CUSTO ===');
  {
    const x = await painel({ mesmo:true }); const { w, d } = x;
    d.getElementById('btnZapLiberar').click();
    await esperarPor(() => d.getElementById('btnZapLiberarSim'), { janela:w });
    conferir(texto(d, '#zapLiberar').includes(w.t('rd.zap_liberar_custo_mesmo')), 'com o numero compartilhado, o custo fala dos avisos');
    x.dom.window.close();
  }

  console.log('\n=== 3 · SEM RESPOSTA DO SERVIDOR, NADA DE LIBERAR ===');
  {
    const x = await painel({ falhaCanais:true }); const { w, d } = x;
    d.getElementById('btnZapLiberar').click();
    await esperarPor(() => d.querySelector('#zapLiberar .aviso-erro'), { janela:w });
    conferir(!d.getElementById('btnZapLiberarSim'), 'sem saber o custo, o segundo passo nao aparece');
    conferir(!d.getElementById('btnZapLiberar').disabled, 'e da para tentar de novo');
    x.dom.window.close();
    const y = await painel({ falhaPut:true });
    y.d.getElementById('btnZapLiberar').click();
    await esperarPor(() => y.d.getElementById('btnZapLiberarSim'), { janela:y.w });
    y.d.getElementById('btnZapLiberarSim').click();
    await esperarPor(() => y.d.querySelector('#zapLiberar .aviso-erro'), { janela:y.w });
    conferir(y.d.getElementById('btnConfirmarZap').disabled, 'recusa do servidor: o motivo aparece e ENVIAR segue apagado');
    y.dom.window.close();
  }

  console.log('\n=== 4 · SO O DONO LIBERA ===');
  {
    const x = await painel({ papel:'closer' }); const { w, d } = x;
    conferir(!d.getElementById('btnZapLiberar'), 'o closer nao ve o botao');
    conferir(texto(d, '#zapLiberar').includes(w.t('rd.zap_liberar_so_dono')), 'mas le quem pode liberar');
    x.dom.window.close();
  }

  console.log('\n=== 5 · SELECAO MISTURADA ===');
  {
    const x = await painel({ quentes:5 }); const { w, d } = x;
    await esperarPor(() => d.getElementById('zapTexto_retomada'), { janela:w });
    conferir(!d.getElementById('btnConfirmarZap').disabled, 'quem ja respondeu sai sem liberar nada');
    conferir(texto(d, '#zapSub') === w.tn('rd.zap_sub', { n:5 }), 'o topo conta so essas 5');
    conferir(!!d.getElementById('btnZapLiberar'), 'e o convite continua para as outras 38');
    x.dom.window.close();
  }

  console.log('\n=== 6 · A GAVETA DE UMA EMPRESA ===');
  {
    const x = await painel({ umLead:true }); const { w, d } = x;
    conferir(texto(d, '#leadAviso').includes(w.t('rd.whatsapp_so_depois')), 'travada, a gaveta avisa');
    d.getElementById('btnZapLiberar').click();
    await esperarPor(() => d.getElementById('btnZapLiberarSim'), { janela:w });
    d.getElementById('btnZapLiberarSim').click();
    await esperarPor(() => d.getElementById('zapTexto_primeira_conversa') && !d.getElementById('btnConfirmar').disabled, { janela:w });
    conferir(!d.getElementById('btnConfirmar').disabled, 'liberada, o botao dela acende');
    conferir(!texto(d, '#leadAviso').includes(w.t('rd.whatsapp_so_depois')), 'e o aviso velho some');
    w.fechar();
    w.eval('selecionados.add(1); selecionados.add(2);');
    w.abrirZapDoLote();
    await esperarPor(() => !d.getElementById('btnConfirmarZap').disabled, { janela:w });
    conferir(d.querySelectorAll('#zapErro').length === 1 && texto(d, '#zapCorpo').includes('Loja 1'),
      'e o lote aberto depois dela pinta na gaveta certa');
    w.fecharZap();
    await w.abrirLead(1, 'toque');
    conferir(!d.getElementById('btnConfirmar').disabled, 'e registrar um contato continua com o botao aceso');
    x.dom.window.close();
  }

  {
    const x = await painel({ umLead:true }); const { w, d } = x;
    conferir(d.getElementById('btnConfirmar').disabled, 'travada, o botao dela fica apagado');
    w.fechar();
    await w.abrirLead(1, 'toque');
    conferir(!d.getElementById('btnConfirmar').disabled, 'e nao fica apagado para registrar uma ligacao');
    x.dom.window.close();
  }

  console.log('\n=== 7 · OS TRES IDIOMAS ===');
  {
    const idioma = fs.readFileSync(path.join(pasta, 'app/assets/idioma.js'), 'utf8');
    for (const c of ['zap_sub_espera','zap_sub_nenhuma','zap_travadas','zap_liberar','zap_liberar_so_dono','zap_liberar_custo','zap_liberar_custo_mesmo']) {
      conferir(idioma.split("'rd." + c + "':").length === 4, 'rd.' + c + ' nos tres');
    }
  }

  servidor.close();
  console.log('\n' + (falhas ? 'VERMELHO: ' + falhas + ' falha(s)' : 'TUDO CERTO: o painel mostra a saida, e nada sai sem o ENVIAR') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.error('\nESTOUROU: ' + (e && e.stack ? e.stack : e) + '\n');
  process.exit(1);
});

// ═══════════════════════════════════════════════════════════════════════════
// QA · o primeiro toque tem dono, tem custo dito antes, e a tela nao mente
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ A LEVA 110 POS UMA DECISAO DE RISCO NA TELA. A chave de Conexoes deixa
//   o numero de prospeccao mandar a primeira mensagem para empresa que nunca
//   falou com a conta, que e o que o WhatsApp pune com mais forca. Esta suite
//   cobra as tres coisas que fazem dela uma decisao, e nao um clique:
//
//     · LIGAR E EM DOIS PASSOS, e o custo aparece ANTES do segundo. Um clique
//       so, ou o custo depois, transformaria a decisao em acidente.
//     · O PEDIDO SAI COMO PUT. A armadilha do `metodo`/`corpo` ja mordeu este
//       projeto cinco vezes: com o nome errado o `chamar` manda GET em
//       silencio, a chave nao muda e a tela recarrega como se tivesse dado
//       certo. A falsa daqui guarda o METODO que saiu pelo fio, e o corpo.
//     · SO O DONO VE OS BOTOES.
//
// ★★★★★ E A TELA DE LEADS PAROU DE MENTIR. A gaveta dizia "o WhatsApp fica
//   liberado depois que a empresa responder" para todo lead sem resposta; com
//   a chave ligada isso manda a pessoa telefonar antes de uma mensagem que o
//   sistema aceitaria. O estado da chave chega pelo `/radar/base`, que e o
//   caminho de verdade, e nao por uma variavel mexida por fora.
//
// ★★★★ OS TEXTOS SAO LIDOS DO PROPRIO `t()` DA TELA, nunca copiados aqui.
//   Texto de regra escrito a mao numa suite e a mesma copia que ninguem
//   atualiza que a leva 80 tirou das telas.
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
  console.log('\n═══ O PRIMEIRO TOQUE TEM DONO, TEM CUSTO, E A TELA NAO MENTE ═══\n');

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
          return { ok:true, status:200, json: async () => resposta,
                   text: async () => JSON.stringify(resposta) };
        };
      },
    });
    return { w: dom.window, d: dom.window.document, pedidos, estourou, dom };
  }

  const texto = (d, sel) => { const x = d.querySelector(sel); return x ? x.textContent : ''; };

  // ═════════════════════════════════════════════════════════════════════════
  // PARTE A · CONEXOES
  // ═════════════════════════════════════════════════════════════════════════
  const fonteCx = fs.readFileSync(path.join(pasta, 'app/conexoes/index.html'), 'utf8');
  const nativos = (fonteCx.match(/(^|[^.\w])(confirm|alert|prompt)\s*\(/g) || [])
    .filter((x) => !/\.(confirm|alert|prompt)/.test(x));
  console.log('=== A · A CHAVE EM CONEXOES ===');
  conferir(!nativos.length, 'a tela de conexoes nao usa confirm, alert nem prompt');

  // estado do servidor de mentira: a chave muda de verdade quando o PUT chega,
  // para o recarregamento mostrar o que o servidor gravou, e nao o que a tela
  // gostaria que estivesse gravado.
  function conexoes({ liberado, prospeccaoAberta, podeMexer }) {
    const st = { liberado };
    const responder = (rota, metodo, corpo) => {
      if (rota === '/canais' && metodo === 'GET') {
        return { ok:true, servidor_pronto:true, pode_mexer:podeMexer, teto_dia:40,
          primeiro_toque_liberado: st.liberado,
          canais: {
            avisos: { estado:'open', numero:'5537999990001', conectado_em:'2026-12-20T12:00:00Z', erro:null },
            prospeccao: prospeccaoAberta
              ? { estado:'open', numero:'5537999990002', conectado_em:'2026-12-20T12:00:00Z', erro:null }
              : { estado:'close', numero:null, conectado_em:null, erro:null },
          } };
      }
      if (rota === '/canais/primeiro-toque' && metodo === 'PUT') {
        st.liberado = !!(corpo && corpo.liberado);
        return { ok:true, primeiro_toque_liberado: st.liberado };
      }
      return { ok:true };
    };
    return responder;
  }

  // ── A1 a A3 · desligada, o dono liga em dois passos ──────────────────────
  {
    const tela = await abrir('/app/conexoes/', { papel:'dono',
      responder: conexoes({ liberado:false, prospeccaoAberta:true, podeMexer:true }) });
    const { w, d, pedidos } = tela;
    await esperarPor(() => d.querySelector('[data-pt]'), { janela: w });
    const t = w.t;

    conferir(texto(d, '#area').includes(t('cx.pt_desligado')), 'desligada, a luz diz travado');
    const liberar = d.querySelector('[data-pt="perguntar"]');
    conferir(!!liberar, 'o dono ve o botao de liberar');

    if (liberar) {
      liberar.click();
      // o fato a esperar e o custo aparecer: depois dele, se nenhum PUT saiu, o
      // primeiro clique nao mandou nada.
      await esperarPor(() => texto(d, '#area').includes(t('cx.pt_custo')), { janela: w });
      conferir(texto(d, '#area').includes(t('cx.pt_custo')), 'o primeiro clique mostra o custo');
      conferir(!pedidos.some((p) => p.rota === '/canais/primeiro-toque'),
        'e NAO manda nada ao servidor: ligar e em dois passos');

      const confirmar = d.querySelector('[data-pt="liberar"]');
      conferir(!!confirmar, 'o botao de confirmar so existe depois do custo');
      if (confirmar) {
        confirmar.click();
        await esperarPor(() => pedidos.some((p) => p.rota === '/canais/primeiro-toque'), { janela: w });
        const put = pedidos.find((p) => p.rota === '/canais/primeiro-toque');
        conferir(!!put && put.metodo === 'PUT',
          'confirmar manda PUT, e nao GET (saiu: ' + (put ? put.metodo : 'nada') + ')');
        conferir(!!put && put.corpo && put.corpo.liberado === true, 'com liberado: true no corpo');
        await esperarPor(() => texto(d, '#area').includes(t('cx.pt_ligado')), { janela: w });
        conferir(texto(d, '#area').includes(t('cx.pt_ligado')), 'e a tela recarrega mostrando liberado');
      }
    }
    conferir(!tela.estourou.length, 'conexoes nao estourou (' + tela.estourou.slice(0, 1).join('') + ')');
    tela.dom.window.close();
  }

  // ── A4 e A5 · ligada, travar e um clique so ──────────────────────────────
  {
    const tela = await abrir('/app/conexoes/', { papel:'dono',
      responder: conexoes({ liberado:true, prospeccaoAberta:true, podeMexer:true }) });
    const { w, d, pedidos } = tela;
    await esperarPor(() => d.querySelector('[data-pt]'), { janela: w });
    const t = w.t;

    const continua = t('cx.pt_continua').replace('{{n}}', 40);
    conferir(texto(d, '#area').includes(continua),
      'ligada, a tela diz o que continua valendo, com o teto do servidor');
    const travar = d.querySelector('[data-pt="travar"]');
    conferir(!!travar, 'ligada, o dono ve o botao de travar');
    if (travar) {
      travar.click();
      await esperarPor(() => pedidos.some((p) => p.rota === '/canais/primeiro-toque'), { janela: w });
      const put = pedidos.find((p) => p.rota === '/canais/primeiro-toque');
      conferir(!!put && put.metodo === 'PUT' && put.corpo && put.corpo.liberado === false,
        'travar manda PUT com liberado: false, num clique so');
      /* ★★★★ E ESPERA A TELA TERMINAR antes de fechar a janela. A primeira
         versao fechava logo depois do PUT, a tela ainda estava no `carregar()`
         que vem atras dele, e a continuacao rodou com o `document` ja
         desmontado: o processo inteiro caiu com um erro que era da suite, e nao
         da tela. O fato a esperar e a luz voltar a dizer travado. */
      await esperarPor(() => texto(d, '#area').includes(t('cx.pt_desligado')), { janela: w });
      conferir(texto(d, '#area').includes(t('cx.pt_desligado')), 'e a tela recarrega mostrando travado');
    }
    tela.dom.window.close();
  }

  // ── A6 · ligada sem numero de prospeccao ─────────────────────────────────
  {
    const tela = await abrir('/app/conexoes/', { papel:'dono',
      responder: conexoes({ liberado:true, prospeccaoAberta:false, podeMexer:true }) });
    const { w, d } = tela;
    await esperarPor(() => d.querySelector('[data-pt]'), { janela: w });
    conferir(texto(d, '#area').includes(w.t('cx.pt_sem_numero')),
      'ligada sem numero de prospeccao, a tela avisa que nada sai');
    tela.dom.window.close();
  }

  // ── A7 · quem nao e dono nao ve botao ────────────────────────────────────
  {
    const tela = await abrir('/app/conexoes/', { papel:'closer',
      responder: conexoes({ liberado:false, prospeccaoAberta:true, podeMexer:false }) });
    const { w, d } = tela;
    await esperarPor(() => texto(d, '#area').includes(w.t('cx.pt_titulo')), { janela: w });
    conferir(texto(d, '#area').includes(w.t('cx.pt_titulo')), 'o closer ve a chave');
    conferir(!d.querySelector('[data-pt]'), 'mas nao ve botao nenhum dela');
    tela.dom.window.close();
  }

  // ═════════════════════════════════════════════════════════════════════════
  // PARTE B · LEADS
  // ═════════════════════════════════════════════════════════════════════════
  console.log('\n=== B · A TELA DE LEADS PAROU DE MENTIR ===');
  const LEAD = (id, nome) => ({ id, conta_id:6, cnpj:'1122233300018' + (id % 10), razao_social:nome,
    nome_fantasia:null, cnae_texto:'Comercio varejista', uf:'MG', municipio:'Divinopolis',
    telefone:'37988887777', email:null, estado:'novo', toques:0, observacao:null,
    contato_nome:null, abertura_em:'2015-03-01', ultimo_toque_em:null, proximo_toque_em:null });

  function leads({ liberado, toques, resumoDoLote }) {
    return (rota, metodo) => {
      if (rota === '/radar/base') return { ok:true, faltam:[], do_dono_do_sistema:true,
        pode_montar_lista:true, teto_padrao:500, teto_contagem:20000, teto_dia_whatsapp:40,
        primeiro_toque_liberado: liberado, portes:{},
        base:{ pronta:true, banco:true, tem:{ empresas:184000, ramos:1332, cidades:5571 }, cargas:[] } };
      if (rota === '/radar/buscas') return { ok:true, pode_montar_lista:true, buscas:[] };
      if (rota === '/radar/moedas') return { ok:true, saldo:{ total:1000, bonus:1000, comprado:0, do_mes:1000 } };
      if (rota === '/radar/fila') return { ok:true, canais:['whatsapp'], resultados:['enviado'],
        teto_dia_whatsapp:40, resumo:{ novos:2, leads:2 },
        leads:[LEAD(11, 'ALFA LTDA'), LEAD(22, 'BETA LTDA')],
        existem:2, couberam:2, pagina:1, paginas:1 };
      if (rota === '/radar/leads/11' && metodo === 'GET') return { ok:true, lead: LEAD(11, 'ALFA LTDA'), toques: toques || [] };
      if (rota === '/radar/leads/lote') return { ok:true, acao:'whatsapp', alcancados:7, resumo: resumoDoLote };
      return { ok:true };
    };
  }
  const prontaLeads = (w, d) => esperarPor(() => d.querySelector('.ferramentas'), { janela: w });
  const aviso = (d) => texto(d, '#leadAviso');

  // ── B1 · chave desligada: o aviso de "so depois" continua ────────────────
  {
    const tela = await abrir('/app/leads/', { papel:'dono', responder: leads({ liberado:false }) });
    const { w, d } = tela;
    await prontaLeads(w, d);
    await w.abrirLead(11, 'whatsapp');
    conferir(aviso(d).includes(w.t('rd.whatsapp_so_depois')),
      'chave desligada: lead sem resposta ve "so depois que responder"');
    conferir(!tela.estourou.length, 'leads nao estourou (' + tela.estourou.slice(0, 1).join('') + ')');
    tela.dom.window.close();
  }

  // ── B2 · chave ligada: o aviso some, porque deixou de ser verdade ────────
  {
    const tela = await abrir('/app/leads/', { papel:'dono', responder: leads({ liberado:true }) });
    const { w, d } = tela;
    await prontaLeads(w, d);
    await w.abrirLead(11, 'whatsapp');
    conferir(!aviso(d).includes(w.t('rd.whatsapp_so_depois')),
      'chave ligada: o aviso de "so depois" NAO aparece');
    tela.dom.window.close();
  }

  // ── B3 · quem recusou e avisado, com a chave ligada ──────────────────────
  {
    const tela = await abrir('/app/leads/', { papel:'dono', responder: leads({ liberado:true,
      toques:[{ id:1, canal:'ligacao', resultado:'recusou', criado_em:'2026-12-18T14:00:00Z', quem_nome:'SDR' }] }) });
    const { w, d } = tela;
    await prontaLeads(w, d);
    await w.abrirLead(11, 'whatsapp');
    conferir(aviso(d).includes(w.t('rd.guarda_recusou')),
      'com a chave ligada, quem recusou ve o aviso da recusa');
    tela.dom.window.close();
  }

  // ── B4 · a guarda nova chega na lingua de quem le ────────────────────────
  {
    const tela = await abrir('/app/leads/', { papel:'dono', lingua:'en', responder: leads({ liberado:true }) });
    const { w, d } = tela;
    await prontaLeads(w, d);
    const servidorDisse = 'Esta empresa pediu para nao ser contatada. Nenhuma mensagem sai para ela, por nenhum canal.';
    const traduzido = w.motivoDaGuarda({ message: servidorDisse, dados: { guarda: 'bloqueio' } });
    conferir(traduzido === w.t('rd.guarda_bloqueio') && traduzido !== servidorDisse,
      'em ingles, o bloqueio aparece em ingles, e nao no portugues do servidor');
    conferir(w.motivoDaGuarda({ message: 'x', dados: { guarda: 'recusou' } }) === w.t('rd.guarda_recusou'),
      'e a recusa tambem');
    tela.dom.window.close();
  }

  // ── B5 · o resumo do lote conta as caixas novas, e nao chama de erro ─────
  {
    const resumoDoLote = { enviados:3, primeira_conversa:3, sem_telefone:0, primeiro_toque:0,
      bloqueados:2, recusaram:1, fora_da_lista:0, numero:0, teto:0, sem_whatsapp:1,
      a_conferir:0, nao_tentados:0, erro:0 };
    const tela = await abrir('/app/leads/', { papel:'dono', responder: leads({ liberado:true, resumoDoLote }) });
    const { w, d, pedidos } = tela;
    await prontaLeads(w, d);
    w.eval('selecionados.add(11); selecionados.add(22);');
    await w.emLote('whatsapp');
    const area = d.body.textContent;
    const t = w.t;
    conferir(area.includes(t('rd.zap_bloqueados').replace('{{n}}', 2)), 'o resumo diz quantas pediram para nao ser contatadas');
    conferir(area.includes(t('rd.zap_recusaram').replace('{{n}}', 1)), 'quantas ja tinham recusado');
    conferir(area.includes(t('rd.zap_primeira_conversa').replace('{{n}}', 3)), 'e quantas foram primeira conversa');
    const lote = pedidos.find((p) => p.rota === '/radar/leads/lote');
    conferir(!!lote && lote.metodo === 'POST', 'e o lote saiu como POST');
    tela.dom.window.close();
  }

  servidor.close();
  console.log('\n' + (falhas ? 'VERMELHO: ' + falhas + ' falha(s)' : 'TUDO CERTO: a chave tem dono e custo, e a tela nao mente') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.error('\nESTOUROU: ' + (e && e.stack ? e.stack : e) + '\n');
  process.exit(1);
});

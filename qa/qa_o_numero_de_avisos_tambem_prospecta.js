// ═══════════════════════════════════════════════════════════════════════════
// QA · o numero de avisos tambem prospecta: a chave mora antes do QR
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ELE PEDIU, OLHANDO A TELA, UM LIGA E DESLIGA ANTES DO QR DA
//   PROSPECCAO, para usar o proprio numero de avisos tambem no disparo frio.
//   Esta suite cobra que a chave e uma DECISAO, e nao um atalho:
//
//     · ligar e em dois passos, com o custo dito ANTES do segundo clique, e
//       o custo nomeia o que se perde: os avisos dos clientes;
//     · o pedido sai como PUT, guardado pelo fio (a armadilha do `metodo`);
//     · com a chave ligada, o cartao de prospeccao mostra o numero que de fato
//       sai, e o Conectar some, porque o servidor recusaria;
//     · com numero de prospeccao proprio conectado, a chave nem aparece;
//     · o aviso do primeiro toque troca de texto, porque o da 110 dizia que o
//       numero de avisos "nao e afetado, porque e outro", e com a chave ligada
//       isso e falso.
//
// ★★★★ OS TEXTOS SAO LIDOS DO `t()` DA PROPRIA TELA, nunca copiados aqui.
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
  console.log('\n═══ O NUMERO DE AVISOS TAMBEM PROSPECTA: A CHAVE MORA ANTES DO QR ═══\n');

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

  // ── o servidor de mentira: a chave muda DE VERDADE quando o PUT chega, para o
  //    recarregamento mostrar o que foi gravado, e nao o que a tela desejaria.
  function canais({ usaAvisos, prospeccao, podeMexer, primeiroToque }) {
    const st = { usaAvisos: !!usaAvisos };
    return (rota, metodo, corpo) => {
      if (rota === '/canais' && metodo === 'GET') {
        return { ok:true, servidor_pronto:true, pode_mexer:podeMexer, teto_dia:40,
          primeiro_toque_liberado: !!primeiroToque,
          prospeccao_usa_avisos: st.usaAvisos,
          canais: {
            avisos: { estado:'open', numero:'5537999990001', conectado_em:'2026-12-20T12:00:00Z', erro:null },
            prospeccao: prospeccao || { estado:'close', numero:null, conectado_em:null, erro:null },
          } };
      }
      if (rota === '/canais/prospeccao-usa-avisos' && metodo === 'PUT') {
        st.usaAvisos = !!(corpo && corpo.usar);
        return { ok:true, prospeccao_usa_avisos: st.usaAvisos };
      }
      return { ok:true };
    };
  }

  async function abrir(papel, responder) {
    const html = await new Promise((r) => {
      http.get('http://127.0.0.1:' + porta + '/app/conexoes/', (s) => {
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
      url: 'http://127.0.0.1:' + porta + '/app/conexoes/',
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
      beforeParse(j) {
        j.localStorage.setItem('scale_token', 'token-de-prova');
        j.localStorage.setItem('scale_usuario', JSON.stringify(usuario));
        /* ★★★ EM PORTUGUES DE PROPOSITO. O jsdom se apresenta como en-US, e a
           primeira rodada abriu a tela em ingles: a conferencia que procura
           "avisos" e "banimento" no custo ficou vermelha com o texto certo,
           porque o texto estava em "notices" e "ban". As outras conferencias
           comparam com o proprio `t()` e valem em qualquer lingua; esta e a
           unica que le palavra, e palavra tem lingua. */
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
    await esperarPor(() => d.querySelectorAll('.canal').length >= 3, { janela: w });
    return { w, d, pedidos, estourou, dom };
  }

  // o cartao de prospeccao e o segundo `.canal`, depois do de avisos
  const cartaoDaProspeccao = (d) => d.querySelectorAll('.canal')[1];
  const txt = (el) => (el ? el.textContent : '');

  // ═════ 1 · DESLIGADA, ANTES DO QR, O DONO LIGA EM DOIS PASSOS ════════════
  console.log('=== 1 · A CHAVE ANTES DO QR, E LIGAR E EM DOIS PASSOS ===');
  {
    const tela = await abrir('dono', canais({ usaAvisos:false, podeMexer:true }));
    const { w, d, pedidos } = tela;
    const t = w.t;
    let c = cartaoDaProspeccao(d);
    conferir(txt(c).includes(t('cx.ua_titulo')), 'o cartao de prospeccao tem a chave');
    conferir(txt(c).includes(t('cx.ua_desligado')), 'e ela nasce desligada');
    conferir(!!c.querySelector('[data-conectar="prospeccao"]'), 'e o Conectar continua la: os dois como estao hoje');

    const ligar = c.querySelector('[data-ua="perguntar"]');
    conferir(!!ligar, 'o dono ve o botao de usar o de avisos');
    if (ligar) {
      ligar.click();
      await esperarPor(() => txt(cartaoDaProspeccao(d)).includes(t('cx.ua_custo')), { janela: w });
      c = cartaoDaProspeccao(d);
      conferir(txt(c).includes(t('cx.ua_custo')), 'o primeiro clique mostra o custo');
      conferir(/avisos/i.test(t('cx.ua_custo')) && /banimento|ban/i.test(t('cx.ua_custo')),
        'e o custo nomeia o que se perde: os avisos, por banimento');
      conferir(!pedidos.some((p) => p.rota === '/canais/prospeccao-usa-avisos'),
        'e NAO manda nada: ligar e em dois passos');

      const confirmar = c.querySelector('[data-ua="ligar"]');
      conferir(!!confirmar, 'o confirmar so existe depois do custo');
      if (confirmar) {
        confirmar.click();
        await esperarPor(() => pedidos.some((p) => p.rota === '/canais/prospeccao-usa-avisos'), { janela: w });
        const put = pedidos.find((p) => p.rota === '/canais/prospeccao-usa-avisos');
        conferir(!!put && put.metodo === 'PUT', 'confirmar manda PUT, e nao GET (saiu: ' + (put ? put.metodo : 'nada') + ')');
        conferir(!!put && put.corpo && put.corpo.usar === true, 'com usar: true no corpo');

        // ── 2 · ligada, o cartao mostra o numero que de fato sai ───────────
        await esperarPor(() => txt(cartaoDaProspeccao(d)).includes(t('cx.ua_usando')), { janela: w });
        c = cartaoDaProspeccao(d);
        console.log('\n=== 2 · LIGADA, O CARTAO MOSTRA O NUMERO QUE DE FATO SAI ===');
        conferir(txt(c).includes(t('cx.ua_usando')), 'o cartao diz que esta usando o numero de avisos');
        conferir(txt(c).includes('(37) 99999-0001'), 'e mostra o numero de avisos');
        conferir(txt(c).includes(t('cx.conectado')), 'e a luz acompanha o de avisos, que esta conectado');
        conferir(!c.querySelector('[data-conectar="prospeccao"]'), 'e o Conectar some: o servidor recusaria');

        const desligar = c.querySelector('[data-ua="desligar"]');
        conferir(!!desligar, 'ligada, o dono ve o desligar');
        if (desligar) {
          const antes = pedidos.length;
          desligar.click();
          await esperarPor(() => pedidos.slice(antes).some((p) => p.rota === '/canais/prospeccao-usa-avisos'), { janela: w });
          const put2 = pedidos.slice(antes).find((p) => p.rota === '/canais/prospeccao-usa-avisos');
          conferir(!!put2 && put2.metodo === 'PUT' && put2.corpo && put2.corpo.usar === false,
            'desligar manda PUT com usar: false, num clique so');
          /* ★★★★ O FATO A ESPERAR E A LUZ DA CHAVE VOLTAR A DIZER DESLIGADO, que
             so acontece depois do recarregamento. A primeira versao esperava o
             Conectar reaparecer, e o plantio que deixa o Conectar sempre visivel
             fez essa espera ser verdade ANTES do recarregamento: a janela fechou
             com a tela no meio do `carregar()`, e o processo morreu de um erro
             que era da suite. Suite que morre no defeito plantado e meia suite. */
          await esperarPor(() => txt(cartaoDaProspeccao(d)).includes(t('cx.ua_desligado')), { janela: w });
          conferir(!!cartaoDaProspeccao(d).querySelector('[data-conectar="prospeccao"]'),
            'e a tela volta com o Conectar da prospeccao');
        }
      }
    }
    conferir(!tela.estourou.length, 'a tela nao estourou (' + tela.estourou.slice(0, 1).join('') + ')');
    tela.dom.window.close();
  }

  // ═════ 3 · COM NUMERO PROPRIO CONECTADO, A CHAVE NEM APARECE ═════════════
  console.log('\n=== 3 · COM NUMERO DE PROSPECCAO PROPRIO, A CHAVE NEM APARECE ===');
  {
    const tela = await abrir('dono', canais({ usaAvisos:false, podeMexer:true,
      prospeccao: { estado:'open', numero:'5537999990002', conectado_em:'2026-12-20T12:00:00Z', erro:null } }));
    const { w, d } = tela;
    conferir(!txt(cartaoDaProspeccao(d)).includes(w.t('cx.ua_titulo')),
      'numero proprio conectado: a chave nao e oferecida');
    tela.dom.window.close();
  }
  {
    const tela = await abrir('dono', canais({ usaAvisos:false, podeMexer:true,
      prospeccao: { estado:'connecting', numero:null, conectado_em:null, erro:null } }));
    const { w, d } = tela;
    conferir(!txt(cartaoDaProspeccao(d)).includes(w.t('cx.ua_titulo')),
      'e com um QR sendo lido agora, tambem nao');
    tela.dom.window.close();
  }

  // ═════ 4 · QUEM NAO E DONO VE A CHAVE E NAO VE BOTAO ═════════════════════
  console.log('\n=== 4 · QUEM NAO E DONO NAO MEXE ===');
  {
    const tela = await abrir('closer', canais({ usaAvisos:false, podeMexer:false }));
    const { w, d } = tela;
    conferir(txt(cartaoDaProspeccao(d)).includes(w.t('cx.ua_titulo')), 'o closer ve a chave');
    conferir(!cartaoDaProspeccao(d).querySelector('[data-ua]'), 'mas nao ve botao nenhum dela');
    tela.dom.window.close();
  }

  // ═════ 5 · O AVISO DO PRIMEIRO TOQUE PARA DE MENTIR ══════════════════════
  // ★★★★ Com a chave do numero compartilhado ligada, o custo do primeiro toque
  //   tem de dizer que o numero E o dos avisos. E sem ela, tem de continuar
  //   dizendo que e outro. As duas pontas, porque o defeito pode estar em
  //   qualquer uma.
  console.log('\n=== 5 · O CUSTO DO PRIMEIRO TOQUE DIZ QUAL NUMERO ARRISCA ===');
  for (const [usaAvisos, esperado, outro, rotulo] of [
    [true, 'cx.pt_custo_mesmo', 'cx.pt_custo', 'com o numero compartilhado'],
    [false, 'cx.pt_custo', 'cx.pt_custo_mesmo', 'com numero separado'],
  ]) {
    const tela = await abrir('dono', canais({ usaAvisos, podeMexer:true }));
    const { w, d } = tela;
    const b = d.querySelector('[data-pt="perguntar"]');
    if (b) {
      b.click();
      await esperarPor(() => d.querySelector('[data-pt="liberar"]'), { janela: w });
    }
    const area = txt(d.getElementById('area'));
    conferir(area.includes(w.t(esperado)) && !area.includes(w.t(outro)),
      rotulo + ', o custo do primeiro toque e o certo');
    tela.dom.window.close();
  }

  servidor.close();
  console.log('\n' + (falhas ? 'VERMELHO: ' + falhas + ' falha(s)' : 'TUDO CERTO: a chave mora antes do QR, e e uma decisao') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.error('\nESTOUROU: ' + (e && e.stack ? e.stack : e) + '\n');
  process.exit(1);
});

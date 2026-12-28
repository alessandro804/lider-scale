// ═══════════════════════════════════════════════════════════════════════════
// QA · escrever "ecommerce" no ramo tem resposta na tela
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ O DEFEITO: a pessoa escrevia, a base nao tinha o ramo, e a tela ficava
//   muda. Aqui se cobra a opcao na lista, o aviso de que e sinal e nao certeza,
//   o que vai para o servidor, e a frase quando nada foi encontrado.
// ★★★ Com PASTA_DE_FOTOS no ambiente, ela tambem grava as telas em PNG.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');

let falhas = 0;
const conferir = (cond, m) => { if (!cond) falhas++; console.log((cond ? '  ok     ' : '  FALHA  ') + m); };
const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png' };
const FOTOS = process.env.PASTA_DE_FOTOS || '';
const ABERTA = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const RESPOSTAS = {
  '/radar/base': { ok:true, faltam:[], pode_montar_lista:true, portes:{}, teto_padrao:500,
    base:{ pronta:true, pode_escolher_ramo:true, pode_escolher_cidade:true, tem:{} } },
  '/radar/buscas': { ok:true, buscas:[], pode_montar_lista:true },
  '/radar/moedas': { ok:true, saldo:{ total:1000, bonus:1000, comprado:0, do_mes:1000 } },
  '/radar/fila': { ok:true, canais:['whatsapp'], resultados:['enviado'], resumo:{}, leads:[], existem:0, couberam:0, pagina:1, paginas:1 },
  '/radar/lugares': { ok:true, lista:[{ tipo:'uf', chave:'uf:MG', nome:'Minas Gerais', detalhe:'estado' }] },
  '/radar/previa': { ok:true, quantas:1234, exata:true, ja_tenho:0, novas:1234, vai_trazer:500, custa_no_maximo:500, saldo:1000, centavos:1 },
};
const RAMOS = (termo) => /ecom/i.test(termo)
  ? [{ online:true, codigo:'online:direto', nome:'do servidor' }, { online:true, codigo:'online:amplo', nome:'do servidor' }]
  : /cal/i.test(termo) ? [{ codigo:'4782201', nome:'Comercio varejista de calcados' }] : [];
const NOME = { pt:'Vende pela internet', en:'Sells online', es:'Vende por internet' };

(async function () {
  console.log('\n═══ O ECOMMERCE TEM RESPOSTA NA TELA ═══\n');
  let chromium;
  try { ({ chromium } = require('playwright-core')); }
  catch (e) { console.log('PULADA: sem playwright-core\n'); process.exit(0); }
  const chrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!chrome) { console.log('PULADA: sem navegador instalado\n'); process.exit(0); }
  const pasta = raiz();
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const arq = path.join(pasta, p);
    if (!arq.startsWith(pasta) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
    res.end(fs.readFileSync(arq));
  });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const casa = 'http://127.0.0.1:' + servidor.address().port;
  const navegador = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

  await Promise.all([['pt', 390], ['en', 390], ['es', 390], ['pt', 1280]].map(async ([lingua, largura]) => {
    const quem = lingua + ' ' + largura + ': ';
    const ctx = await navegador.newContext({ viewport: { width: largura, height: 844 } });
    const pag = await ctx.newPage();
    const erros = [];
    let enviado = null;
    pag.on('pageerror', (e) => erros.push(e.message));
    await pag.route('**/*', (rota) => {
      const u = new URL(rota.request().url());
      if (u.origin === casa) return rota.continue();
      if (!u.hostname.startsWith('api.')) return rota.abort();
      if (u.pathname === '/radar/previa' && rota.request().method() === 'POST') enviado = rota.request().postDataJSON();
      const eu = { id:1, nome:'Pessoa de Prova', email:'a@b.c', papel:'dono', conta_id:1 };
      const corpo = u.pathname === '/auth/eu' ? { ok:true, usuario:eu }
        : u.pathname === '/radar/ramos' ? { ok:true, lista: RAMOS(u.searchParams.get('termo')) }
          : RESPOSTAS[u.pathname] || { ok:true };
      return rota.fulfill({ json: corpo, headers: ABERTA });
    });
    await pag.addInitScript((l) => {
      localStorage.setItem('scale_token', 'token-de-prova');
      localStorage.setItem('scale_usuario', JSON.stringify({ id:1, nome:'Pessoa de Prova', email:'a@b.c', papel:'dono', conta_id:1 }));
      localStorage.setItem('scale_idioma', l);
    }, lingua);
    await pag.goto(casa + '/app/leads/');
    await pag.waitForSelector('.ferramentas', { state: 'attached' });
    await pag.waitForLoadState('networkidle');
    await pag.evaluate(() => { const m = document.getElementById('modalRespondiva'); if (m) m.remove(); abrirLista(); });

    await pag.fill('#campoLugar', 'minas');
    await pag.click('#sugereLugar button');
    await pag.fill('#campoRamo', 'xyzxyz');
    await pag.waitForSelector('#sugereRamo .ajuda');
    conferir((await pag.textContent('#sugereRamo')).trim().length > 10, quem + 'nada encontrado vira frase, e nao silencio');

    await pag.fill('#campoRamo', 'Ecommerce');
    await pag.waitForSelector('#sugereRamo button');
    conferir(await pag.locator('#sugereRamo button').count() === 2, quem + 'ecommerce mostra as duas opcoes');
    conferir((await pag.textContent('#sugereRamo button')) === NOME[lingua], quem + 'com o nome na lingua da tela');
    if (FOTOS) await pag.screenshot({ path: path.join(FOTOS, 'opcoes-' + lingua + largura + '.png') });
    await pag.click('#sugereRamo button >> nth=1');
    await pag.fill('#campoRamo', 'ecommerce');
    await pag.click('#sugereRamo button >> nth=0');
    conferir(await pag.locator('#escolhidosRamo .escolhido').count() === 1, quem + 'uma opcao troca a outra');
    conferir((await pag.textContent('#notaOnline')).length > 60, quem + 'e a tela avisa que e sinal');
    await pag.fill('#campoRamo', 'calcados');
    await pag.click('#sugereRamo button');
    await pag.click('#btnPrevia');
    await pag.waitForSelector('.resumo-busca');
    conferir(enviado && JSON.stringify(enviado.criterios.cnaes) === '["online:direto","4782201"]', quem + 'os dois vao para o servidor');
    conferir(await pag.evaluate(() => document.getElementById('gavetaLista').scrollWidth <= innerWidth
      && document.documentElement.scrollWidth <= innerWidth), quem + 'nada estoura a largura');
    if (FOTOS) { await pag.locator('#escolhidosRamo').scrollIntoViewIfNeeded(); await pag.screenshot({ path: path.join(FOTOS, 'escolhido-' + lingua + largura + '.png') }); }
    await pag.click('#escolhidosRamo [data-codigo="online:direto"]');
    conferir((await pag.textContent('#notaOnline')) === '', quem + 'tirar a opcao tira o aviso');
    conferir(!erros.length, quem + 'sem erro na pagina' + (erros[0] ? ': ' + erros[0] : ''));
    await ctx.close();
  }));
  await navegador.close();
  servidor.close();
  console.log(falhas ? '\nVERMELHO: ' + falhas + ' falha(s)\n' : '\nVERDE: quem escreve ecommerce recebe resposta\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); console.log('\nVERMELHO\n'); process.exit(1); });

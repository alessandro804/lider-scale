// ═══════════════════════════════════════════════════════════════════════════
// QA · telefone, matriz e contador na lista nova e no arquivo
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ O QUE SE COBRA: as mesmas opcoes nos tres lugares, "com telefone" ja
//   escolhido na lista nova, o filtro chegando no servidor, a troca apagando o
//   resumo velho, e na gaveta do arquivo a conta e o arquivo pedidos com o MESMO
//   recorte, sem mexer na lista da tela. Resposta atrasada nao vence a nova, e
//   zero linhas nao tranca a pessoa sem os filtros.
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
const SALDO = { total:1000, inclusas:1000, compradas:0, centavos:1 };
const LEAD = { id:1, cnpj:'10000000000100', razao_social:'CALCADOS AURORA LTDA', nome_fantasia:'Calçados Aurora', uf:'MG', municipio:'NOVA SERRANA',
  telefone:'37988887766', tipo_telefone:'celular', email:'a@aurora.com.br', estado:'novo', toques:0, toques_feitos:[] };
const RESPOSTAS = {
  '/radar/estado': { ok:true, base:{ pronta:true, portes:{ '01':'Micro empresa' } }, portes:{ '01':'Micro empresa' }, pode_montar_lista:true, teto_padrao:500, saldo:SALDO },
  '/radar/buscas': { ok:true, buscas:[{ id:1, nome:'Calçados', leads:1, novos:1, trabalhando:0, viraram:0, descartados:0 }], pode_montar_lista:true },
  '/radar/fila': { ok:true, leads:[LEAD], resumo:{ fila:1 }, canais:['ligacao'], resultados:['sem_resposta'], existem:1, couberam:1, pagina:1, paginas:1 },
  '/radar/moedas': { ok:true, saldo:SALDO, extrato:[] },
  '/radar/lugares': { ok:true, lista:[{ tipo:'cidade', chave:'cidade:4903', nome:'NOVA SERRANA', detalhe:'cidade, MG' }] },
  '/radar/previa': { ok:true, quantas:1234, exata:true, ja_tenho:0, novas:1234, vai_trazer:500, custa_no_maximo:500, saldo:1000, centavos:1 },
};

(async function () {
  console.log('\n═══ OS FILTROS NA LISTA NOVA E NO ARQUIVO ═══\n');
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
    const erros = [], contas = [], arquivos = [], filas = [];
    let enviado = null;
    pag.on('pageerror', (e) => erros.push(e.message));
    await pag.route('**/*', async (rota) => {
      const u = new URL(rota.request().url());
      if (u.origin === casa) return rota.continue();
      if (!u.hostname.startsWith('api.')) return rota.abort();
      if (u.pathname === '/radar/previa' && rota.request().method() === 'POST') enviado = rota.request().postDataJSON();
      const tel = u.searchParams.get('telefone') || '';
      if (u.pathname === '/radar/fila') filas.push(u.search);
      if (u.pathname === '/radar/fila.csv') {
        arquivos.push(u.search);
        return rota.fulfill({ body: 'a;b', headers: Object.assign({ 'content-type': 'text/csv' }, ABERTA) });
      }
      if (u.pathname === '/radar/fila.orcamento' && rota.request().method() === 'GET') {
        contas.push(u.search);
        if (tel === 'fixo') await new Promise((ok) => setTimeout(ok, 1200));
        if (tel === 'indefinido') return rota.fulfill({ status: 500, json: { ok:false, erro:'Erro de prova' }, headers: ABERTA });
        const n = tel === 'sem' ? 0 : tel === 'celular' ? 321 : tel === 'fixo' ? 77 : 900;
        return rota.fulfill({ json: { ok:true, orcamento: { linhas:n, empresas:n, repetidas:0, sem_contato:0, ja_pagos:0, falta:0, cabe:true, saldo:SALDO } }, headers: ABERTA });
      }
      const eu = { id:1, nome:'Pessoa de Prova', email:'a@b.c', papel:'dono', conta_id:1 };
      return rota.fulfill({ json: u.pathname === '/auth/eu' ? { ok:true, usuario:eu } : RESPOSTAS[u.pathname] || { ok:true, lista:[] }, headers: ABERTA });
    });
    await pag.addInitScript((l) => {
      localStorage.setItem('scale_token', 'token-de-prova');
      localStorage.setItem('scale_usuario', JSON.stringify({ id:1, nome:'Pessoa de Prova', email:'a@b.c', papel:'dono', conta_id:1 }));
      localStorage.setItem('scale_idioma', l);
    }, lingua);
    await pag.goto(casa + '/app/leads/');
    await pag.waitForSelector('#btnBaixar', { state: 'attached' });
    await pag.waitForLoadState('networkidle');
    await pag.evaluate(() => { const m = document.getElementById('modalRespondiva'); if (m) m.remove(); abrirLista(); });
    const foto = async (nome) => { if (FOTOS) { await pag.waitForTimeout(400); await pag.screenshot({ path: path.join(FOTOS, nome + '-' + lingua + largura + '.png') }); } };
    const cabe = () => pag.evaluate(() => document.documentElement.scrollWidth <= innerWidth
      && [...document.querySelectorAll('.gaveta.aberta select')].every((s) => s.getBoundingClientRect().right <= innerWidth));
    const opcoes = (p) => pag.evaluate((p) => ['telefone', 'estabelecimento', 'emailContador'].map((k) =>
      [...document.getElementById(p + '_' + k).options].map((o) => o.value + '=' + o.textContent)), p);

    // ── a lista nova ──
    const daNova = await opcoes('nova');
    conferir(JSON.stringify(daNova.map((x) => x.length)) === '[6,3,3]' && !JSON.stringify(daNova).includes('rd.'), quem + 'a lista nova tem os tres filtros, com texto');
    conferir(await pag.inputValue('#nova_telefone') === 'tem', quem + 'e "com telefone" ja vem escolhido');
    await pag.fill('#campoLugar', 'nova serrana');
    await pag.waitForSelector('#sugereLugar button');
    await pag.click('#sugereLugar button');
    await pag.selectOption('#nova_telefone', 'celular');
    await pag.selectOption('#nova_estabelecimento', 'matriz');
    await pag.selectOption('#nova_emailContador', 'nao');
    await pag.locator('#nova_telefone').scrollIntoViewIfNeeded();
    await foto('nova');
    conferir(await cabe(), quem + 'nada estoura a largura na lista nova');
    await pag.click('#btnPrevia');
    await pag.waitForSelector('.resumo-busca');
    const cri = enviado.criterios;
    conferir(cri.telefone === 'celular' && cri.estabelecimento === 'matriz' && cri.email_contador === 'nao', quem + 'os tres chegam no servidor ao conferir');
    await pag.selectOption('#nova_emailContador', 'sim');
    conferir(!(await pag.$('.resumo-busca')) && !(await pag.isVisible('#btnCriar')), quem + 'trocar o filtro apaga a conta velha e o botao de criar');
    await pag.evaluate(() => document.getElementById('gavetaLista').classList.remove('aberta'));

    // ── o arquivo ──
    const antes = filas.length;
    await pag.evaluate(() => abrirOArquivo());
    await pag.waitForSelector('#gavetaArquivo.aberta #arq_telefone');
    conferir(JSON.stringify(await opcoes('arq')) === JSON.stringify(daNova), quem + 'o arquivo oferece as mesmas opcoes');
    await pag.selectOption('#arq_telefone', 'fixo');
    conferir(await pag.isDisabled('#btnConfirmarArq'), quem + 'baixar espera a conta nova');
    await pag.selectOption('#arq_telefone', 'celular');
    await pag.waitForSelector('#arqResumo .orc');
    await pag.waitForTimeout(1500);
    conferir(/321/.test(await pag.textContent('#arqResumo')) && await pag.inputValue('#arq_telefone') === 'celular', quem + 'a conta atrasada nao vence a nova');
    await foto('arquivo');
    conferir(await cabe(), quem + 'nada estoura a largura no arquivo');
    await pag.selectOption('#arq_telefone', 'indefinido');
    await pag.waitForSelector('#arqAviso .caixa, #arqAviso > *');
    conferir(/Erro de prova/.test(await pag.textContent('#arqAviso')) && !(await pag.isVisible('#btnConfirmarArq')), quem + 'conta que falhou diz o motivo e nao deixa baixar');
    await pag.selectOption('#arq_telefone', 'sem');
    await pag.waitForSelector('#arqResumo .dizer');
    conferir(await pag.isVisible('#arq_telefone') && !(await pag.isVisible('#btnConfirmarArq')), quem + 'com zero linhas os filtros continuam ali');
    await pag.selectOption('#arq_telefone', 'celular');
    await pag.waitForSelector('#arqResumo .orc');
    await pag.selectOption('#arq_estabelecimento', 'filial');
    await pag.waitForFunction(() => !document.getElementById('btnConfirmarArq').disabled);
    await pag.click('#btnConfirmarArq');
    await pag.waitForFunction(() => !document.getElementById('gavetaArquivo').classList.contains('aberta'));
    conferir(arquivos.length === 1 && arquivos[0] === contas[contas.length - 1] && /telefone=celular/.test(arquivos[0]) && /estabelecimento=filial/.test(arquivos[0]),
      quem + 'o arquivo sai com o recorte da ultima conta: ' + arquivos[0]);
    conferir(filas.length === antes && await pag.evaluate(() => telefone === '' && estabelecimento === ''), quem + 'e a lista da tela fica como estava');
    conferir(!erros.length, quem + 'sem erro na pagina' + (erros[0] ? ': ' + erros[0] : ''));
    await ctx.close();
  }));
  await navegador.close();
  servidor.close();
  console.log(falhas ? '\nVERMELHO: ' + falhas + ' falha(s)\n' : '\nVERDE: os filtros valem na lista nova e no arquivo\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); console.log('\nVERMELHO\n'); process.exit(1); });

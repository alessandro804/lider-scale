// ═══════════════════════════════════════════════════════════════════════════
// QA · região, bairro e rua no campo "Onde procurar"
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ O QUE SE COBRA: a etiqueta de cada tipo na lingua da tela, a cidade
//   escolhida indo junto na procura, o bairro tomando o lugar da cidade dele (e
//   ela o dele), o codigo inteiro chegando no servidor, e a resposta atrasada
//   nao escrevendo por cima da nova.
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
  '/radar/previa': { ok:true, quantas:1234, exata:true, ja_tenho:0, novas:1234, vai_trazer:500, custa_no_maximo:500, saldo:1000, centavos:1 },
};
const lugar = (tipo, chave, nome, detalhe) => ({ tipo, chave, nome, detalhe });
const CENTRO = lugar('bairro', 'bairro:4903:CENTRO', 'CENTRO, NOVA SERRANA', 'MG, 1.996 empresas');
const RUA = lugar('rua', 'rua:4903:RUA SAO JOSE', 'RUA SAO JOSE, NOVA SERRANA', 'MG, 120 empresas');
const CIDADE = lugar('cidade', 'cidade:4903', 'NOVA SERRANA', 'cidade, MG');
const LUGARES = (t) => /oeste/i.test(t) ? [lugar('area', 'area:x3110', 'Centro-Oeste de Minas', 'MG, 61 cidades')]
  : /nova/i.test(t) ? [CIDADE] : /centro/i.test(t) ? [CENTRO, lugar('bairro', 'bairro:4445:CENTRO', 'CENTRO, DIVINOPOLIS', 'MG, 2.126 empresas')]
    : /rua/i.test(t) ? [RUA] : [];
const NOMES = { pt:['Região', 'Bairro', 'Rua'], en:['Region', 'Neighborhood', 'Street'], es:['Región', 'Barrio', 'Calle'] };

(async function () {
  console.log('\n═══ REGIÃO, BAIRRO E RUA NA TELA ═══\n');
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
    let enviado = null, dentro = null;
    pag.on('pageerror', (e) => erros.push(e.message));
    await pag.route('**/*', async (rota) => {
      const u = new URL(rota.request().url());
      if (u.origin === casa) return rota.continue();
      if (!u.hostname.startsWith('api.')) return rota.abort();
      if (u.pathname === '/radar/previa' && rota.request().method() === 'POST') enviado = rota.request().postDataJSON();
      const termo = u.searchParams.get('termo') || '';
      if (u.pathname === '/radar/lugares') {
        dentro = u.searchParams.get('dentro');
        if (/^nova l/.test(termo)) await new Promise((ok) => setTimeout(ok, 1200));
      }
      const eu = { id:1, nome:'Pessoa de Prova', email:'a@b.c', papel:'dono', conta_id:1 };
      const corpo = u.pathname === '/auth/eu' ? { ok:true, usuario:eu }
        : u.pathname === '/radar/lugares' ? { ok:true, lista: LUGARES(termo) }
          : RESPOSTAS[u.pathname] || { ok:true, lista:[] };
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

    const fichas = () => pag.$$eval('#escolhidosLugar [data-codigo]', (l) => l.map((x) => x.getAttribute('data-codigo')));
    const tipos = [];
    const escolher = async (texto) => {
      await pag.fill('#campoLugar', texto);
      await pag.waitForSelector('#sugereLugar button');
      tipos.push(await pag.textContent('#sugereLugar button .tipo'));
      if (FOTOS) await pag.screenshot({ path: path.join(FOTOS, texto.split(' ')[0] + '-' + lingua + largura + '.png') });
      await pag.click('#sugereLugar button');
    };
    await escolher('Centro Oeste de Minas Gerais');
    await escolher('nova serrana');
    await escolher('centro');
    conferir(dentro === '4903', quem + 'a cidade escolhida vai junto na procura');
    conferir(JSON.stringify(await fichas()) === '["area:x3110","bairro:4903:CENTRO"]', quem + 'o bairro toma o lugar da cidade dele, e so dela');
    await escolher('rua sao jose');
    conferir((await fichas()).length === 3, quem + 'a rua se junta ao bairro');
    conferir(JSON.stringify([tipos[0], tipos[2], tipos[3]]) === JSON.stringify(NOMES[lingua]), quem + 'cada um com a etiqueta na lingua da tela: ' + tipos.join(', '));
    if (FOTOS) await pag.screenshot({ path: path.join(FOTOS, 'fichas-' + lingua + largura + '.png') });
    await pag.click('#btnPrevia');
    await pag.waitForSelector('.resumo-busca');
    conferir(enviado && JSON.stringify(enviado.criterios.lugares) === '["area:x3110","bairro:4903:CENTRO","rua:4903:RUA SAO JOSE"]', quem + 'os codigos chegam inteiros no servidor');
    await escolher('nova serrana');
    conferir(JSON.stringify(await fichas()) === '["area:x3110","cidade:4903"]', quem + 'e a cidade inteira toma o lugar do bairro e da rua');

    await pag.fill('#campoLugar', 'nova lenta');
    await pag.waitForTimeout(500);
    await pag.fill('#campoLugar', 'centro');
    await pag.waitForSelector('#sugereLugar button');
    await pag.waitForTimeout(1300);
    conferir(/CENTRO/.test(await pag.textContent('#sugereLugar button')), quem + 'a resposta atrasada nao troca a lista nova');
    conferir(await pag.evaluate(() => document.getElementById('gavetaLista').scrollWidth <= innerWidth
      && document.documentElement.scrollWidth <= innerWidth), quem + 'nada estoura a largura');
    conferir(!erros.length, quem + 'sem erro na pagina' + (erros[0] ? ': ' + erros[0] : ''));
    await ctx.close();
  }));
  await navegador.close();
  servidor.close();
  console.log(falhas ? '\nVERMELHO: ' + falhas + ' falha(s)\n' : '\nVERDE: região, bairro e rua escolhidos na tela\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); console.log('\nVERMELHO\n'); process.exit(1); });

// ═══════════════════════════════════════════════════════════════════════════
// QA · o texto tem acento, e o cartao do Lead cabe na mao
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ A TERCEIRA LEVA DA REPAGINACAO, de 28/12. O painel inteiro era escrito
//   sem acento, e cinco suites COBRAVAM isso. "Voce nao tem permissao" na tela
//   de quem vende sistema e erro de portugues, nao estilo: a regra virou ao
//   contrario, e mora aqui, uma vez so.
//     1. nenhum texto em portugues ou espanhol com palavra sem acento;
//     2. o plural acompanha: comissao vira comissoes, comision vira comisiones;
//     3. no Lead, o nome encosta na caixa que o seleciona;
//     4. no celular, todo botao do cartao e da barra tem 44 de altura, e nada
//        sai pelo lado; no computador, a barra de selecao nao some no topo;
//     5. o indice da pagina legal acompanha a leitura.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { raiz } = require('./raiz');

let falhas = 0;
const conferir = (cond, m) => { if (!cond) falhas++; console.log((cond ? '  ok     ' : '  FALHA  ') + m); };

// ★★★ so palavra que NAO EXISTE sem o acento. "esta", "e", "publica" e
//   "continua" existem dos dois jeitos e dependem da frase: ficam de fora.
const SEM_ACENTO = {
  pt: 'nao voce voces ja so ate tambem alguem ninguem alem sao estao vao entao sera serao mao acao acoes ligacao integracao reuniao reunioes comissao comissoes cobranca cobrancas preco precos servico negocio negocios numero numeros codigo codigos pagina periodo proximo proxima proximos proximas ultimo ultima ultimos ultimas unico possivel responsavel horario horarios usuarios catalogo conexao conexoes configuracao selecao situacao versao versoes prospeccao previsao padrao minimo maximo tres mes inicio historico implantacao orcamento metricas saude seguranca calcados duvidas titulo endereco observacao observacoes permissao',
  es: 'aqui mas dias dia tambien despues ningun algun numero numeros telefono telefonos correccion conexion configuracion contrasena contrasenas dueno pagina proximo proximos proxima ultima ultimo ultimos ultimas unico catalogo codigo codigos busqueda reunion comision version sesion suscripcion situacion seleccion prospeccion tamano todavia estan asi razon region linea lineas metricas maximo minimo modulos politica senal senales manana titulo atencion acompanamiento facturacion integracion pestanas',
};
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const LEADS = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ id: i, cnpj: '0000000000019' + i, razao_social: 'CALCADOS PROVA ' + i + ' INDUSTRIA E COMERCIO LTDA', nome_fantasia: 'Prova ' + i,
  cnae_texto: 'Fabricacao de calcados', municipio: 'NOVA SERRANA', uf: 'MG', telefone: '3799881234' + i, tipo_telefone: 'celular', email: 'c' + i + '@prova.local', toques: 0, estado: 'novo' }));

(async function () {
  console.log('\n═══ O TEXTO TEM ACENTO, E O LEAD CABE NA MAO ═══\n');
  const pasta = raiz();
  const fonte = fs.readFileSync(path.join(pasta, 'app/assets/idioma.js'), 'utf8');
  const ini = fonte.indexOf('const TEXTOS = {') + 'const TEXTOS = '.length;
  const TEXTOS = vm.runInNewContext('(' + fonte.slice(ini, ini + /^};/m.exec(fonte.slice(ini)).index + 1) + ')');

  console.log('1 · os textos');
  for (const id of ['pt', 'es']) {
    const re = new RegExp('(?<![\\wÀ-ÿ@./-])(' + SEM_ACENTO[id].split(' ').join('|') + ')(?![\\wÀ-ÿ@])', 'i');
    const maus = Object.keys(TEXTOS[id]).filter((k) => typeof TEXTOS[id][k] === 'string' && !/^\/|^https?:/.test(TEXTOS[id][k]) && re.test(TEXTOS[id][k].replace(/\{+\w+\}+/g, '')));
    conferir(!maus.length, id + ': nenhuma palavra sem o acento dela' + (maus.length ? ' ' + JSON.stringify(maus.slice(0, 4).map((k) => k + ': ' + TEXTOS[id][k].slice(0, 60))) : ''));
  }
  const abertas = Object.keys(TEXTOS.es).filter((k) => typeof TEXTOS.es[k] === 'string' && /[a-zà-ÿ]\?/.test(TEXTOS.es[k]) && !/¿/.test(TEXTOS.es[k]) && !/^\/|^https?:/.test(TEXTOS.es[k]));
  conferir(!abertas.length, 'es: toda pergunta abre com o sinal dela ' + abertas.slice(0, 4).join(' '));

  let chromium;
  try { ({ chromium } = require('playwright-core')); } catch (e) { console.log('PULADA: sem playwright-core\n'); process.exit(falhas ? 1 : 0); }
  const chrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!chrome) { console.log('PULADA: sem navegador instalado\n'); process.exit(falhas ? 1 : 0); }
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const arq = path.join(pasta, p);
    if (!arq.startsWith(pasta) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
    res.end(fs.readFileSync(arq));
  });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + servidor.address().port;
  const navegador = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  async function abrir(tela, largura, altura) {
    const cx = await navegador.newContext({ viewport: { width: largura, height: altura }, reducedMotion: 'reduce' });
    await cx.addInitScript(() => {
      localStorage.setItem('scale_token', 'x'); localStorage.setItem('scale_idioma', 'pt'); localStorage.setItem('scale_aviso_respondiva_1', '1');
      localStorage.setItem('scale_usuario', JSON.stringify({ id: 1, conta_id: 2, nome: 'Dona', papel: 'dono', conta_nome: 'Loja', telefone_ok: true, documento_ok: true }));
    });
    const pg = await cx.newPage();
    const erros = [];
    pg.on('pageerror', (e) => erros.push(e.message));
    await pg.route((u) => !String(u).startsWith(base), (r) => {
      const u = new URL(r.request().url());
      if (!/api/.test(u.hostname)) return r.abort();
      const resposta = Object.assign({ ok: true }, {
        '/radar/base': { base: { total: 9 }, extras: { pode_montar_lista: true, portes: {} }, pode_montar_lista: true },
        '/radar/buscas': { buscas: [] }, '/radar/moedas': { saldo: { total: 100, centavos: 1 } }, '/radar/rodada': { rodada: null, saldo: 100 },
        '/radar/fila': { leads: LEADS, resumo: {}, total: LEADS.length, pagina: 1, paginas: 1, por_pagina: 50, de: 1, ate: LEADS.length },
        '/radar/agendadas': { total: 0, dias: [], teto: 40 }, '/equipe': { equipe: [{ id: 1, nome: 'Dona' }], usuarios: [{ id: 1, nome: 'Dona' }] },
      }[u.pathname]);
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: r.request().method() === 'OPTIONS' ? '' : JSON.stringify(resposta) });
    });
    await pg.goto(base + tela, { waitUntil: 'load' });
    return { cx, pg, erros };
  }

  console.log('\n2 · o plural');
  {
    const { cx, pg } = await abrir('/app/leads/', 1280, 800);
    const r = await pg.evaluate(() => {
      const L = {};
      for (const id of ['pt', 'es']) { localStorage.setItem('scale_idioma', id); L[id] = [1, 2].map((n) => tn('op.moveu', { n: n, valor: 'R$ 1' })); }
      return L;
    });
    conferir(/^1 comissão a/.test(r.pt[0]) && /^2 comissões a/.test(r.pt[1]), 'pt ' + JSON.stringify(r.pt));
    conferir(/^1 comisión por/.test(r.es[0]) && /^2 comisiones por/.test(r.es[1]), 'es ' + JSON.stringify(r.es));
    await cx.close();
  }

  console.log('\n3 · o cartao do Lead');
  for (const [largura, altura] of [[1280, 700], [360, 740]]) {
    const { cx, pg, erros } = await abrir('/app/leads/', largura, altura);
    await pg.waitForSelector('.lead .marca input', { timeout: 8000 });
    await pg.locator('.lead .marca input').first().check();
    await pg.waitForSelector('.selecao');
    const r = await pg.evaluate(() => {
      const c = document.querySelector('.lead'), caixa = c.querySelector('.marca').getBoundingClientRect(), quem = c.querySelector('.quem').getBoundingClientRect();
      const alt = (s) => Array.from(document.querySelectorAll(s)).map((b) => Math.round(b.getBoundingClientRect().height));
      return { vao: quem.left - caixa.right, desce: Math.abs(quem.top - caixa.top), botoes: Math.min(...alt('.lead .acoes .btn')), barra: Math.min(...alt('.selecao .btn, .selecao input, .selecao select')),
        sobra: document.documentElement.scrollWidth - innerWidth, conta: document.querySelector('.selecao .quantas').textContent };
    });
    conferir(r.vao >= 0 && r.vao < 30 && r.desce < 20, largura + ': o nome encosta na caixa de marcar (' + Math.round(r.vao) + 'px)');
    conferir(r.sobra <= 0, largura + ': nada sai pelo lado');
    conferir(r.conta === '1 selecionada', largura + ': a barra diz "1 selecionada" (' + r.conta + ')');
    conferir(!erros.length, largura + ': sem erro de script ' + erros.join(' '));
    if (largura < 620) conferir(r.botoes >= 44 && r.barra >= 44, 'no celular, todo alvo tem 44 (cartao ' + r.botoes + ', barra ' + r.barra + ')');
    else {
      await pg.evaluate(() => { const s = document.querySelector('.selecao'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY + 300); });
      await pg.waitForTimeout(200);
      const g = await pg.evaluate(() => ({ barra: document.querySelector('.selecao').getBoundingClientRect().top, topo: document.querySelector('.topo').getBoundingClientRect().bottom, rolou: scrollY }));
      conferir(g.rolou > 100 && g.barra >= g.topo - 1 && g.barra < g.topo + 40, 'rolando, a barra gruda embaixo do topo ' + JSON.stringify(g));
    }
    await cx.close();
  }

  console.log('\n4 · o indice da pagina legal');
  for (const tela of ['/privacidade/', '/en/privacy/', '/es/privacidad/']) {
    const { cx, pg, erros } = await abrir(tela, 1280, 800);
    const acesa = () => pg.evaluate(() => Array.from(document.querySelectorAll('.legal-indice a[aria-current]')).map((a) => a.getAttribute('href')).join());
    const antes = await acesa();
    await pg.evaluate(() => document.getElementById('s9').scrollIntoView({ behavior: 'instant' }));
    await pg.waitForTimeout(250);
    const meio = await acesa();
    conferir(antes === '#s1' && meio === '#s9' && !erros.length, tela + ' acende a secao lida (' + antes + ' ' + meio + ')');
    await cx.close();
  }

  await navegador.close(); servidor.close();
  console.log(falhas ? '\nVERMELHO: ' + falhas + ' falha(s)\n' : '\nVERDE\n');
  process.exit(falhas ? 1 : 0);
}()).catch((e) => { console.log('  FALHA  a suite quebrou: ' + e.message + '\nVERMELHO'); process.exit(1); });

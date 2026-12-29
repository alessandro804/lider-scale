// ═══════════════════════════════════════════════════════════════════════════
// QA · a ajuda publica abre sem login, em dia com a do painel
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ PEDIDO DELE EM 29/12: a ajuda publica, para trazer mais usuarios. O que
//   estraga isso: pagina que fala do sistema de ontem, guia que cai no login, e
//   botao de criar conta que abre em "entrar".
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { raiz } = require('./raiz');

let falhas = 0;
const conferir = (cond, m) => { if (!cond) falhas++; console.log((cond ? '  ok     ' : '  FALHA  ') + m); };
const lista = (l) => (l.length ? ': ' + l.slice(0, 5).join(', ') + (l.length > 5 ? ' e mais ' + (l.length - 5) : '') : '');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const LINGUAS = ['pt', 'en', 'es'];

(async function () {
  console.log('\n═══ A AJUDA PUBLICA ABRE SEM LOGIN ═══\n');
  const pasta = raiz();
  const ler = (p) => fs.readFileSync(path.join(pasta, p), 'utf8');

  // ── 1 · em dia com o painel ─────────────────────────────────────────────
  const r = spawnSync(process.execPath, [path.join(pasta, 'gerar', 'ajuda-publica.js'), '--conferir'], { encoding: 'utf8' });
  conferir(r.status === 0, 'as paginas sao as que o painel manda: ' + (r.stdout + r.stderr).trim().split('\n')[0]);

  const janela = {};
  new Function('window', ler('app/ajuda/guias.js'))(janela);
  const ids = Object.keys(janela.AJUDA_GUIAS); const casa = janela.AJUDA_ENDERECO;
  const enderecos = LINGUAS.flatMap((l) => [null].concat(ids).map((id) => ({ l, id, u: casa(l, id) })));
  conferir(new Set(enderecos.map((x) => x.u)).size === enderecos.length && enderecos.every((x) => /^\/[a-z0-9/-]+\/$/.test(x.u)), enderecos.length + ' enderecos, nenhum repetido');

  // ── 2 · o que o Google le, sem rodar script nenhum ──────────────────────
  const mapa = ler('sitemap.xml'); const ruins = []; const titulos = new Set();
  for (const { l, id, u } of enderecos) {
    if (!fs.existsSync(path.join(pasta, u, 'index.html'))) { ruins.push(u + ' nao existe'); continue; }
    const h = ler(u.slice(1) + 'index.html'); const mal = (m) => ruins.push(u + ' ' + m);
    titulos.add((h.match(/<title>(.*?)<\/title>/) || [])[1]);
    if (/noindex/.test(h)) mal('escondida do Google');
    if (!h.includes('rel="canonical" href="https://liderscale.com' + u + '"')) mal('sem canonical');
    if (!LINGUAS.every((q) => h.includes('href="https://liderscale.com' + casa(q, id) + '"'))) mal('sem as outras linguas');
    if (!mapa.includes('<loc>https://liderscale.com' + u + '</loc>')) mal('fora do sitemap');
    if (!h.includes('href="/app/login/?criar=1"')) mal('sem criar conta');
    if (/\[\[|\{\{(?!x\}\})|undefined|[\u2013\u2014]/.test(h)) mal('texto cru');
    if (id && (h.match(/class="aj-passo"/g) || []).length !== janela.AJUDA_GUIAS[id].passos.length) mal('passo faltando');
    try { JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); } catch (e) { mal('dados quebrados'); }
    for (const m of h.matchAll(/(?:src|srcset|href)="(\/[^"?#]*)/g)) {
      const alvo = path.join(pasta, m[1]);
      if (!fs.existsSync(m[1].endsWith('/') ? path.join(alvo, 'index.html') : alvo)) mal('aponta para ' + m[1]);
    }
  }
  conferir(!ruins.length, 'cada pagina tem texto, linguas, criar conta, e nenhum link quebrado' + lista(ruins));
  conferir(titulos.size === enderecos.length, 'nenhum titulo repetido');

  // ── 3 · no navegador ────────────────────────────────────────────────────
  let chromium;
  try { ({ chromium } = require('playwright-core')); } catch (e) { console.log('FALHA: sem playwright-core'); process.exit(1); }
  const chrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!chrome) { console.log('PULADA: sem navegador instalado\n'); process.exit(falhas ? 1 : 0); }
  const PROVA = '<!DOCTYPE html><html lang="pt-BR"><head><link rel="stylesheet" href="/assets/tocador.css"></head><body style="margin:0"><div id="a" style="width:700px"><img src="/app/ajuda/fotos/pt/leads-pc.webp" alt=""></div><div style="height:4000px"></div><div id="b" style="width:700px"></div><script src="/assets/tocador.js"></script><script>const p=[{cena:"leads",alvo:"nova",titulo:"Um",texto:"a <b>"},{cena:"leads",alvo:"filtros",titulo:"Dois",texto:"b"}];window.A=Tocador.montar(document.getElementById("a"),{lingua:"pt",passos:p,trocar:false,repetir:true,legenda:"sempre"});window.B=Tocador.montar(document.getElementById("b"),{lingua:"pt",passos:p.map((x)=>({...x,cena:"agenda",alvo:"novo"}))});</script></body></html>';
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/prova-do-tocador') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(PROVA); }
    if (p.endsWith('/')) p += 'index.html';
    const arq = path.join(pasta, p);
    if (!arq.startsWith(pasta) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
    res.end(fs.readFileSync(arq));
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  const site = 'http://127.0.0.1:' + servidor.address().port;
  const navegador = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  async function nova(largura, o) {
    const ctx = await navegador.newContext(Object.assign({ viewport: { width: largura, height: 844 }, hasTouch: largura < 700, reducedMotion: 'reduce', locale: 'pt-BR' }, o));
    const pg = await ctx.newPage(); pg.erros = []; pg.api = []; pg.fotos = [];
    pg.on('pageerror', (e) => pg.erros.push(e.message));
    pg.on('response', (x) => { if (x.url().startsWith(site) && x.status() >= 400) pg.erros.push(x.status() + ' ' + x.url()); });
    await pg.route('**/*', (rota) => {
      const u = new URL(rota.request().url());
      if (/\.webp$/.test(u.pathname)) pg.fotos.push(u.pathname);
      if (u.origin === site) return rota.continue();
      if (u.hostname.startsWith('api.')) pg.api.push(u.pathname);
      return rota.abort();
    });
    return pg;
  }

  await Promise.all([
    ...LINGUAS.flatMap((l) => [360, 1280].map(async (largura) => {
      const pg = await nova(largura); const mal = [];
      for (const { id, u } of enderecos.filter((x) => x.l === l)) {
        await pg.goto(site + u);
        if (id) await pg.waitForFunction(() => { const a = document.querySelector('.aj-vidro .aj-alvo'); return a && !a.hidden && document.querySelector('.aj-vidro img.vendo'); }, null, { timeout: 8000 }).catch(() => mal.push(u + ' a tela nao abre'));
        const e = await pg.evaluate(() => {
          const w = document.documentElement.clientWidth;
          if (document.documentElement.scrollWidth > w) return 'rola para o lado';
          const x = Array.from(document.querySelectorAll('main *, .topo *')).find((n) => { if (n.closest('.aj-vidro, .aj-mini, svg, .so-leitor')) return false; const q = n.getBoundingClientRect(); return q.width && (q.right > w + 1 || q.left < -1); });
          return x ? 'passa da tela: ' + (x.className || x.tagName) : '';
        });
        if (e) mal.push(u + ' ' + e);
      }
      conferir(!mal.length, l + ' ' + largura + ': todas as paginas abrem e cabem na tela' + lista(mal));
      conferir(!pg.erros.length && !pg.api.length, l + ' ' + largura + ': sem erro, e sem pedir nada ao sistema' + lista(pg.erros.concat(pg.api)));
      await pg.context().close();
    })),

    // ── a tela anda e obedece, e a busca acha ──
    (async () => {
      const pg = await nova(1280, { reducedMotion: 'no-preference' });
      await pg.goto(site + casa('pt', 'montar-proposta'));
      await pg.waitForSelector('.aj-palco.tocando');
      conferir(await pg.locator('.aj-passo.atual').count() === 1, 'a tela comeca a andar sozinha na pagina publica');
      await pg.click('.aj-passo[data-passo="3"]');
      await pg.waitForFunction(() => document.querySelector('.aj-alvo i').textContent === '4');
      conferir(await pg.locator('.aj-palco.tocando').count() === 0, 'clicar num passo leva a tela ate ele e para o filme');
      await pg.goto(site + casa('pt'));
      await pg.fill('.aj-busca input', 'cobrar sinal');
      await pg.waitForSelector('.aj-achado');
      conferir((await pg.locator('.aj-achado').evaluateAll((a) => a.slice(0, 3).map((x) => x.getAttribute('href')))).includes(casa('pt', 'acompanhar-proposta')), 'a busca acha o guia e leva para a pagina dele');
      await pg.fill('.aj-busca input', '<img src=x onerror=alert(1)>zz');
      conferir(await pg.locator('.aj-achados img').count() === 0, 'e o que se escreve nela nunca vira codigo');
      await pg.context().close();
    })(),

    // ── quem nao entrou, e quem entrou ──
    (async () => {
      const pg = await nova(1280);
      const vai = async (de, para, m) => { await pg.goto(site + de); await pg.waitForURL(site + para, { timeout: 6000 }).catch(() => {}); conferir(pg.url() === site + para, m + (pg.url() === site + para ? '' : ', foi para ' + pg.url())); };
      await vai('/app/ajuda/?guia=agenda', casa('pt', 'agenda'), 'link antigo do painel, sem conta, abre o mesmo guia publico');
      await vai('/app/ajuda/?tela=catalogo', casa('pt', 'catalogo'), 'o guia de uma tela tambem');
      await vai('/app/ajuda/', casa('pt'), 'e a capa da ajuda vai para a capa publica');
      conferir(!pg.api.length, 'nada disso pergunta ao sistema');
      await vai('/app/ajuda/?pedidos=1', '/app/login/', 'os pedidos ao suporte continuam pedindo a entrada');
      conferir(await pg.evaluate(() => Sessao.depoisDoLogin('/app/')) === '/app/ajuda/?pedidos=1', 'e depois dela a pessoa volta para os pedidos');
      conferir(await pg.evaluate(() => ['/app/ajuda/?pedidos=1&x=//mau', '//mau/app/ajuda/?pedidos=1', '/app/contas/'].every((para) => { sessionStorage.setItem('scale_volta', JSON.stringify({ para, ate: Date.now() + 9e5 })); return Sessao.depoisDoLogin('/app/') === '/app/'; })), 'e so para eles');
      await pg.goto(site + casa('en', 'agenda'));
      await pg.evaluate(() => localStorage.clear());
      await pg.click('.fecho .btn-marca');
      await pg.waitForURL(/criar=1/);
      conferir(await pg.locator('#caixaCriar').isVisible() && !(await pg.locator('#caixaEntrar').isVisible()), 'criar conta abre direto no cadastro');
      conferir(await pg.evaluate(() => Idioma.escolhido()) === 'en', 'na lingua em que a pessoa estava lendo');
      await pg.goto(site + '/app/login/');
      conferir(await pg.locator('#caixaEntrar').isVisible(), 'e o login comum continua em entrar');
      await pg.context().close();
    })(),
    (async () => {
      const pg = await nova(1280, { javaScriptEnabled: false });
      await pg.goto(site + casa('pt', 'agenda'));
      conferir(await pg.locator('.aj-passo .tx').first().isVisible() && await pg.locator('.aj-vidro img').isVisible(), 'sem script, o texto e a tela aparecem');
      await pg.context().close();
    })(),

    // ── o tocador sozinho, como a pagina inicial usa ──
    (async () => {
      const pg = await nova(1280, { reducedMotion: 'no-preference' });
      await pg.goto(site + '/prova-do-tocador');
      await pg.waitForFunction(() => !document.querySelector('#a .aj-alvo').hidden);
      conferir(!pg.fotos.some((f) => /agenda/.test(f)), 'longe da tela, as fotos nao sao pedidas');
      conferir(await pg.locator('#a [data-aparelho]').count() === 0 && await pg.locator('#a .aj-legenda').isVisible() && await pg.textContent('#a .aj-legenda p') === 'a <b>', 'sem os botoes de aparelho, com a legenda, e texto e texto');
      await pg.waitForFunction(() => A.passo() === 1, null, { timeout: 9000 });
      await pg.waitForFunction(() => A.passo() === 0, null, { timeout: 9000 }).catch(() => {});
      conferir(await pg.evaluate(() => A.passo() === 0 && A.tocando()), 'repetir volta ao comeco e segue');
      conferir(await pg.evaluate(() => B.passo() === 0), 'e o que esta fora da vista espera');
      await pg.evaluate(() => document.getElementById('b').scrollIntoView());
      await pg.waitForFunction(() => !document.querySelector('#b .aj-alvo').hidden);
      conferir(pg.fotos.some((f) => /agenda/.test(f)) && !pg.erros.length, 'chegando perto, ele carrega e anda' + lista(pg.erros));
      await pg.context().close();
    })(),
  ]);

  await navegador.close();
  servidor.close();
  console.log(falhas ? '\n  ' + falhas + ' falha(s)\n' : '\n  tudo certo\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log('  FALHA  a suite parou: ' + e.message); process.exit(1); });

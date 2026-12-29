// ═══════════════════════════════════════════════════════════════════════════
// QA · a capa de liderscale.com mostra o sistema em movimento
// ═══════════════════════════════════════════════════════════════════════════
// O que esta suite segura:
//   1. todo passo de todo filme aponta para uma foto e uma marca que existem,
//      nas tres linguas e nos dois aparelhos (foto refeita pode mudar o nome);
//   2. as tres linguas contam a mesma historia, na mesma ordem;
//   3. o botao de testar e o do WhatsApp estao na abertura e no fecho;
//   4. no navegador: o filme troca de passo sozinho, a pagina nao passa da
//      largura da tela, nada da erro, e sem o tocador fica a primeira foto.
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const RAIZ = path.join(__dirname, '..');
const LINGUAS = { pt: 'index.html', en: 'en/index.html', es: 'es/index.html' };
let ruins = 0;
const ok = (nome, certo, visto) => { if (!certo) ruins++; console.log((certo ? '  ok    ' : '  RUIM  ') + nome + (certo ? '' : '  -> ' + JSON.stringify(visto))); };
const ler = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');

console.log('\nA CAPA MOSTRA O SISTEMA NA PRATICA');
const filmesDe = {};
for (const l of Object.keys(LINGUAS)) {
  const h = ler(LINGUAS[l]);
  const filmes = JSON.parse(h.match(/<script type="application\/json" id="filmes">([\s\S]*?)<\/script>/)[1]);
  filmesDe[l] = filmes;
  const w = {}; new Function('window', ler('app/ajuda/fotos-' + l + '.js'))(w);
  const caixas = [...h.matchAll(/data-filme="([^"]+)"/g)].map((m) => m[1]);
  ok(l + ': cada filme da pagina tem os seus passos, e nenhum sobra', caixas.length >= 7 && caixas.slice().sort().join() === Object.keys(filmes).sort().join(), caixas);
  const faltam = [];
  for (const n of Object.keys(filmes)) for (const [c, a, t, x] of filmes[n]) for (const q of ['pc', 'cel']) {
    const m = ((w.AJUDA_FOTOS[c] || {})[q] || {})[a];
    if (!m || !t || !x || !fs.existsSync(path.join(RAIZ, 'app/ajuda/fotos', l, m[0] + '.webp'))) faltam.push([n, c, a, q]);
  }
  ok(l + ': todo passo tem foto, marca e texto, no computador e no celular', !faltam.length, faltam);
  const soltas = [...h.matchAll(/\/app\/ajuda\/fotos\/[^"]+/g)].map((m) => m[0]).filter((f) => !f.includes('/fotos/' + l + '/') || !fs.existsSync(path.join(RAIZ, f)));
  ok(l + ': a foto parada de cada filme existe e e da lingua certa', !soltas.length, soltas);
  for (const [nome, de] of [['abertura', '<section class="hero">'], ['fecho', '<section class="fecho">']]) {
    const i = h.indexOf(de); const s = h.slice(i, h.indexOf('</section>', i));
    ok(l + ': ' + nome + ' leva a criar conta e ao WhatsApp', s.includes('href="/app/login/?criar=1"') && s.includes('href="https://wa.me/'), s.length);
  }
}
const historia = (l) => JSON.stringify(Object.entries(filmesDe[l]).map(([n, p]) => [n, p.map((x) => [x[0], x[1]])]));
ok('as tres linguas contam a mesma historia', historia('pt') === historia('en') && historia('pt') === historia('es'), '');

const TIPO = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png' };
const servidor = http.createServer(function (q, r) {
  let f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); const b = fs.readFileSync(f); r.writeHead(200, { 'content-type': TIPO[path.extname(f)] || 'text/plain' }); r.end(b); }
  catch (e) { r.writeHead(404); r.end(); }
});
(async function () {
  const { chromium } = require('playwright-core');
  const chrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!chrome) { console.log('  RUIM  nao ha navegador nesta maquina'); process.exit(1); }
  await new Promise((s) => servidor.listen(0, s));
  const base = 'http://localhost:' + servidor.address().port;
  const nav = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    // tres linguas por vez: o filme anda devagar de proposito, e esperar um a um levaria minutos
    for (const [nome, largo] of [['computador', 1280], ['tablet', 820], ['celular', 390], ['celular estreito', 340]]) await Promise.all(Object.keys(LINGUAS).map(async function (l) {
      const c = await nav.newContext({ viewport: { width: largo, height: 844 }, locale: { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[l] });
      const p = await c.newPage(); const erros = [];
      p.on('pageerror', (e) => erros.push(e.message));
      p.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) erros.push(r.status() + ' ' + r.url()); });
      await p.goto(base + '/' + (l === 'pt' ? '' : l + '/') + '?sem-abertura', { waitUntil: 'load' });
      await p.waitForSelector('.hero-palco .aj-alvo i', { timeout: 15000 });
      const sobra = await p.evaluate(() => {
        const L = document.documentElement.clientWidth;
        return [...document.querySelectorAll('.topo *, .hero h1, .hero .btn, .filme, .capitulo-texto')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > L + 1 || r.left < -1); }).map((e) => e.className || e.tagName).concat(document.documentElement.scrollWidth > L ? ['pagina'] : []);
      });
      ok(l + ', ' + nome + ': nada passa da largura da tela', !sobra.length, sobra);
      if (nome === 'computador' || nome === 'celular') {
        const visto = () => p.evaluate(() => document.querySelector('.hero-palco .aj-alvo i').textContent);
        await p.locator('.hero-palco .filme').scrollIntoViewIfNeeded();
        await p.waitForFunction(() => document.querySelector('.hero-palco .aj-alvo i').textContent === '2', null, { timeout: 25000 }).catch(() => {});
        ok(l + ', ' + nome + ': o filme passa sozinho para o segundo passo', (await visto()) === '2', await visto());
      }
      ok(l + ', ' + nome + ': sem erro e sem arquivo faltando', !erros.length, erros);
      await c.close();
    }));
    const c = await nav.newContext({ viewport: { width: 1280, height: 844 }, locale: 'pt-BR' });
    const p = await c.newPage();
    await p.route('**/assets/tocador.js*', (r) => r.abort());
    await p.goto(base + '/?sem-abertura', { waitUntil: 'load' });
    ok('sem o tocador, fica a primeira foto', await p.evaluate(() => { const i = document.querySelector('.hero-palco .filme img'); return !!i && i.naturalWidth > 0 && getComputedStyle(i.closest('.filme')).opacity === '1'; }), '');
    // quem chega pela primeira vez ve a abertura, e a tela entra depois dela
    await p.unroute('**/assets/tocador.js*');
    await p.goto(base + '/?abertura', { waitUntil: 'load' });
    await p.waitForFunction(() => document.querySelector('.hero-palco.assentado') && !document.querySelector('.abertura'), null, { timeout: 20000 }).catch(() => {});
    ok('depois da abertura a tela aparece e a capa sai da frente', await p.evaluate(() => !document.querySelector('.abertura') && getComputedStyle(document.querySelector('.hero-palco .filme')).opacity === '1' && getComputedStyle(document.querySelector('.cena')).display === 'none'), '');
  } finally { await nav.close(); servidor.close(); }
  console.log(ruins ? '\n  ' + ruins + ' com falha\n' : '\n  tudo certo\n');
  process.exit(ruins ? 1 : 0);
})().catch((e) => { console.log('  RUIM  ' + e.message); process.exit(1); });

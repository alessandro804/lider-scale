// ═══════════════════════════════════════════════════════════════════════════
// QA · a medicao so liga depois do sim, e nunca nas telas do cliente
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ O QUE ESTA EM JOGO E PRIVACIDADE, ENTAO SE MEDE A REDE. A suite abre as
//   paginas num navegador de verdade, como se fossem liderscale.com, e conta o
//   que foi pedido ao Google. Ele mesmo e trocado por um arquivo vazio: o que
//   interessa e o que NOS mandamos para a fila dele.
'use strict';
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');

let falhas = 0;
const conferir = (cond, m) => { if (!cond) falhas++; console.log((cond ? '  ok     ' : '  FALHA  ') + m); };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const pasta = raiz(), SITE = 'https://liderscale.com';

function paginas(dir = '') {
  return fs.readdirSync(path.join(pasta, dir), { withFileTypes: true }).flatMap((d) => {
    if (d.name === 'node_modules' || d.name.startsWith('.')) return [];
    const r = path.posix.join(dir, d.name);
    return d.isDirectory() ? paginas(r) : d.name.endsWith('.html') ? [r] : [];
  });
}

(async function () {
  console.log('\n═══ A MEDICAO SO DEPOIS DO SIM ═══\n');

  // 1 · quem carrega e quem nao carrega
  const fora = (p) => /^(app|p|c)\//.test(p) || p === '404.html';
  const ler = (p) => fs.readFileSync(path.join(pasta, p), 'utf8');
  const todas = paginas(), publicas = todas.filter((p) => !fora(p));
  const sem = publicas.filter((p) => !/src="\/assets\/medir\.js\?/.test(ler(p)) || !/<button[^>]*data-medir/.test(ler(p)));
  const demais = todas.filter((p) => fora(p) && /medir\.js|googletagmanager|G-ZQ8TS1D4CC/.test(ler(p)));
  conferir(publicas.length > 30 && !sem.length, publicas.length + ' paginas publicas com a medicao e o botao no rodape' + (sem.length ? ', faltam: ' + sem : ''));
  conferir(!demais.length, 'painel, proposta e contrato do cliente sem medicao' + (demais.length ? ', mas esta em: ' + demais : ''));
  for (const p of ['privacidade', 'en/privacy', 'es/privacidad']) conferir(/Google Analytics/.test(ler(p + '/index.html')), p + ' cita o Google Analytics');

  // 2 · o comportamento
  let chromium;
  try { ({ chromium } = require('playwright-core')); } catch (e) { console.log('FALHA: sem playwright-core'); process.exit(1); }
  const chrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!chrome) { console.log('PULADA: sem navegador instalado\n'); process.exit(falhas ? 1 : 0); }
  const nav = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });

  async function visita(opcoes = {}) {
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', ...opcoes });
    const google = [];
    await ctx.route('**/*', (rota) => {
      const u = new URL(rota.request().url());
      if (/google-analytics|googletagmanager/.test(u.hostname)) { google.push(u.href); return rota.fulfill({ contentType: 'text/javascript', body: '' }); }
      if (u.origin !== SITE) return rota.abort();
      let p = path.join(pasta, decodeURIComponent(u.pathname));
      if (p.endsWith(path.sep)) p += 'index.html';
      return fs.existsSync(p) && fs.statSync(p).isFile() ? rota.fulfill({ contentType: TIPOS[path.extname(p)] || 'text/plain', body: fs.readFileSync(p) }) : rota.fulfill({ status: 404, body: '' });
    });
    const pg = await ctx.newPage(), erros = [];
    pg.setDefaultTimeout(10000);
    pg.on('pageerror', (e) => erros.push(e.message));
    return { ctx, pg, google, erros };
  }
  const fila = (pg) => pg.evaluate(() => (window.dataLayer || []).map((a) => Array.from(a)));

  // ★★★ `locale` porque a pagina inicial leva cada um para o idioma do navegador
  for (const [url, nao, sim, locale] of [['/', 'Recusar', 'Aceitar', 'pt-BR'], ['/en/', 'Decline', 'Accept', 'en-US'], ['/es/', 'Rechazar', 'Aceptar', 'es-MX'], ['/privacidade/', 'Recusar', 'Aceitar', 'pt-BR']]) {
    const { ctx, pg, google, erros } = await visita({ locale });
    await pg.goto(SITE + url + '?sem-abertura=1&t=SEGREDO&utm_source=teste');
    const caixa = pg.locator('.medir');
    await caixa.waitFor();
    conferir(!google.length, url + ' sem resposta, nada vai ao Google');
    const b = await caixa.locator('button').evaluateAll((l) => l.map((x) => { const r = x.getBoundingClientRect(), c = getComputedStyle(x); return { t: x.textContent, igual: [Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color, c.borderColor, c.fontWeight].join() }; }));
    conferir(b.length === 2 && b[0].t === nao && b[1].t === sim && b[0].igual === b[1].igual, url + ' os dois botoes sao iguais e no idioma da pagina');

    await caixa.getByRole('button', { name: nao }).click();
    await pg.reload();
    conferir(!google.length && !(await caixa.count()), url + ' recusou: nada vai ao Google e a pergunta nao volta');

    await pg.locator('footer [data-medir]').click();
    await caixa.getByRole('button', { name: sim }).click();
    conferir(google.length === 1 && /gtag\/js\?id=G-ZQ8TS1D4CC$/.test(google[0]), url + ' mudou de ideia pelo rodape: a medicao liga');
    const f = await fila(pg), set = f.findIndex((x) => x[0] === 'set'), cfg = f.findIndex((x) => x[0] === 'config');
    conferir(set >= 0 && set < cfg && f[set][1].page_location === SITE + url + '?utm_source=teste', url + ' endereco limpo, por set, antes do config');
    conferir(!JSON.stringify(f).includes('SEGREDO'), url + ' o codigo do endereco nao sai');

    await ctx.addCookies([{ name: '_ga', value: '1', domain: '.liderscale.com', path: '/' }]);
    await pg.locator('footer [data-medir]').click();
    await caixa.getByRole('button', { name: nao }).click();
    conferir(await pg.evaluate(() => window['ga-disable-G-ZQ8TS1D4CC'] === true && !/_ga/.test(document.cookie)), url + ' retirou o sim: desliga e apaga os cookies');
    conferir(!erros.length, url + ' sem erro de script' + (erros.length ? ': ' + erros : ''));
    await ctx.close();
  }

  // 3 · quem ja aceitou abre a proposta e o painel: continua sem medicao
  {
    const { ctx, pg, google } = await visita();
    await pg.goto(SITE + '/termos/');
    await pg.evaluate(() => localStorage.setItem('liderscale_medicao', 'sim'));
    for (const u of ['/p/?t=SEGREDO', '/c/?t=SEGREDO', '/app/login/']) await pg.goto(SITE + u).catch(() => {});
    conferir(!google.length, 'com o sim guardado, proposta, contrato e painel nao medem');
    await pg.goto(SITE + '/termos/', { referer: SITE + '/p/?t=SEGREDO' });
    const f = await fila(pg);
    conferir(google.length === 1 && !JSON.stringify(f).includes('SEGREDO'), 'vindo da proposta, o token nao vai como pagina de origem');
    await ctx.close();
  }

  // 4 · a caixa cabe no celular
  for (const [url, locale] of [['/', 'pt-BR'], ['/en/', 'en-US'], ['/es/', 'es-MX']]) {
    const { ctx, pg } = await visita({ locale, viewport: { width: 320, height: 640 } });
    await pg.goto(SITE + url + '?sem-abertura=1');
    const r = await pg.locator('.medir').evaluate((x) => { const q = x.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && q.height < innerHeight / 2 && [...x.querySelectorAll('button')].every((b) => b.scrollWidth <= b.clientWidth + 1); });
    conferir(r, url + ' a pergunta cabe em 320 px');
    await ctx.close();
  }

  await nav.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\ntudo certo\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log('  FALHA  ' + e.stack); process.exit(1); });

// ═══════════════════════════════════════════════════════════════════════════
// AS FOTOS DA AJUDA · tirar todas de novo
// ═══════════════════════════════════════════════════════════════════════════
//   node qa/fotos/tirar.js                    todas
//   node qa/fotos/tirar.js leads agenda-novo  so estas, e o resto fica
//   IDIOMAS=pt TAMANHOS=cel node qa/fotos/tirar.js leads
//
// Abre a tela de verdade no navegador, com a conta de exemplo do semear.js,
// faz o que a cena manda e fotografa a tela INTEIRA, no computador e no
// celular, nos tres idiomas. O lugar de cada alvo sai medido junto, entao a
// marca do passo cai sempre em cima do botao certo.
//
// ★★★★ NADA AQUI MUDA O BANCO. Toda chamada que grava e barrada, menos as que
//   so calculam: assim as seis voltas veem a mesma conta, e rodar duas vezes
//   da as mesmas fotos.
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const CENAS = require('./cenas');

const RAIZ = path.join(__dirname, '../..');
const DESTINO = path.join(RAIZ, 'app/ajuda/fotos');
const CONTA = JSON.parse(fs.readFileSync(process.env.SAIDA || '/tmp/prova/conta.json', 'utf8'));
const API = 'http://127.0.0.1:' + (process.env.PORT || 3032);
const PORTA = Number(process.env.PORTA_FOTOS || 8111);
const IDIOMAS = (process.env.IDIOMAS || 'pt,en,es').split(',');
const TAMANHOS = (process.env.TAMANHOS || 'pc,cel').split(',');
const pedidas = process.argv.slice(2);
const SO_CALCULA = [/previa/, /\/estimativas\/calcular/];
const TELA = {
  pc: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.25 },
  cel: { viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const LOCAL = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' };
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };

const servidor = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const a = path.join(RAIZ, p);
  if (!fs.existsSync(a) || fs.statSync(a).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TIPO[path.extname(a)] || 'application/octet-stream' });
  res.end(fs.readFileSync(a));
});

const valor = (v) => (typeof v === 'function' ? v(CONTA) : v);
const erros = [];

async function fazer(p, passo, tam) {
  const [acao, a, b] = passo.map(valor);
  const alvo = () => p.locator(a).filter({ visible: true }).first();
  if (acao === 'clica') await alvo().click({ timeout: 6000 });
  if (acao === 'clicaTexto') await p.locator(a).filter({ hasText: b }).first().click({ timeout: 6000 });
  if (acao === 'escreve') await alvo().fill(b, { timeout: 6000 });
  if (acao === 'digita') await alvo().pressSequentially(b, { delay: 30, timeout: 9000 });
  if (acao === 'escolhe') await alvo().selectOption(typeof b === 'number' ? { index: b } : { label: await p.locator(a + ' option').filter({ hasText: b }).first().innerText() }, { timeout: 6000 });
  if (acao === 'liga') await alvo().check({ timeout: 6000 });
  if (acao === 'marca') await p.locator('[data-marcar] >> ' + a).check({ timeout: 6000 });
  if (acao === 'espera') await p.waitForTimeout(a);
  // no celular o funil mostra uma etapa por vez, e a carta mora na etapa dela
  if (acao === 'etapa' && tam === 'cel') await p.locator('.trocador [data-etapa="' + a + '"], .trocador [data-ir="' + a + '"]').first().click({ timeout: 6000 });
  if (acao !== 'espera') await p.waitForTimeout(250);
}

// o retangulo do alvo, em por cento da tela, e se ele esta mesmo a vista
function medir(seletor) {
  const e = Array.from(document.querySelectorAll(seletor)).find((x) => { const q = x.getBoundingClientRect(); return q.width > 0 && q.height > 0; });
  if (!e) return null;
  const q = e.getBoundingClientRect(); const L = innerWidth, A = innerHeight;
  // o que passa por baixo do rodape da janela nao esta a vista: a marca para nele
  const g = e.closest('.gaveta'); const pe = g && Array.from(g.querySelectorAll('.pe')).find((x) => x.getBoundingClientRect().height > 0);
  const chao = pe && !pe.contains(e) ? Math.min(A, pe.getBoundingClientRect().top - 4) : A;
  const x0 = Math.max(0, q.left), y0 = Math.max(0, q.top), x1 = Math.min(L, q.right), y1 = Math.min(chao, q.bottom);
  const mx = (x0 + x1) / 2, my = Math.min((y0 + y1) / 2, y0 + 60);
  const topo = x1 > x0 && y1 > y0 ? document.elementFromPoint(mx, my) : null;
  const aVista = !!topo && (e === topo || e.contains(topo) || topo.contains(e)) &&
    (q.bottom <= chao + 1 || y1 - y0 > 180) && q.top >= -4 && q.left >= -2;
  const pc = (v, t) => Math.round(v / t * 1000) / 10;
  return { aVista, r: [pc(x0, L), pc(y0, A), pc(x1 - x0, L), pc(y1 - y0, A)] };
}

// ★★★ O CARIMBO diz de que versao da tela cada foto saiu. A tela mudou e a foto
//   nao: a suite toda_tela_tem_guia avisa, para ninguem aprender por foto velha.
const carimbos = {};
const CARIMBO = (l) => path.join(__dirname, 'carimbo-' + l + '.json');
const telaDa = (url) => decodeURIComponent(String(url).split('?')[0]).replace(/^\//, '') + 'index.html';
const marcaDa = (arq) => require('crypto').createHash('sha1').update(fs.readFileSync(path.join(__dirname, '..', '..', arq))).digest('hex').slice(0, 12);

async function cena(cx, id, tam, lingua, saida) {
  const c = CENAS[id];
  const p = await cx.newPage();
  try {
    p.on('pageerror', (e) => erros.push(id + ' ' + tam + ' ' + lingua + ': ' + e.message));
    if (c.publica) await p.addInitScript((l) => { try { localStorage.scale_idioma_cliente = l; } catch (e) {} }, lingua);
    if (c.prende) await p.route((u) => c.prende.some((x) => x.test(u.pathname)), () => {});
    const cab = { 'access-control-allow-origin': 'http://127.0.0.1:' + PORTA, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': '*' };
    if (c.responde) await p.route((u) => c.responde[0].test(u.pathname), (r) => (r.request().method() === 'OPTIONS' ? r.fallback() : r.fulfill({ status: 200, headers: cab, contentType: 'application/json', body: JSON.stringify(c.responde[1]()) })));
    if (c.muda) await p.route((u) => c.muda[0].test(u.pathname), async (r) => {
      if (r.request().method() !== 'GET') return r.fallback();
      const u = new URL(r.request().url()); const x = await r.fetch({ url: API + u.pathname + u.search });
      await r.fulfill({ status: x.status(), headers: cab, contentType: 'application/json', body: JSON.stringify(c.muda[1](await x.json())) });
    });
    await p.goto('http://127.0.0.1:' + PORTA + valor(c.url), { waitUntil: 'load' });
    await p.waitForFunction(() => !document.querySelector('.area .esqueleto, .area .espera'), null, { timeout: 12000 }).catch(() => {});
    await p.waitForTimeout(700);
    if (c.publica && lingua !== 'pt') { await p.locator('[data-l="' + lingua + '"]').first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(500); await p.evaluate(() => scrollTo(0, 0)); }
    for (const passo of c.faz || []) await fazer(p, passo, tam);
    await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
    // um clique longe rola a tela: a foto comeca sempre do alto
    if (!(await p.evaluate(() => !!document.querySelector('.gaveta.aberta')))) await p.evaluate(() => scrollTo(0, 0));
    else await p.evaluate(() => document.querySelectorAll('.gaveta.aberta *').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }));
    await p.waitForTimeout(450);
    const cdp = await cx.newCDPSession(p);
    let n = 0; let atual = null;
    const nome = () => id + '-' + tam + (n > 1 ? '-' + n : '') + '.webp';
    const foto = async () => {
      n++; atual = nome();
      // a primeira captura de uma aba parada pode sair com o quadro velho, sem o
      // menu que acabou de abrir: ela so acorda a aba, e a que vale e a segunda
      await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 5 });
      await p.waitForTimeout(120);
      const d = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 74 });
      fs.writeFileSync(path.join(DESTINO, lingua, atual), Buffer.from(d.data, 'base64'));
    };
    fs.readdirSync(path.join(DESTINO, lingua)).filter((f) => new RegExp('^' + id + '-' + tam + '(-\\d+)?\\.webp$').test(f)).forEach((f) => fs.unlinkSync(path.join(DESTINO, lingua, f)));
    await foto();
    const alvos = {};
    for (const [nomeAlvo, sel] of Object.entries(c.alvos)) {
      const s = valor(Array.isArray(sel) ? sel[tam === 'pc' ? 0 : 1] : sel);
      let m = await p.evaluate(medir, s);
      if (!m) { erros.push(id + ' ' + tam + ' ' + lingua + ': nao achei ' + nomeAlvo + ' (' + s + ')'); continue; }
      if (!m.aVista) {
        await p.evaluate((q) => { Array.from(document.querySelectorAll(q)).find((x) => x.getBoundingClientRect().width > 0).scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); }, s);
        await p.waitForTimeout(250);
        m = await p.evaluate(medir, s);
        if (!m.aVista) erros.push(id + ' ' + tam + ' ' + lingua + ': alvo fora da vista ' + nomeAlvo);
        await foto();
      }
      alvos[nomeAlvo] = [atual.replace('.webp', '')].concat(m.r);
    }
    // a foto que nenhum alvo usou nao vai para o ar
    const usadas = Object.values(alvos).map((a) => a[0] + '.webp');
    fs.readdirSync(path.join(DESTINO, lingua)).filter((f) => new RegExp('^' + id + '-' + tam + '(-\\d+)?\\.webp$').test(f) && usadas.indexOf(f) < 0).forEach((f) => fs.unlinkSync(path.join(DESTINO, lingua, f)));
    saida[id] = saida[id] || {};
    saida[id][tam] = alvos;
    const tela = telaDa(valor(c.url));
    (carimbos[lingua] = carimbos[lingua] || {})[id + ' ' + tam] = tela + ' ' + marcaDa(tela);
  } catch (e) {
    erros.push(id + ' ' + tam + ' ' + lingua + ': ' + String(e.message).split('\n')[0]);
  } finally { await p.close().catch(() => {}); }
}

function ler(lingua) {
  const a = path.join(DESTINO, '..', 'fotos-' + lingua + '.js');
  if (!fs.existsSync(a)) return {};
  const m = fs.readFileSync(a, 'utf8').match(/=\s*(\{[\s\S]*\});/);
  return m ? JSON.parse(m[1]) : {};
}

(async () => {
  await new Promise((ok) => servidor.listen(PORTA, '127.0.0.1', ok));
  const ids = Object.keys(CENAS).filter((i) => !pedidas.length || pedidas.includes(i));
  await Promise.all(IDIOMAS.map(async (lingua) => {
    fs.mkdirSync(path.join(DESTINO, lingua), { recursive: true });
    const saida = ler(lingua);
    // o campo de data e do navegador, e segue a lingua com que ele abriu
    const nav = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--lang=' + LOCAL[lingua], '--hide-scrollbars'], env: Object.assign({}, process.env, { LANGUAGE: LOCAL[lingua].replace('-', '_') }) });
    await Promise.all(TAMANHOS.map(async (tam) => {
      const cx = await nav.newContext(Object.assign({ timezoneId: 'America/Sao_Paulo', locale: LOCAL[lingua], reducedMotion: 'reduce' }, TELA[tam]));
      await cx.addInitScript(({ C, l }) => {
        localStorage.scale_idioma = l; localStorage.scale_token = C.token;
        localStorage['scale_aviso_respondiva_' + C.usuario.id] = '1';
        if (!localStorage.scale_usuario) localStorage.scale_usuario = JSON.stringify(C.usuario);
      }, { C: CONTA, l: lingua });
      await cx.route((u) => /^api\.scale/.test(u.hostname), async (rota) => {
        const q = rota.request(); const u = new URL(q.url());
        const cab = { 'access-control-allow-origin': 'http://127.0.0.1:' + PORTA, 'access-control-allow-headers': '*', 'access-control-allow-credentials': 'true' };
        if (!['GET', 'OPTIONS', 'HEAD'].includes(q.method()) && !SO_CALCULA.some((x) => x.test(u.pathname))) return rota.fulfill({ status: 409, headers: cab, contentType: 'application/json', body: '{"ok":false,"erro":"foto"}' });
        try { const r = await rota.fetch({ url: API + u.pathname + u.search }); await rota.fulfill({ response: r, headers: Object.assign({}, r.headers(), cab) }); } catch (e) { rota.abort().catch(() => {}); }
      });
      const fila = ids.filter((i) => !CENAS[i].so || CENAS[i].so === tam);
      await Promise.all([0, 1].map(async () => { while (fila.length) await cena(cx, fila.shift(), tam, lingua, saida); }));
    }));
    await nav.close();
    const ordem = {}; Object.keys(CENAS).forEach((i) => { if (saida[i]) ordem[i] = saida[i]; });
    fs.writeFileSync(path.join(DESTINO, '..', 'fotos-' + lingua + '.js'),
      '// GERADO por qa/fotos/tirar.js. Nao se edita na mao: rode o script de novo.\n// cena > tamanho > alvo > [foto, x, y, largura, altura], em por cento da tela\nwindow.AJUDA_FOTOS = ' + JSON.stringify(ordem).replace(/("[a-z-]+":\{"(?:pc|cel)")/g, '\n$1') + ';\n');
  }));
  servidor.close();
  for (const l of Object.keys(carimbos)) {
    const velho = fs.existsSync(CARIMBO(l)) ? JSON.parse(fs.readFileSync(CARIMBO(l), 'utf8')) : {};
    const novo = Object.assign(velho, carimbos[l]);
    fs.writeFileSync(CARIMBO(l), JSON.stringify(Object.fromEntries(Object.keys(novo).sort().map((k) => [k, novo[k]])), null, 1) + '\n');
  }
  erros.forEach((e) => console.log('ERRO ' + e));
  console.log(erros.length ? erros.length + ' problemas' : 'fotos prontas');
  process.exit(erros.length ? 1 : 0);
})();

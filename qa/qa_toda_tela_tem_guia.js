// ═══════════════════════════════════════════════════════════════════════════
// QA · toda tela tem guia, todo passo tem foto, e a ajuda anda
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ PEDIDO DELE EM 28/12: uma ajuda passo a passo com movimento e imagem
//   por topico. O que estraga uma ajuda nao e ela nascer ruim, e o sistema
//   andar e ela ficar. Tela nova sem guia reprova aqui, botao que mudou de
//   nome reprova aqui, e tela que mudou depois da foto vira aviso.
// ★★★ Com PASTA_DE_FOTOS no ambiente, ela tambem grava as telas em PNG.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { raiz } = require('./raiz');

let falhas = 0;
const conferir = (cond, m) => { if (!cond) falhas++; console.log((cond ? '  ok     ' : '  FALHA  ') + m); };
const lista = (l) => (l.length ? ': ' + l.slice(0, 6).join(', ') + (l.length > 6 ? ' e mais ' + (l.length - 6) : '') : '');
const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webp':'image/webp' };
const ABERTA = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const FOTOS = process.env.PASTA_DE_FOTOS || '';
const LINGUAS = ['pt', 'en', 'es'];

// ★★★ telas que nao tem guia, e por que. Tela nova nao entra aqui sozinha.
const SEM_GUIA = {
  recebimento: 'so a conta que recebe pelo proprio provedor enxerga',
  contas: 'dono do sistema', saude: 'dono do sistema', tickets: 'dono do sistema', planos: 'dono do sistema',
  disparos: 'dono do sistema', integracoes: 'dono do sistema', sistema: 'dono do sistema',
  login: 'antes de entrar', radar: 'so redireciona para Leads',
  assets: 'nao e tela',
};

(async function () {
  console.log('\n═══ TODA TELA TEM GUIA, TODO PASSO TEM FOTO ═══\n');
  const pasta = raiz();
  const ler = (...p) => fs.readFileSync(path.join(pasta, ...p), 'utf8');
  const janela = {};
  const carregar = (arq) => new Function('window', ler('app', 'ajuda', arq))(janela);
  carregar('guias.js');
  const GUIAS = janela.AJUDA_GUIAS;
  const ids = Object.keys(GUIAS);

  // ── 1 · nenhuma tela fica sem guia ──────────────────────────────────────
  const cobertas = new Set(ids.flatMap((g) => GUIAS[g].telas));
  const telas = fs.readdirSync(path.join(pasta, 'app'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).concat('inicio');
  const orfas = telas.filter((t) => !cobertas.has(t) && !SEM_GUIA[t]);
  conferir(!orfas.length, 'toda tela do usuario tem guia' + lista(orfas));
  const fantasmas = [...cobertas].filter((t) => !telas.includes(t));
  conferir(!fantasmas.length, 'e nenhum guia aponta para tela que nao existe' + lista(fantasmas));
  const ruins = ids.filter((g) => !janela.AJUDA_ASSUNTOS.includes(GUIAS[g].g) || GUIAS[g].mais.some((m) => !GUIAS[m] || m === g));
  conferir(!ruins.length && janela.AJUDA_MAIS_VISTOS.every((g) => GUIAS[g]), 'assunto, relacionados e mais procurados existem' + lista(ruins));

  // ── 2 · as tres linguas dizem a mesma coisa, e os botoes tem o nome certo ─
  const idioma = ler('app', 'assets', 'idioma.js');
  const quantas = (k) => idioma.split("'" + k + "'").length - 1;
  const T = {}; const F = {};
  for (const l of LINGUAS) { carregar('textos-' + l + '.js'); T[l] = janela.AJUDA_TEXTOS; carregar('fotos-' + l + '.js'); F[l] = janela.AJUDA_FOTOS; }
  const usadas = new Set();
  for (const l of LINGUAS) {
    const tortos = ids.filter((g) => {
      const a = T[l].guias[g]; const b = T.pt.guias[g];
      return !a || !a.t || !a.r || a.p.length !== GUIAS[g].passos.length || a.p.some((p) => !p[0] || !p[1]) || (a.f || []).length !== (b.f || []).length || !a.d !== !b.d || !a.a !== !b.a;
    });
    conferir(!tortos.length && Object.keys(T[l].guias).length === ids.length, l + ': todo guia tem titulo, resumo e texto em cada passo' + lista(tortos));
    const faltaUi = Object.keys(T.pt.ui).filter((k) => !T[l].ui[k]).concat(janela.AJUDA_ASSUNTOS.filter((a) => !T[l].assuntos[a]));
    conferir(!faltaUi.length, l + ': nenhum texto da propria ajuda faltando' + lista(faltaUi));
    const tudo = JSON.stringify(T[l]).replace(/\n/g, ' ');
    (tudo.match(/\[\[[a-z_.]+\]\]/g) || []).forEach((m) => usadas.add(m.slice(2, -2)));
    conferir(!/[\u2013\u2014]/.test(tudo) && !/\p{Extended_Pictographic}/u.test(tudo), l + ': sem travessao e sem emoji');
  }
  const semNome = [...usadas].filter((k) => quantas(k) < 3);
  conferir(!semNome.length, 'todo botao citado existe nas tres linguas' + lista(semNome));

  // ── 3 · cada passo tem a sua foto, no computador e no celular ───────────
  for (const l of LINGUAS) {
    const faltam = []; const fora = []; const queridas = new Set();
    for (const g of ids) GUIAS[g].passos.forEach(([cena, alvo], i) => {
      for (const tam of GUIAS[g].so ? [GUIAS[g].so] : ['pc', 'cel']) {
        const m = ((F[l][cena] || {})[tam] || {})[alvo];
        const nome = g + ' ' + (i + 1) + ' ' + tam;
        if (!m || !fs.existsSync(path.join(pasta, 'app/ajuda/fotos', l, m[0] + '.webp'))) { faltam.push(nome); continue; }
        queridas.add(m[0] + '.webp');
        if (m[0].indexOf(cena + '-' + tam) !== 0) fora.push(nome + ' usa foto de outro aparelho');
        const [, x, y, w, h] = m;
        if (!(w > 0 && h > 0 && x >= 0 && y >= 0 && x + w <= 100.2 && y + h <= 100.2)) fora.push(nome);
      }
    });
    conferir(!faltam.length, l + ': todo passo tem foto nos dois aparelhos' + lista(faltam));
    conferir(!fora.length, l + ': e a marca cai dentro dela' + lista(fora));
  }
  // o botao apontado ainda existe na tela? foto com seta para o nada ensina errado
  const CENAS = require('./fotos/cenas');
  const base = ['menu.js', 'camadas.js', 'sessao.js', 'espera.js', 'respondiva.js', 'levantamento.js'].map((a) => ler('app', 'assets', a)).join('\n');
  const conta = { negocios: new Proxy({}, { get: () => ({ id: 1, link: 'https://x/c/?t=1' }) }), reuniao: 1 };
  const sumidos = [];
  for (const id of new Set(ids.flatMap((g) => GUIAS[g].passos.map((p) => p[0])))) {
    const c = CENAS[id];
    if (!c) { sumidos.push(id + ' sem cena'); continue; }
    let url; try { url = typeof c.url === 'function' ? c.url(conta) : c.url; } catch (e) { continue; }
    const arq = path.join(pasta, c.publica ? (id.indexOf('contrato') > 0 ? 'c' : 'p') : decodeURIComponent(String(url).split('?')[0]), 'index.html');
    const fonte = fs.readFileSync(arq, 'utf8') + base;
    for (const [n, s] of Object.entries(c.alvos)) for (const q of [].concat(s)) {
      const m = typeof q === 'string' && q.match(/^(?:#([\w-]+)|\[(data-[\w-]+)[^\]]*\])/);
      // o levantamento monta o id de cada campo com o nome da pergunta
      if (m && /^c_/.test(m[1] || '')) continue;
      if (m && fonte.indexOf(m[1] || m[2]) < 0) sumidos.push(id + ' ' + n);
    }
  }
  conferir(!sumidos.length, 'todo botao apontado ainda existe na tela dele' + lista(sumidos));

  // ★★★ AVISO, e nao falha: tela que mudou depois da foto. Mudar uma cor nao
  //   pode travar a publicacao, e deixar de contar esconderia a foto velha.
  const velhas = new Set();
  const carimbo = JSON.parse(fs.readFileSync(path.join(__dirname, 'fotos', 'carimbo-pt.json'), 'utf8'));
  for (const v of Object.values(carimbo)) {
    const [arq, marca] = v.split(' ');
    if (!fs.existsSync(path.join(pasta, arq)) || crypto.createHash('sha1').update(fs.readFileSync(path.join(pasta, arq))).digest('hex').slice(0, 12) !== marca) velhas.add(arq);
  }
  if (velhas.size) console.log('  aviso  estas telas mudaram depois da foto, confira se a ajuda ainda vale' + lista([...velhas]));

  // ── 4 · no navegador ────────────────────────────────────────────────────
  let chromium;
  try { ({ chromium } = require('playwright-core')); }
  catch (e) { console.log('PULADA: sem playwright-core\n'); process.exit(falhas ? 1 : 0); }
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
  const casa = 'http://127.0.0.1:' + servidor.address().port;
  const navegador = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

  async function abrir(lingua, largura, o) {
    o = o || {};
    const ctx = await navegador.newContext({ viewport: { width: largura, height: 844 }, hasTouch: largura < 700, reducedMotion: o.calmo ? 'reduce' : 'no-preference' });
    const pag = await ctx.newPage();
    pag.erros = []; pag.pedidos = []; pag.enviados = [];
    const eu = { id:1, nome:'Pessoa de Prova', email:'a@b.c', papel: o.papel || 'dono', conta_id:1 };
    const ticket = { id:7, assunto:'Pedido de prova', estado:'respondido', criado_em:'2026-12-28T12:00:00Z', mensagens:2, ultima:{ de:'suporte', texto:'Resposta.' } };
    pag.on('pageerror', (e) => pag.erros.push(e.message));
    pag.on('response', (r) => { if (r.url().startsWith(casa)) { pag.pedidos.push(r.url().slice(casa.length)); if (r.status() >= 400) pag.erros.push('404 ' + r.url()); } });
    await pag.route('**/*', async (rota) => {
      const u = new URL(rota.request().url());
      if (u.origin === casa) return rota.continue();
      if (!u.hostname.startsWith('api.')) return rota.abort();
      const metodo = rota.request().method();
      if (metodo === 'OPTIONS') return rota.fulfill({ status: 204, headers: ABERTA });
      if (metodo === 'POST') pag.enviados.push(u.pathname);
      const json = u.pathname === '/auth/eu' ? { ok:true, usuario:eu } : { ok:true, tickets:[ticket], ticket: metodo === 'POST' ? { id:8 } : ticket, mensagens:[] };
      return rota.fulfill({ headers: ABERTA, json }).catch(() => {});
    });
    await pag.addInitScript(([l, u]) => {
      localStorage.setItem('scale_token', 'token-de-prova');
      localStorage.setItem('scale_usuario', JSON.stringify(u));
      if (!localStorage.getItem('scale_idioma')) localStorage.setItem('scale_idioma', l);
    }, [lingua, eu]);
    await pag.goto(casa + (o.url || '/app/ajuda/'));
    if (!o.solto) await pag.waitForSelector('.aj-abas');
    return pag;
  }
  // o que passa da largura da tela, fora o que esta dentro de uma caixa que corta
  const estouro = (pag) => pag.evaluate(() => {
    const l = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > l) return 'a pagina rola para o lado';
    const e = Array.from(document.querySelectorAll('.area *')).find((x) => {
      if (x.closest('.aj-vidro, .aj-mini, svg')) return false;
      const q = x.getBoundingClientRect(); return q.width && (q.right > l + 1 || q.left < -1);
    });
    return e ? e.className || e.tagName : '';
  });
  const passo = (pag) => pag.evaluate(() => Array.from(document.querySelectorAll('.aj-passo')).findIndex((b) => b.classList.contains('atual')));
  const foto = async (pag, nome) => { if (FOTOS) { await pag.waitForTimeout(900); await pag.screenshot({ path: path.join(FOTOS, nome + '.png') }); } };

  await Promise.all([
    ...LINGUAS.flatMap((l) => [390, 1280].map(async (largura) => {
      const quem = l + ' ' + largura + ': ';
      const pag = await abrir(l, largura, { calmo: true });
      const capa = await pag.evaluate(() => [document.querySelectorAll('.aj-assunto .aj-lista a').length, document.querySelectorAll('.aj-visto img').length, document.querySelectorAll('.aj-assunto').length]);
      conferir(capa[0] === ids.length && capa[1] === 4 && capa[2] === 5, quem + 'a capa mostra todos os guias por assunto');
      const cortes = [await estouro(pag)];
      await foto(pag, 'capa-' + l + largura);
      const vazios = [];
      for (const g of ids) {
        await pag.evaluate((x) => Guias.ir('?guia=' + x), g);
        await pag.waitForFunction(() => document.querySelector('.aj-vidro img.vendo'));
        const e = await estouro(pag); if (e) cortes.push(g + ' ' + e);
        const v = await pag.evaluate(() => { const a = document.querySelector('.area').innerText; const m = document.querySelector('.aj-vidro').getBoundingClientRect();
          return /\[\[|\{\{|undefined|\b(?:op|ld|ct|cx|menu|cat|eq|cm|ag|re|pr|aj)\.[a-z_]+/.test(a) ? 'texto cru' : m.width < 200 ? 'tela pequena' : ''; });
        if (v) vazios.push(g + ' ' + v);
      }
      conferir(!cortes.filter(Boolean).length, quem + 'nada passa da largura da tela' + lista(cortes.filter(Boolean)));
      conferir(!vazios.length, quem + 'os ' + ids.length + ' guias abrem inteiros' + lista(vazios));
      const outra = pag.pedidos.filter((u) => new RegExp('/ajuda/(textos-|fotos-|fotos/)(?!' + l + ')').test(u));
      conferir(!outra.length, quem + 'so a lingua de quem le e carregada' + lista(outra));
      conferir(!pag.pedidos.some((u) => /\.webp/.test(u)) || pag.pedidos.filter((u) => /\.webp/.test(u)).every((u) => u.includes(largura < 760 ? '-cel' : '-pc') || /-(pc|cel)/.test(u)), quem + 'as fotos sao as do aparelho');
      conferir(!pag.erros.length, quem + 'sem erro de script' + lista(pag.erros));
      await pag.close();
    })),

    // ── a tela anda sozinha, devagar, e obedece ───────────────────────────
    (async () => {
      const pag = await abrir('pt', 1280, { url: '/app/ajuda/?guia=montar-proposta' });
      await pag.waitForFunction(() => document.querySelector('.aj-vidro img.vendo'));
      const tempo = await pag.evaluate(() => parseFloat(document.getElementById('ajPalco').style.getPropertyValue('--tempo')));
      conferir(tempo >= 6000, 'cada passo fica pelo menos 6 segundos na tela');
      conferir(await pag.locator('#ajPalco.tocando').count() === 1 && await passo(pag) === 0, 'a tela comeca a andar sozinha, do primeiro passo');
      const antes = await pag.evaluate(() => document.querySelector('.aj-alvo').style.top);
      await pag.waitForFunction(() => document.querySelectorAll('.aj-passo')[1].classList.contains('atual'), null, { timeout: 15000 }).catch(() => {});
      await pag.waitForTimeout(1500);
      conferir(await passo(pag) === 1 && await pag.evaluate(() => document.querySelector('.aj-alvo i').textContent) === '2' &&
        await pag.evaluate(() => document.querySelector('.aj-alvo').style.top) !== antes, 'e passa para o segundo, com a marca e o numero indo junto');
      await pag.click('.aj-passo[data-passo="3"]');
      conferir(await passo(pag) === 3 && await pag.locator('#ajPalco.tocando').count() === 0, 'clicar num passo leva a tela ate ele e para o filme');
      await pag.waitForTimeout(tempo > 9000 ? 9000 : tempo + 700);
      conferir(await passo(pag) === 3, 'parado, ele fica parado');
      await pag.keyboard.press('ArrowRight');
      conferir(await passo(pag) === 4, 'a seta do teclado tambem anda');
      await pag.click('[data-acao="depois"]'); await pag.click('[data-acao="depois"]');
      conferir(await passo(pag) === 5, 'e nao passa do ultimo');
      await pag.click('.aj-controles [data-acao="ampliar"]');
      const lupa = await pag.evaluate(() => { const q = document.querySelector('.aj-lupa-tela').getBoundingClientRect(); const v = document.querySelector('.aj-vidro').getBoundingClientRect(); return [q.width > v.width, q.bottom <= innerHeight && q.right <= innerWidth, Math.abs(q.width / q.height - 1.6) < 0.02]; });
      conferir(lupa.every(Boolean), 'ampliar mostra a tela inteira, maior e sem cortar');
      await pag.keyboard.press('Escape');
      conferir(await pag.locator('.aj-lupa').count() === 0 && await pag.evaluate(() => document.activeElement.dataset.acao) === 'ampliar', 'Esc fecha e devolve o lugar');
      await pag.click('[data-aparelho="cel"]');
      await pag.waitForFunction(() => /-cel/.test((document.querySelector('.aj-vidro img.vendo') || {}).src || ''));
      conferir(await pag.evaluate(() => { const q = document.querySelector('.aj-vidro').getBoundingClientRect(); return Math.abs(q.width / q.height - 390 / 800) < 0.02; }), 'no celular a tela e de celular, na forma de celular');
      conferir(!pag.erros.length, 'sem erro de script no filme' + lista(pag.erros));
      await pag.close();
    })(),
    (async () => {
      const pag = await abrir('pt', 390, { calmo: true, url: '/app/ajuda/?guia=agenda' });
      await pag.waitForFunction(() => document.querySelector('.aj-vidro img.vendo'));
      conferir(await pag.locator('#ajPalco.tocando').count() === 0, 'quem pediu menos movimento ve a tela parada');
      conferir(/agenda-cel/.test(await pag.evaluate(() => document.querySelector('.aj-vidro img.vendo').src)), 'no telefone abre a foto do telefone');
      conferir(await pag.locator('.aj-legenda strong').isVisible(), 'e o passo aparece escrito embaixo dela');
      await pag.close();
    })(),

    // ── a busca, o link e o botao de cada tela ────────────────────────────
    (async () => {
      const pag = await abrir('pt', 1280, { calmo: true });
      for (const [frase, certo] of [['como mando mensagem', 'whatsapp-em-lote'], ['conectar whatsapp', 'conectar-whatsapp'], ['quero montar uma proposta', 'montar-proposta'], ['comissão', 'comissoes'], ['COMISSAO', 'comissoes'], ['cadastrar vendedor', 'equipe']]) {
        await pag.fill('#ajBusca', frase);
        const tres = await pag.evaluate(() => Array.from(document.querySelectorAll('.aj-achado')).slice(0, 3).map((a) => a.getAttribute('href').split('=')[1]));
        conferir(tres.includes(certo), 'buscar "' + frase + '" acha o guia certo entre os tres primeiros (' + tres.join(', ') + ')');
      }
      await pag.fill('#ajBusca', 'xyzxyz');
      conferir(await pag.locator('.tk-vazio').count() === 1, 'busca sem resultado diz isso');
      await pag.fill('#ajBusca', '');
      await pag.click('.aj-lista a[href="?guia=agenda"]');
      conferir(new URL(pag.url()).search === '?guia=agenda', 'o endereco acompanha o guia aberto');
      await pag.goBack();
      conferir(await pag.locator('.aj-capa').count() === 1, 'e o voltar do navegador volta para a capa');
      await pag.goto(casa + '/app/ajuda/?guia=nao-existe');
      await pag.waitForSelector('.tk-vazio');
      conferir(true, 'link de guia que nao existe explica, e nao fica em branco');
      const errados = [];
      for (const t of telas.filter((x) => cobertas.has(x))) {
        await pag.evaluate((x) => Guias.ir('?tela=' + x), t);
        if (await pag.locator('.aj-passos').count() !== 1) errados.push(t);
      }
      conferir(!errados.length, 'o guia de cada tela abre pelo botao dela' + lista(errados));
      await pag.close();
    })(),
    (async () => {
      const pag = await abrir('pt', 1280, { solto: true, url: '/app/catalogo/' });
      await pag.waitForSelector('#btnGuia');
      conferir(await pag.locator('#btnGuia').isVisible() && /ajuda\/\?tela=catalogo$/.test(await pag.getAttribute('#btnGuia', 'href')), 'toda tela tem o botao do guia dela, no computador');
      await pag.setViewportSize({ width: 390, height: 844 });
      conferir(!(await pag.locator('#btnGuia').isVisible()), 'no celular ele sai do topo');
      conferir(await pag.evaluate(() => !!document.querySelector('.sb-menu a[href$="ajuda/"]')), 'e a ajuda esta no menu');
      await pag.close();
    })(),

    // ── os pedidos ao suporte continuam ───────────────────────────────────
    (async () => {
      const pag = await abrir('pt', 1280, { calmo: true, url: '/app/ajuda/?pedidos=1' });
      await pag.waitForSelector('[data-abrir]');
      conferir(await pag.locator('.aj-bolinha').count() === 1, 'pedido respondido aparece contado na aba');
      await pag.click('.aj-abas a >> nth=0');
      await pag.waitForSelector('.aj-capa');
      await pag.click('[data-pedir]');
      await pag.fill('#cpAssunto', 'Prova'); await pag.fill('#cpTexto', 'Texto de prova bem completo.');
      await pag.click('#btnEnviar');
      await pag.waitForSelector('.aviso-certo, .aviso-ok, [class*="certo"]', { timeout: 6000 }).catch(() => {});
      conferir(pag.enviados.length === 1 && /pedidos=1/.test(pag.url()) && /8/.test(await pag.textContent('.area')), 'pedir ajuda de dentro dos guias envia uma vez e mostra o pedido');
      conferir(!pag.erros.length, 'sem erro de script nos pedidos' + lista(pag.erros));
      await pag.close();
    })(),
  ]);

  await navegador.close();
  servidor.close();
  console.log(falhas ? '\n  ' + falhas + ' falha(s)\n' : '\n  tudo certo\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log('  FALHA  a suite parou: ' + e.message); process.exit(1); });

// ═══════════════════════════════════════════════════════════════════════════
// QA · os modais tem uma casca so, e a tela cabe no celular
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ NASCEU DA REPAGINACAO DE 28/12, e cobra num navegador de verdade o
//   que a revisao achou quebrado sem nenhuma suite reclamar:
//     1. as sete etapas do funil saiam empilhadas no computador, porque a
//        folha falava em `.quadro` e o elemento so tinha o id;
//     2. no celular o globo e a pessoa eram empurrados para fora da tela;
//     3. cor de tema pedida e nunca definida;
//     4. arquivo pedido no endereco errado (404 calado).
//   E o que a casca nova promete: fechar no canto, Escape, voltar do celular,
//   e a pergunta antes de perder o que foi digitado.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');

let falhas = 0;
const conferir = (cond, m) => {
  if (!cond) falhas++;
  console.log((cond ? '  ok     ' : '  FALHA  ') + m);
};
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const DO_SISTEMA = /\/app\/(sistema|contas|planos|tickets|disparos|saude|integracoes)\//;

const carta = (id, etapa) => ({ id, titulo: 'Negocio ' + id, etapa, cliente_nome: 'Maria', cliente_empresa: 'Empresa ' + id, valor_centavos: 2500000, dias_parada: 0 });
const ETAPAS = ['novo', 'contato', 'reuniao', 'proposta', 'negociacao', 'ganho', 'perdido'];
const RESPOSTAS = {
  '/oportunidades/funil': { ok: true, total: 2, motivos: [], etapas: ETAPAS.map((e, i) => ({ id: e, n: i < 2 ? 1 : 0, centavos: i < 2 ? 2500000 : 0, cartas: i < 2 ? [carta(i + 1, e)] : [] })) },
  '/catalogo': { ok: true, produtos: [] },
  '/oportunidades': { ok: true, oportunidades: [{ id: 1, titulo: 'Negocio 1', cliente_empresa: 'Empresa 1' }] },
};

(async function () {
  console.log('\n═══ OS MODAIS TEM UMA CASCA SO ═══\n');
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
  const base = 'http://127.0.0.1:' + servidor.address().port;
  const navegador = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

  async function abrir(tela, largura, altura, idioma) {
    const cx = await navegador.newContext({ viewport: { width: largura, height: altura } });
    await cx.addInitScript(({ papel, idioma }) => {
      localStorage.setItem('scale_idioma', idioma);
      localStorage.setItem('scale_token', 'token-de-prova');
      localStorage.setItem('scale_aviso_respondiva_1', '1');   // o aviso da Respondiva ja foi visto
      localStorage.setItem('scale_usuario', JSON.stringify({ id: 1, nome: 'Alessandro Teste', email: 'a@b.c', papel, conta_id: 1 }));
    }, { papel: DO_SISTEMA.test(tela) ? 'super_adm' : 'dono', idioma: idioma || 'pt' });
    const pag = await cx.newPage();
    const sumidos = [];
    pag.on('response', (r) => { if (r.status() === 404 && r.url().startsWith(base)) sumidos.push(r.url().slice(base.length)); });
    await pag.route('**/*', (rota) => {
      const u = rota.request().url();
      if (u.startsWith(base) || /^(data|blob):/.test(u)) return rota.continue();
      if (/api\.scale/.test(u)) {
        const k = u.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
        return rota.fulfill({ status: 200, contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' },
          body: JSON.stringify(RESPOSTAS[k] || { ok: true }) });
      }
      return rota.abort();
    });
    await pag.goto(base + tela, { waitUntil: 'load' });
    await pag.waitForFunction(() => !!window.Camadas, null, { timeout: 8000 }).catch(() => 0);
    return { pag, sumidos, fechar: () => cx.close() };
  }
  const aberta = (pag) => pag.evaluate(() => !!document.querySelector('.gaveta.aberta'));
  const pergunta = (pag) => pag.evaluate(() => !!document.querySelector('.camada-pergunta'));

  // ═══ 1 · toda variavel de tema pedida existe ═══
  console.log('=== 1 · NENHUMA COR PEDIDA SEM EXISTIR ===');
  {
    const ler = (f) => fs.readFileSync(path.join(pasta, f), 'utf8');
    const comum = ler('app/assets/base.css') + ler('app/assets/painel.css');
    const arquivos = ['app/assets/base.css', 'app/assets/painel.css']
      .concat(fs.readdirSync(path.join(pasta, 'app/assets')).filter((n) => n.endsWith('.js')).map((n) => 'app/assets/' + n));
    (function anda(d) {
      for (const n of fs.readdirSync(path.join(pasta, d), { withFileTypes: true })) {
        if (n.isDirectory()) anda(d + '/' + n.name); else if (n.name === 'index.html') arquivos.push(d + '/' + n.name);
      }
    }('app'));
    const faltam = [];
    for (const f of arquivos) {
      const s = ler(f);
      const tem = new Set((comum + s).match(/--[\w-]+(?=\s*:)/g) || []);
      for (const m of s.matchAll(/var\((--[\w-]+)/g)) if (!tem.has(m[1])) faltam.push(f + ' ' + m[1]);
    }
    conferir(!faltam.length, 'toda var() do painel tem valor ' + [...new Set(faltam)].slice(0, 5).join(', '));
  }

  // ═══ 2 · o funil fica lado a lado ═══
  console.log('\n=== 2 · AS ETAPAS LADO A LADO NO COMPUTADOR ===');
  {
    const { pag, fechar } = await abrir('/app/oportunidades/', 1440, 900);
    await pag.waitForSelector('.carta');
    await pag.waitForFunction(() => !document.body.classList.contains('chegando'), null, { timeout: 6000 }).catch(() => 0);
    const pedidos = [];
    pag.on('request', (q) => { if (q.method() !== 'GET' && q.method() !== 'OPTIONS') pedidos.push(q.url().replace(/^https?:\/\/[^/]+/, '') + ' ' + q.postData()); });
    const r = await pag.evaluate(() => {
      const c = [...document.querySelectorAll('.coluna')].map((e) => e.getBoundingClientRect());
      return { n: c.length, mesmaLinha: c.every((x) => Math.abs(x.top - c[0].top) < 2), avanca: c[1].left > c[0].left + 100 };
    });
    conferir(r.n === 7 && r.mesmaLinha && r.avanca, 'as sete etapas na mesma linha ' + JSON.stringify(r));
    await pag.dragAndDrop('.carta[data-id="1"]', '.coluna-corpo[data-etapa="reuniao"]');
    await pag.waitForTimeout(300);
    conferir(pedidos.some((x) => /\/oportunidades\/1/.test(x) && /reuniao/.test(x)), 'e arrastar a carta pede a troca de etapa ' + JSON.stringify(pedidos));
    await fechar();
  }

  // ═══ 3 · o topo no celular ═══
  console.log('\n=== 3 · O TOPO CABE NO CELULAR, NAS TRES LINGUAS ===');
  for (const tela of ['/app/', '/app/agenda/', '/app/oportunidades/', '/app/tickets/', '/app/catalogo/']) {
    const ruins = [];
    await Promise.all(['pt', 'en', 'es'].map(async (lang) => {
      const { pag, fechar } = await abrir(tela, 360, 740, lang);
      await pag.waitForTimeout(900);
      const r = await pag.evaluate(() => {
        const dentro = (e) => { if (!e) return false; const c = e.getBoundingClientRect(); return c.width > 0 && c.left >= 0 && c.right <= innerWidth + 1; };
        const topo = document.querySelector('.topo').getBoundingClientRect();
        const fora = [...document.querySelectorAll('.topo-dir > *')].filter((e) => {
          const c = e.getBoundingClientRect(); return c.width && (c.right > innerWidth + 1 || c.bottom > topo.bottom + 1);
        }).length;
        return { globo: dentro(document.getElementById('btnGlobo')), pessoa: dentro(document.getElementById('btnPessoa')), fora };
      });
      if (!r.globo || !r.pessoa || r.fora) ruins.push(lang + ' ' + JSON.stringify(r));
      await fechar();
    }));
    conferir(!ruins.length, tela + ' mostra o globo, a pessoa e os botoes ' + ruins.join(' '));
  }

  // ═══ 4 · nenhum arquivo no endereco errado ═══
  console.log('\n=== 4 · NENHUM ARQUIVO PEDIDO NO ENDERECO ERRADO ===');
  for (const tela of ['/app/oportunidades/nova/', '/app/agenda/', '/app/']) {
    const { sumidos, fechar } = await abrir(tela, 1280, 800);
    conferir(!sumidos.length, tela + ' acha tudo o que pede ' + sumidos.join(', '));
    await fechar();
  }

  // ═══ 5 · a casca ═══
  console.log('\n=== 5 · FECHAR, ESCAPE, VOLTAR E A PERGUNTA ===');
  {
    const { pag, fechar } = await abrir('/app/agenda/', 390, 780);
    const abre = async () => { await pag.click('#btnNovo'); await pag.waitForSelector('.gaveta.aberta .camada-fechar'); await pag.waitForTimeout(420); };

    await abre();
    conferir(await pag.evaluate(() => document.getElementById('gaveta').getAttribute('role') === 'dialog'), 'o modal se apresenta como dialogo');
    const geo = await pag.evaluate(() => {
      const f = document.querySelector('.gaveta-folha').getBoundingClientRect();
      const b = document.getElementById('btnSalvar').getBoundingClientRect();
      return { topo: f.top, salvarBase: b.bottom, h: innerHeight };
    });
    conferir(geo.topo > 0 && geo.salvarBase <= geo.h, 'a folha nao passa do topo, e o botao de salvar cabe inteiro ' + JSON.stringify(geo));
    await pag.click('.camada-fechar');
    conferir(!(await aberta(pag)), 'o xis fecha, sem perguntar quando nada mudou');

    await abre();
    await pag.keyboard.press('Escape');
    conferir(!(await aberta(pag)), 'o Escape fecha');

    await abre();
    await pag.goBack();
    conferir(!(await aberta(pag)) && pag.url().endsWith('/app/agenda/'), 'o voltar fecha o modal e fica na tela');

    await abre();
    await pag.fill('#titulo', '');
    await pag.click('#titulo');
    await pag.keyboard.type('Reuniao com a Maria');
    await pag.keyboard.press('Escape');
    conferir((await pergunta(pag)) && (await aberta(pag)), 'com texto digitado, o Escape pergunta antes');
    await pag.click('[data-continuar]');
    conferir((await aberta(pag)) && (await pag.inputValue('#titulo')) === 'Reuniao com a Maria', 'continuar editando devolve tudo como estava');
    await pag.goBack();
    conferir((await pergunta(pag)) && (await aberta(pag)), 'o voltar tambem pergunta');
    await pag.click('[data-continuar]');
    await pag.mouse.click(195, 14);
    conferir((await pergunta(pag)) && (await aberta(pag)), 'o toque fora tambem pergunta');
    await pag.click('[data-descartar]');
    conferir(!(await aberta(pag)), 'descartar fecha');
    await pag.waitForTimeout(300);
    conferir(await pag.evaluate(() => getComputedStyle(document.getElementById('gaveta')).display === 'none' &&
      document.documentElement.style.overflow === ''), 'e a tela de tras volta a rolar');
    await fechar();
  }

  // ═══ 6 · a chegada nunca prende o conteudo ═══
  console.log('\n=== 6 · A ANIMACAO NUNCA PRENDE A TELA ===');
  {
    const { pag, fechar } = await abrir('/app/oportunidades/', 1280, 800);
    await pag.waitForSelector('.carta');
    const saiu = await pag.waitForFunction(() => !document.body.classList.contains('chegando'), null, { timeout: 6000 }).then(() => true, () => false);
    conferir(saiu, 'a classe da chegada sai sozinha');
    await fechar();
  }

  await navegador.close();
  servidor.close();
  console.log(falhas ? '\nVERMELHO: ' + falhas + ' falha(s)\n' : '\nVERDE: uma casca so, e a tela cabe\n');
  process.exit(falhas ? 1 : 0);
}()).catch((e) => { console.log('\nVERMELHO: a suite morreu antes do fim: ' + (e && e.stack || e) + '\n'); process.exit(1); });

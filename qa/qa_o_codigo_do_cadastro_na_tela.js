// ═══════════════════════════════════════════════════════════════════════════
// QA · o codigo do cadastro e o aviso da senha cancelada, na tela (leva 135)
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★ O servidor e trocado por respostas; o que se mede e o que a pessoa ve, o
//   que sai para o servidor e em que tela ela termina.
'use strict';
const fs = require('fs'), path = require('path');
const { raiz } = require('./raiz');
let falhas = 0;
const igual = (m, tem, quer) => {
  const ok = JSON.stringify(tem) === JSON.stringify(quer);
  if (!ok) falhas++;
  console.log((ok ? '  ok     ' : '  FALHA  ') + m + (ok ? '' : ': veio ' + JSON.stringify(tem) + ', esperado ' + JSON.stringify(quer)));
};
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const SITE = 'https://liderscale.com', FOTOS = process.env.QA_FOTOS;

(async () => {
  console.log('\n═══ O CODIGO DO CADASTRO NA TELA ═══\n');
  const { chromium } = require('playwright-core');
  const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!exe) { console.log('PULADA: sem navegador instalado\n'); process.exit(0); }
  const nav = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });

  async function abrir(responder, { idioma = 'pt', largura = 1280 } = {}) {
    const ctx = await nav.newContext({ viewport: { width: largura, height: 900 }, reducedMotion: 'reduce' });
    await ctx.addInitScript((i) => localStorage.setItem('scale_idioma', i), idioma);
    const pg = await ctx.newPage(), enviados = [], erros = [];
    pg.setDefaultTimeout(8000); pg.on('pageerror', (e) => erros.push(e.message));
    await ctx.route('**/*', async (rota) => {
      const p = rota.request(), u = new URL(p.url());
      if (/lidercommerce/.test(u.host)) {
        const headers = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': '*' };
        if (p.method() === 'OPTIONS') return rota.fulfill({ status: 204, headers });
        enviados.push({ rota: u.pathname, corpo: p.postDataJSON() });
        const [status, corpo] = responder(u.pathname, p.postDataJSON(), enviados.length);
        return rota.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(corpo) });
      }
      if (u.origin !== SITE) return rota.abort();
      if (/^\/app\/(completar\/)?(index\.html)?$/.test(u.pathname)) return rota.fulfill({ contentType: 'text/html', body: 'painel' });
      let a = path.join(raiz(), decodeURIComponent(u.pathname)); if (a.endsWith(path.sep)) a += 'index.html';
      return fs.existsSync(a) && fs.statSync(a).isFile() ? rota.fulfill({ contentType: TIPOS[path.extname(a)] || 'text/plain', body: fs.readFileSync(a) }) : rota.fulfill({ status: 404, body: '' });
    });
    await pg.goto(SITE + '/app/login/');
    const visiveis = () => pg.$$eval('[id^=caixa]', (l) => l.filter((x) => x.offsetParent).map((x) => x.id));
    return { ctx, pg, enviados, erros, visiveis };
  }
  const preencher = async (pg, email) => {
    await pg.click('#linkCriar');
    for (const [k, v] of Object.entries({ cadNome: 'Ana', cadEmpresa: 'Loja', cadEmail: email, cadTelefone: '31988887777', cadSenha: 'Senha#2026' })) await pg.fill('#' + k, v);
    await pg.check('#cadTermos'); await pg.click('#btnCriar');
  };
  const PEDE = [200, { ok: true, confirmar_email: true, minutos: 15 }];
  const ENTRA = [200, { ok: true, token: 'x', usuario: { nome: 'Ana', papel: 'dono' } }];
  const RECUSA = [400, { ok: false, codigo_recusado: true, erro: 'O código não confere ou já venceu.' }];
  const porCodigo = (r, c) => (!c.codigo ? PEDE : c.codigo === '123456' ? ENTRA : RECUSA);

  { // 1 · o caminho inteiro
    const { ctx, pg, enviados, erros, visiveis } = await abrir(porCodigo);
    await preencher(pg, 'ana@prova.local');
    await pg.waitForSelector('#caixaConfirmar', { state: 'visible' });
    igual('so a caixa do codigo aparece', await visiveis(), ['caixaConfirmar']);
    igual('diz para onde o codigo foi', await pg.textContent('#confPara'), 'ana@prova.local');
    igual('ninguem entrou ainda', await pg.evaluate(() => !!Sessao.token()), false);
    await pg.fill('#confCodigo', '12'); await pg.click('#btnConfirmar');
    igual('codigo curto nem sai da tela', [enviados.length, !!(await pg.textContent('#erroConf')).trim()], [1, true]);
    await pg.fill('#confCodigo', '000000'); await pg.click('#btnConfirmar');
    await pg.waitForFunction(() => /confere/.test(document.getElementById('erroConf').textContent));
    igual('codigo errado: erro em vermelho e o botao volta', [await pg.$$eval('#erroConf .aviso-erro', (x) => x.length), await pg.isEnabled('#btnConfirmar')], [1, true]);
    await pg.click('#linkReenviar'); await pg.waitForFunction(() => /novo/.test(document.getElementById('avisoConf').textContent));
    igual('enviar de novo limpa o erro e pede sem codigo', [(await pg.textContent('#erroConf')).trim(), enviados[2].corpo.codigo === undefined], ['', true]);
    await pg.click('#linkVoltarDaConf');
    igual('corrigir o e-mail volta ao formulario preenchido', [await visiveis(), await pg.inputValue('#cadNome')], [['caixaCriar'], 'Ana']);
    await pg.fill('#cadEmail', 'ana2@prova.local'); await pg.click('#btnCriar');
    await pg.waitForFunction(() => document.getElementById('confPara').textContent === 'ana2@prova.local');
    await pg.fill('#confCodigo', '123 456'); await pg.press('#confCodigo', 'Enter');
    await pg.waitForURL(/\/app\/\?bemvindo=1/);
    const u = enviados[enviados.length - 1].corpo;
    igual('o codigo vai com os mesmos dados', [u.codigo, u.email, u.nome, u.senha, u.aceite_termos], ['123456', 'ana2@prova.local', 'Ana', 'Senha#2026', true]);
    igual('sem erro de script', erros.filter((e) => !/google/i.test(e)), []);
    await ctx.close();
  }
  { // 2 · servidor sem envio de e-mail: responde com a sessao, e a tela segue
    const { ctx, pg } = await abrir(() => ENTRA);
    await preencher(pg, 'ana@prova.local'); await pg.waitForURL(/\/app\/\?bemvindo=1/);
    igual('sem codigo pedido, entra direto', true, true);
    await ctx.close();
  }
  const doGoogle = (mais) => () => [200, Object.assign({ ok: true, token: 'x', completar: false, usuario: { nome: 'Ana', papel: 'closer' }, conta: { nome: '<b>Loja</b> do Outro' } }, mais)];
  { // 3 · o Google num acesso que outra pessoa criou
    const { ctx, pg, visiveis } = await abrir(doGoogle({ senha_cancelada: true }));
    await pg.evaluate(() => entrarComGoogle({ credential: 'c' }));
    await pg.waitForSelector('#caixaPosse', { state: 'visible' });
    igual('avisa antes de entrar, com o nome da empresa como texto', [await visiveis(), (await pg.textContent('#posseEmpresa')).includes('<b>Loja</b> do Outro')], [['caixaPosse'], true]);
    await pg.click('#btnPosse'); await pg.waitForURL(/\/app\/$/);
    await ctx.close();
    const n = await abrir(doGoogle({ senha_cancelada: false }));
    await n.pg.evaluate(() => entrarComGoogle({ credential: 'c' })); await n.pg.waitForURL(/\/app\/$/);
    igual('sem senha cancelada, entra direto', true, true);
    await n.ctx.close();
  }
  { // 4 · o mesmo aviso depois da segunda etapa
    const { ctx, pg } = await abrir((r) => (r === '/auth/google' ? [200, { ok: true, segundo_passo: true, desafio: 'd', senha_cancelada: true }] : ENTRA));
    await pg.evaluate(() => entrarComGoogle({ credential: 'c' }));
    await pg.fill('#segCodigo', '123456'); await pg.click('#btnSegundo');
    await pg.waitForSelector('#caixaPosse', { state: 'visible' });
    igual('com duas etapas o aviso tambem aparece', (await pg.textContent('#posseEmpresa')), '');
    await ctx.close();
  }
  // 5 · as tres linguas, no celular e no computador
  const longo = 'um-endereco-de-email-bem-comprido-mesmo-para-testar@empresa-com-nome-longo.com.br';
  for (const idioma of ['pt', 'en', 'es']) for (const largura of [320, 1280]) {
    const { ctx, pg } = await abrir(porCodigo, { idioma, largura });
    await preencher(pg, longo); await pg.waitForSelector('#caixaConfirmar', { state: 'visible' });
    const medir = (id) => pg.evaluate((c) => { const x = document.getElementById(c); return { sobra: document.documentElement.scrollWidth > innerWidth || x.scrollWidth > x.clientWidth, cru: /lg\.\w/.test(x.textContent), t: x.innerText }; }, id);
    const a = await medir('caixaConfirmar');
    if (FOTOS) await pg.screenshot({ path: path.join(FOTOS, 'codigo-' + idioma + '-' + largura + '.png') });
    await pg.evaluate(() => seguir('/app/', true, 'Empresa de Nome Comprido Comercio e Representacoes'));
    const b = await medir('caixaPosse');
    if (FOTOS) await pg.screenshot({ path: path.join(FOTOS, 'posse-' + idioma + '-' + largura + '.png') });
    const certo = { pt: /Confirme[^]*Corrigir/, en: /Confirm your[^]*Fix the/, es: /Confirma tu[^]*Corregir/ }[idioma].test(a.t);
    igual(idioma + ' em ' + largura + ': traduzido e sem estourar', [certo, a.sobra, a.cru, b.sobra, b.cru, /—|–/.test(a.t + b.t)], [true, false, false, false, false, false]);
    await ctx.close();
  }
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\ntudo certo\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log('  FALHA  ' + e.stack); process.exit(1); });

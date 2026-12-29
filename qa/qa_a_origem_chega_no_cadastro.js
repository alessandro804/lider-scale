// ═══════════════════════════════════════════════════════════════════════════
// QA · a origem atravessa o site e chega no cadastro
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ O CAMINHO E O DE VERDADE: a pessoa cai numa pagina publica com a marca
//   do anuncio, anda pelo site e cria a conta. O que se mede e o corpo que sai
//   para o servidor, pelas duas portas. O servidor e trocado por uma resposta.
'use strict';
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');

let falhas = 0;
const igual = (m, tem, quer) => {
  const ok = JSON.stringify(tem) === JSON.stringify(quer);
  if (!ok) falhas++;
  console.log((ok ? '  ok     ' : '  FALHA  ') + m + (ok ? '' : ': veio ' + JSON.stringify(tem) + ', esperado ' + JSON.stringify(quer)));
};
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const pasta = raiz(), SITE = 'https://liderscale.com', DIA = 86400000;

function paginas(dir = '') {
  return fs.readdirSync(path.join(pasta, dir), { withFileTypes: true }).flatMap((d) => {
    if (d.name === 'node_modules' || d.name.startsWith('.')) return [];
    const r = path.posix.join(dir, d.name);
    return d.isDirectory() ? paginas(r) : d.name.endsWith('.html') ? [r] : [];
  });
}

(async function () {
  console.log('\n═══ A ORIGEM CHEGA NO CADASTRO ═══\n');

  // 1 · quem carrega: toda pagina publica, antes de qualquer outro script, e o login
  const ler = (p) => fs.readFileSync(path.join(pasta, p), 'utf8');
  const publicas = paginas().filter((p) => !/^(app|p|c)\//.test(p) && p !== '404.html');
  const primeiro = (p) => /^<script src="\/assets\/origem\.js\?/.test(ler(p).slice(ler(p).indexOf('<script')));
  igual(publicas.length + ' paginas publicas com a origem como primeiro script', publicas.length > 30 ? publicas.filter((p) => !primeiro(p)) : 'poucas paginas', []);
  igual('proposta e contrato do cliente sem a origem', paginas().filter((p) => /^(p|c)\//.test(p) && /origem\.js/.test(ler(p))), []);

  const { chromium } = require('playwright-core');
  const chrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!chrome) { console.log('PULADA: sem navegador instalado\n'); process.exit(falhas ? 1 : 0); }
  const nav = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });

  async function visita(locale = 'pt-BR') {
    const ctx = await nav.newContext({ locale, reducedMotion: 'reduce' });
    const enviados = [], erros = [];
    await ctx.route('**/*', (rota) => {
      const pedido = rota.request(), u = new URL(pedido.url());
      if (/\/(cadastro|auth\/google)$/.test(u.pathname)) {
        const cors = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': '*, Authorization, Content-Type', 'Access-Control-Allow-Methods': '*' };
        if (pedido.method() === 'OPTIONS') return rota.fulfill({ status: 204, headers: cors });
        enviados.push(pedido.postDataJSON());
        return rota.fulfill({ headers: cors, contentType: 'application/json', body: JSON.stringify({ ok: true, novo: true, token: 'x', usuario: { nome: 'Ana', papel: 'dono' } }) });
      }
      if (u.origin !== SITE) return rota.abort();
      // depois do cadastro interessa o que foi enviado, e nao o painel
      if (/^\/app\/(index\.html)?$/.test(u.pathname)) return rota.fulfill({ contentType: 'text/html', body: 'painel' });
      let p = path.join(pasta, decodeURIComponent(u.pathname));
      if (p.endsWith(path.sep)) p += 'index.html';
      return fs.existsSync(p) && fs.statSync(p).isFile() ? rota.fulfill({ contentType: TIPOS[path.extname(p)] || 'text/plain', body: fs.readFileSync(p) }) : rota.fulfill({ status: 404, body: '' });
    });
    const abrir = async () => { const pg = await ctx.newPage(); pg.setDefaultTimeout(10000); pg.on('pageerror', (e) => erros.push(e.message)); return pg; };
    return { ctx, abrir, pg: await abrir(), enviados, erros };
  }
  const guardada = (pg) => pg.evaluate(() => window.Origem.ler());
  const ir = (pg, url, referer) => pg.goto(SITE + url, referer ? { referer } : {});
  async function cadastrar(pg) {
    await pg.evaluate(() => {
      const por = { cadNome: 'Ana', cadEmpresa: 'Loja', cadEmail: 'ana@prova.local', cadTelefone: '31988887777', cadSenha: 'Senha#2026' };
      for (const k in por) document.getElementById(k).value = por[k];
      document.getElementById('cadTermos').checked = true;
      document.getElementById('btnCriar').click();
    });
    await pg.waitForURL(/\/app\/(\?|$)/);
  }
  const NATAL = { utm_source: 'ig', utm_medium: 'paid', utm_campaign: 'Natal' };
  const ANUNCIO = '?sem-abertura=1&utm_source=ig&utm_medium=paid&utm_campaign=Natal';

  // 2 · do anuncio ao formulario, andando pelo site
  {
    const { ctx, pg, enviados, erros } = await visita();
    await ir(pg, '/' + ANUNCIO, 'https://l.instagram.com/');
    await pg.evaluate(() => { location.href = '/termos/'; }); await pg.waitForURL('**/termos/');
    await pg.evaluate(() => { location.href = '/app/login/'; }); await pg.waitForURL('**/app/login/');
    await cadastrar(pg);
    igual('formulario envia a marca da primeira pagina', enviados[0] && enviados[0].utm, NATAL);
    igual('conta criada: a marca sai do navegador', await pg.evaluate(() => [sessionStorage.getItem('liderscale_origem_v1'), localStorage.getItem('liderscale_origem_v1')]), [null, null]);
    igual('sem erro de script', erros.filter((e) => !/google/i.test(e)), []);
    await ctx.close();
  }

  // 3 · direto no login, e pelo Google
  {
    const { ctx, pg, enviados } = await visita();
    await ir(pg, '/app/login/' + ANUNCIO);
    await pg.evaluate(() => entrarComGoogle({ credential: 'credencial' }));
    await pg.waitForURL(/\/app\/$/);
    igual('Google envia a marca', enviados[0], { credential: 'credencial', utm: NATAL });
    await ctx.close();
  }

  // 4 · a troca de idioma da pagina inicial nao perde nem a marca nem o site de onde veio
  for (const [url, ref, quer] of [['/' + ANUNCIO, undefined, NATAL], ['/?sem-abertura=1', 'https://www.google.com/', { utm_source: 'www.google.com', utm_medium: 'referral' }]]) {
    const { ctx, pg } = await visita('en-US');
    await ir(pg, url, ref); await pg.waitForURL('**/en/**');
    igual('trocou para /en/ e guardou ' + quer.utm_source, await guardada(pg), quer);
    await ctx.close();
  }

  // 5 · o que cada chegada vira
  for (const [nome, url, ref, quer] of [
    ['sem marca e sem site: direto', '/termos/', undefined, { utm_source: 'direto' }],
    ['outro site', '/termos/', 'https://parceiro.com.br/x?y=1', { utm_source: 'parceiro.com.br', utm_medium: 'referral' }],
    ['anuncio do Google sem utm', '/termos/?gclid=abc&gad_campaignid=123', 'https://www.google.com/', { utm_source: 'google', utm_medium: 'cpc', utm_campaign: '123' }],
    ['link do Facebook sem site', '/termos/?fbclid=abc', undefined, { utm_source: 'facebook', utm_medium: 'referral' }],
    ['janela de entrada do Google nao e origem', '/termos/', 'https://accounts.google.com/', { utm_source: 'direto' }],
    ['pagina nossa em outra aba: nao se sabe', '/app/login/', SITE + '/', null],
  ]) {
    const { ctx, pg } = await visita();
    await ir(pg, url, ref);
    igual(nome, await guardada(pg), quer);
    await ctx.close();
  }

  // 6 · anuncio nao e apagado por visita comum, e anuncio novo troca o velho
  {
    const { ctx, pg } = await visita();
    await ir(pg, '/termos/' + ANUNCIO);
    await ir(pg, '/termos/', 'https://www.google.com/');
    igual('visita comum depois do anuncio nao apaga', await guardada(pg), NATAL);
    await ir(pg, '/termos/?utm_source=tiktok');
    igual('anuncio novo troca o velho', await guardada(pg), { utm_source: 'tiktok' });
    await ctx.close();
  }

  // 7 · os 30 dias dependem do "Aceitar"
  {
    const { ctx, abrir, pg } = await visita();
    const local = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('liderscale_origem_v1')));
    const responder = async (p, nome) => { if (!(await p.locator('.medir').count())) await p.locator('footer [data-medir]').click(); await p.locator('.medir').getByRole('button', { name: nome }).click(); };
    await ir(pg, '/termos/' + ANUNCIO);
    igual('sem resposta, nada alem da aba', await local(pg), null);
    const outra = await abrir();
    await ir(outra, '/termos/');
    igual('sem resposta, outra visita comeca do zero', await guardada(outra), { utm_source: 'direto' });
    await outra.close();

    await responder(pg, 'Aceitar');
    const g = await local(pg);
    igual('aceitou: guarda por 30 dias', [g.marca, Math.round((g.ate - Date.now()) / DIA)], [NATAL, 30]);
    const volta = await abrir();
    await ir(volta, '/app/login/');
    igual('voltou outro dia: a marca ainda esta la', await guardada(volta), NATAL);
    await volta.evaluate(() => { const c = 'liderscale_origem_v1', x = JSON.parse(localStorage.getItem(c)); x.ate = Date.now() - 1; localStorage.setItem(c, JSON.stringify(x)); });
    igual('passou do prazo: some', [await guardada(volta), await local(volta)], [null, null]);

    await responder(pg, 'Aceitar'); await responder(pg, 'Recusar');
    igual('recusou: os 30 dias somem', await local(pg), null);
    await ctx.close();
  }

  await nav.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\ntudo certo\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log('  FALHA  ' + e.stack); process.exit(1); });

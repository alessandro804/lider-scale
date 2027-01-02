// QA · a tela Conectar Respondiva (leva 122), num Chrome de verdade
// ★★★★ Com SCALE_API de prova a tela fala com o SERVIDOR DE VERDADE. Nada chega
//   na Respondiva: o navegador responde no lugar dela e guarda o endereco.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { raiz } = require('./raiz');
let falhas = 0; const conferir = (c, m) => { console.log((c ? '  ok     ' : '  FALHA  ') + m); if (!c) falhas++; };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const API = process.env.SCALE_API;
const VOLTA = 'https://respondiva.com/app/liderscale/';

function osTextos() {
  console.log('0 · os textos, sem navegador');
  const js = fs.readFileSync(path.join(raiz(), 'app/assets/idioma.js'), 'utf8');
  const tela = fs.readFileSync(path.join(raiz(), 'app/respondiva/index.html'), 'utf8') + fs.readFileSync(path.join(raiz(), 'app/conexoes/index.html'), 'utf8');
  const usadas = [...new Set(tela.match(/rv\.[a-z0-9_]+/g))];
  conferir(usadas.length > 20 && usadas.every((c) => js.split("'" + c + "':").length === 4), 'toda chave da tela existe nos tres idiomas');
  conferir(!/—|–/.test((js.match(/^ {4}'rv\..*$/gm) || ['—']).join('')), 'nenhum travessao nos textos');
  for (const [arq, versao, dono, moedas] of [['privacidade', 'Versão 1.4', 'dono ou um gestor', 'comprar listas por lá com as moedas'], ['en/privacy', 'Version 1.4', 'owner or a manager', 'buy lists there with the account'], ['es/privacidad', 'Versión 1.4', 'dueño o un gestor', 'comprar listas allí con las monedas']]) {
    const s = fs.readFileSync(path.join(raiz(), arq, 'index.html'), 'utf8'), s9 = s.slice(s.indexOf('id="s9">'), s.indexOf('id="s10"', s.indexOf('id="s9">')));
    conferir(s.includes(versao) && s9.includes('Respondiva') && s9.includes(dono) && s9.includes(moedas), 'a politica em ' + arq + ' diz com quem, quem permite e a compra');
  }
}

(async () => {
  osTextos();
  let chromium; try { ({ chromium } = require('playwright-core')); } catch (e) { try { ({ chromium } = require('playwright')); } catch (x) { chromium = null; } }
  const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/pw-browsers/chromium'].find((p) => fs.existsSync(p));
  if (!API || !chromium || !exe) { console.log('PULADA a parte da tela: precisa de SCALE_API de prova, playwright e Chrome'); process.exit(falhas ? 1 : 0); }
  const pedir = async (metodo, rota, corpo, chave) => { const r = await fetch(API + rota, { method: metodo, headers: Object.assign({ 'Content-Type': 'application/json', 'X-Forwarded-For': '10.2.' + (Date.now() % 250) + '.9' }, chave ? { Authorization: 'Bearer ' + chave } : {}), body: corpo && JSON.stringify(corpo) }); return { http: r.status, dados: await r.json().catch(() => null) }; };
  const rnd = 'qa-tela-rv-' + Date.now(), EMAIL = rnd + '@prova.local', SENHA = 'senha-de-prova';
  const doc = (() => { const n = Array.from({ length: 9 }, () => Math.floor(Math.random() * 9)); for (const t of [10, 11]) { let s = 0; for (let i = 0; i < t - 1; i++) s += n[i] * (t - i); n.push((s * 10) % 11 % 10); } return n.join(''); })();
  const cad = await pedir('POST', '/cadastro', { nome: 'QA Tela', email: EMAIL, senha: SENHA, empresa: rnd + ' <b>x</b>', aceite_termos: true, telefone: '37999990121', documento: doc });
  if (cad.http !== 200) { console.log('FALHA: nao nasceu conta de prova (' + cad.http + ')'); process.exit(1); }

  const sv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/moldura') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<iframe src="/app/respondiva/" width="800" height="600"></iframe>'); }
    if (p.endsWith('/')) p += 'index.html'; const a = path.join(raiz(), p);
    if (!fs.existsSync(a) || fs.statSync(a).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(a)] || 'application/octet-stream' }); r.end(fs.readFileSync(a)); });
  await new Promise((r) => sv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + sv.address().port;
  const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 900 } }); pg.setDefaultTimeout(8000); const estouros = []; pg.on('pageerror', (e) => { if (!/^(sessao|sem sessao|sem moldura)$/.test(e.message)) estouros.push(e.message); });
  await pg.addInitScript(() => { if (!localStorage.getItem('scale_idioma')) localStorage.setItem('scale_idioma', 'pt'); });
  let chegou = [], trocar = {}, batidas = {};
  await pg.route((u) => !u.href.startsWith(base), async (rt) => { const q = rt.request(), u = new URL(q.url());
    if (u.host === 'respondiva.com') { chegou.push(u.href); return rt.fulfill({ status: 200, contentType: 'text/html', body: 'chegou' }); }
    if (!/lidercommerce/.test(u.host)) return rt.abort();
    const h = { 'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE' };
    if (q.method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: h });
    batidas[u.pathname] = (batidas[u.pathname] || 0) + 1;
    if (trocar[u.pathname]) return rt.fulfill({ status: trocar[u.pathname][0], headers: h, contentType: 'application/json', body: JSON.stringify(trocar[u.pathname][1]) });
    const r = await fetch(API + u.pathname + u.search, { method: q.method(), headers: { 'Content-Type': 'application/json', Authorization: q.headers().authorization || '' }, body: q.postData() || undefined });
    return rt.fulfill({ status: r.status, headers: h, contentType: 'application/json', body: await r.text() }); });
  const foto = async (n) => { if (process.env.FOTOS) await pg.screenshot({ path: process.env.FOTOS + '/' + n + '.png', fullPage: true }); };
  const cabe = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const segredo = crypto.randomBytes(32).toString('base64url'), desafio = crypto.createHash('sha256').update(segredo).digest('base64url');
  const endereco = (o) => base + '/app/respondiva/?' + new URLSearchParams(Object.assign({ volta: VOLTA, estado: 'estado-de-prova-1', desafio }, o));
  const irParaLa = async (id) => { chegou = []; await pg.click(id); await pg.waitForURL(/^https:\/\/respondiva\.com\//); return new URL(chegou[0]); };

  console.log('1 · quem chega sem entrar');
  await pg.goto(endereco()); await pg.waitForURL(/\/app\/login\//);
  await pg.fill('#email', EMAIL); await pg.fill('#senha', SENHA); await pg.click('#btnEntrar');
  await pg.waitForSelector('#btnPermitir', { timeout: 15000 }).catch(() => 0);
  conferir(pg.url() === endereco(), 'DEPOIS DO LOGIN VOLTA PARA O PEDIDO, inteiro');

  console.log('2 · o que se permite');
  const txt = await pg.textContent('.cartao-rv');
  conferir(/telefones, e-mails e contatos/.test(txt) && /saldo de moedas, e comprar listas novas/.test(txt) && /com o texto e o telefone/.test(txt) && /quem pediu para sair/.test(txt), 'diz as quatro coisas, compra e texto das mensagens inclusive');
  conferir(txt.includes(rnd + ' <b>x</b>') && txt.includes('respondiva.com'), 'diz qual conta e para onde volta, com o nome escapado');
  conferir(await pg.getAttribute('.cartao-rv a', 'href') === '/privacidade/#s9', 'aponta para a politica');
  for (const larg of [1280, 380, 320]) for (const l of ['pt', 'en', 'es']) {
    await pg.setViewportSize({ width: larg, height: 850 }); await pg.evaluate((x) => localStorage.setItem('scale_idioma', x), l); await pg.reload(); await pg.waitForSelector('#btnPermitir');
    const cru = await pg.textContent('#area');
    conferir(await cabe() && !/rv\.|\{\{/.test(cru), 'cabe em ' + larg + ' e nao sobra chave crua, ' + l);
    if (larg !== 320) await foto('pedido-' + larg + '-' + l);
  }
  await pg.setViewportSize({ width: 1280, height: 900 }); await pg.evaluate(() => localStorage.setItem('scale_idioma', 'pt'));

  console.log('3 · nao permitir, e permitir');
  await pg.goto(endereco()); await pg.waitForSelector('#btnRecusar');
  let u = await irParaLa('#btnRecusar');
  conferir(u.origin + u.pathname === VOLTA && u.searchParams.get('erro') === 'recusado' && u.searchParams.get('estado') === 'estado-de-prova-1' && !u.searchParams.get('codigo'), 'recusar volta sem codigo');
  await pg.goto(endereco()); await pg.waitForSelector('#btnPermitir');
  conferir((await pedir('GET', '/respondiva/situacao', undefined, cad.dados.token)).dados.ligada === false, 'abrir a tela nao liga nada');
  trocar['/respondiva/permitir'] = [500, { ok: false, erro: 'Nao foi possivel concluir agora.' }];
  await pg.click('#btnPermitir'); await pg.waitForSelector('.aviso-erro');
  conferir(await pg.isEnabled('#btnPermitir') && /Nao foi possivel/.test(await pg.textContent('.aviso-erro')), 'falhou: diz em vermelho, e o botao volta');
  trocar = {}; batidas = {}; chegou = [];
  await pg.evaluate(() => { const x = document.getElementById('btnPermitir'); x.click(); x.click(); x.click(); }); await pg.waitForURL(/^https:\/\/respondiva\.com\//); u = new URL(chegou[0]);
  conferir(batidas['/respondiva/permitir'] === 1, 'tres cliques, uma permissao');
  const lig = await pedir('POST', '/respondiva/v1/ligar', { codigo: u.searchParams.get('codigo'), verificador: segredo, volta: VOLTA, avisos: { endereco: 'https://api.respondiva.com/webhook/liderscale/x', segredo: 's'.repeat(40) } });
  conferir(u.searchParams.get('estado') === 'estado-de-prova-1' && lig.http === 200, 'O CODIGO QUE VOLTOU LIGA DE VERDADE (' + lig.http + ' ' + ((lig.dados && lig.dados.codigo) || '') + ')');

  console.log('4 · o endereco torto nao leva a lugar nenhum');
  for (const [nome, o] of [['outro site', { volta: 'https://golpe.example/app/liderscale/' }], ['desafio curto', { desafio: 'x' }]]) {
    await pg.goto(endereco(o)); await pg.waitForSelector('.aviso-erro');
    conferir(/comece de novo/.test(await pg.textContent('.aviso-erro')) && !(await pg.$('.cartao-rv button')) && !(await pg.evaluate(() => sessionStorage.getItem('scale_volta'))), nome + ': explica, sem botao e sem guardar');
  }
  await pg.goto(base + '/moldura'); await pg.waitForTimeout(800);
  conferir((await pg.frames()[1].evaluate(() => document.body.textContent)).trim() === '', 'DENTRO DE OUTRA PAGINA ELA FICA VAZIA');

  console.log('5 · a ligacao no painel');
  await pg.goto(base + '/app/conexoes/'); await pg.waitForSelector('a[href="../respondiva/"]', { timeout: 8000 }).catch(() => 0);
  conferir(!!(await pg.$('a[href="../respondiva/"]')), 'Conexoes mostra a ligacao'); await foto('conexoes');
  trocar['/respondiva/situacao'] = [500, { ok: false, erro: 'x' }]; await pg.reload(); await pg.waitForSelector('[data-conectar], .aviso', { timeout: 8000 }).catch(() => 0);
  conferir(!!(await pg.$('[data-conectar], .canal')) && !(await pg.$('a[href="../respondiva/"]')), 'a Respondiva fora nao esconde o WhatsApp'); trocar = {};
  await pg.goto(endereco()); await pg.waitForSelector('#btnPermitir');
  conferir(/j[aá] est[aá] ligada/.test(await pg.textContent('#recado')), 'permitir de novo avisa que troca'); 
  await pg.goto(base + '/app/respondiva/'); await pg.waitForSelector('#btnDesligar');
  conferir(/Ligada em .*QA Tela/.test(await pg.textContent('.cartao-rv')), 'diz desde quando e por quem'); await foto('ligada');
  await pg.click('#btnDesligar'); await pg.click('#btnCancelar');
  conferir((await pedir('GET', '/respondiva/situacao', undefined, cad.dados.token)).dados.ligada === true && await pg.isVisible('#btnDesligar'), 'um clique so nao desliga');
  await pg.click('#btnDesligar'); await foto('desligar'); await pg.click('#btnConfirmar'); await pg.waitForSelector('.aviso-certo');
  conferir(/Desligada/.test(await pg.textContent('.marca')) && (await pedir('GET', '/respondiva/v1/conta', undefined, lig.dados && lig.dados.chave)).http === 401, 'desligou, e a chave dela parou de valer');
  await foto('desligada');

  console.log('6 · quem nao pode permitir');
  trocar['/respondiva/pedido'] = [200, { ok: true, conta: 'X', destino: 'respondiva.com', pode_permitir: false, ligada: false, recusar: VOLTA + '?erro=recusado' }];
  await pg.goto(endereco()); await pg.waitForSelector('#btnRecusar');
  conferir(!(await pg.$('#btnPermitir')) && /dono ou o gestor/.test(await pg.textContent('.cartao-rv')), 've a quem pedir, sem o botao Permitir'); trocar = {};

  console.log('7 · a volta guardada nao e trampolim');
  const depois = (v) => pg.evaluate((x) => { sessionStorage.setItem('scale_volta', JSON.stringify(x)); return Sessao.depoisDoLogin('/app/'); }, v);
  await pg.goto(base + '/app/respondiva/'); await pg.waitForSelector('.marca');
  const futuro = Date.now() + 60000, r = [];
  for (const para of ['https://golpe.example/app/respondiva/?x', '//golpe.example/app/respondiva/?', '/app/contas/', 'javascript:alert(1)']) r.push(await depois({ para, ate: futuro }));
  r.push(await depois({ para: '/app/respondiva/?a=1', ate: Date.now() - 1 }));
  conferir(r.every((x) => x === '/app/'), 'endereco de fora, de outra tela ou vencido nao vale');
  conferir(await depois({ para: '/app/respondiva/?a=1', ate: futuro }) === '/app/respondiva/?a=1', 'o desta tela vale');
  await pg.goto(base + '/app/respondiva/'); await pg.waitForSelector('.marca');
  conferir(!(await pg.evaluate(() => sessionStorage.getItem('scale_volta'))), 'abrir sem pedido esquece a volta');
  conferir(!estouros.length, 'nada estourou ' + estouros.join(' | '));
  await b.close(); sv.close();
  console.log('\n' + (falhas ? 'VERMELHO: ' + falhas + ' falha(s)' : 'VERDE: a tela mostra o que permite, e so sai para a Respondiva') + '\n'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log('ESTOUROU: ' + e.stack + '\nVERMELHO: estourou'); process.exit(1); });

// QA · as duas etapas na tela (leva 120), num Chrome de verdade
// ★★★★ Com SCALE_API de prova, a tela fala com o SERVIDOR DE VERDADE: o QR
//   desenhado e lido de volta por um decodificador independente, e o codigo e
//   calculado a partir do que foi LIDO. Se o QR sair errado, ninguem entra.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { raiz } = require('./raiz');
let falhas = 0; const conferir = (c, m) => { console.log((c ? '  ok     ' : '  FALHA  ') + m); if (!c) falhas++; };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const API = process.env.SCALE_API;
function totp(s, d) { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; for (const c of s) bits += A.indexOf(c).toString(2).padStart(5, '0');
  const k = Buffer.from(bits.match(/.{8}/g).map((x) => parseInt(x, 2))), m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + (d || 0)));
  const h = crypto.createHmac('sha1', k).update(m).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0'); }
(async () => {
  let chromium, jsQR; try { ({ chromium } = require('playwright-core')); } catch (e) { console.log('PULADA: sem playwright-core'); process.exit(0); }
  try { jsQR = require('jsqr'); } catch (e) { try { jsQR = require(path.join(raiz(), '../lider-scale-backend/node_modules/jsqr')); } catch (x) { jsQR = null; } }
  if (jsQR && jsQR.default) jsQR = jsQR.default;
  const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
  if (!API || !jsQR || !exe) { console.log('PULADA: precisa de SCALE_API de prova, jsqr e Chrome'); process.exit(0); }
  const rnd = 'qa-tela-2e-' + Date.now(), EMAIL = rnd + '@prova.local', SENHA = 'senha-de-prova';
  const doc = (() => { const n = Array.from({ length: 9 }, () => Math.floor(Math.random() * 9)); for (const t of [10, 11]) { let s = 0; for (let i = 0; i < t - 1; i++) s += n[i] * (t - i); n.push((s * 10) % 11 % 10); } return n.join(''); })();
  const cad = await fetch(API + '/cadastro', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.1.' + (Date.now() % 250) + '.7' }, body: JSON.stringify({ nome: 'QA Tela', email: EMAIL, senha: SENHA, empresa: rnd, aceite_termos: true, telefone: '37999990120', documento: doc }) });
  // ★★★ com o e-mail ligado, o cadastro pede um codigo que esta suite nao recebe (leva 135)
  if (cad.status !== 200 || !(await cad.json()).token) { console.log('PULADA: nao nasceu conta de prova (' + cad.status + '). O servidor de prova precisa estar sem BREVO_API_KEY'); process.exit(0); }
  const sv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; const a = path.join(raiz(), p);
    if (!fs.existsSync(a) || fs.statSync(a).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(a)] || 'application/octet-stream' }); r.end(fs.readFileSync(a)); });
  await new Promise((r) => sv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + sv.address().port;
  const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 900 } }); const estouros = []; pg.on('pageerror', (e) => { if (e.message !== 'sessao') estouros.push(e.message); });
  await pg.addInitScript(() => localStorage.setItem('scale_idioma', 'pt'));
  await pg.route((u) => !u.href.startsWith(base), async (rt) => { const q = rt.request(), u = new URL(q.url()); if (!/lidercommerce/.test(u.host)) return rt.abort();
    const h = { 'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE' };
    if (q.method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: h });
    const r = await fetch(API + u.pathname + u.search, { method: q.method(), headers: { 'Content-Type': 'application/json', Authorization: q.headers().authorization || '' }, body: q.postData() || undefined });
    return rt.fulfill({ status: r.status, headers: h, contentType: 'application/json', body: await r.text() }); });
  const entrar = async () => { await pg.goto(base + '/app/login/'); await pg.fill('#email', EMAIL); await pg.fill('#senha', SENHA); await pg.click('#btnEntrar'); };
  // sai por um arquivo parado: limpar a sessao com uma tela viva faria ela mesma navegar
  const sairLimpo = async () => { await pg.waitForLoadState('networkidle').catch(() => 0); await pg.goto(base + '/app/assets/favicon.png'); await pg.evaluate(() => localStorage.clear()); };
  await entrar(); await pg.waitForURL(/\/app\/$/);
  conferir(await pg.$$eval('a[href="/app/seguranca/"]', (x) => x.length) > 0, 'o menu da pessoa tem Seguranca');
  await pg.goto(base + '/app/seguranca/'); await pg.waitForSelector('#btnComecar');
  await pg.fill('#sgSenha', 'errada'); await pg.click('#btnComecar'); await pg.waitForSelector('.aviso-erro');
  conferir(/senha nao confere/.test(await pg.textContent('.aviso-erro')) && await pg.isEnabled('#btnComecar'), 'senha errada: diz, e o botao volta');
  await pg.fill('#sgSenha', SENHA); await pg.click('#btnComecar'); await pg.waitForSelector('#qr');
  const img = await pg.evaluate(() => { const c = document.getElementById('qr'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return { w: c.width, h: c.height, d: Array.from(d.data) }; });
  const lido = jsQR(Uint8ClampedArray.from(img.d), img.w, img.h); const seg = lido && (lido.data.match(/secret=([A-Z2-7]+)/) || [])[1];
  conferir(!!seg, 'O QR DA TELA E LIDO DE VOLTA, com a chave dentro');
  conferir((await pg.textContent('.na-mao code')).replace(/ /g, '') === seg, 'a chave para digitar e a mesma do QR');
  if (process.env.FOTOS) await pg.screenshot({ path: process.env.FOTOS + '/qr.png' });
  await pg.fill('#sgCodigo', totp(seg)); await pg.click('#btnConfirmar'); await pg.waitForSelector('.reservas li');
  const res = await pg.$$eval('.reservas li', (x) => x.map((y) => y.textContent));
  conferir(res.length === 8, 'liga, e mostra os oito de reserva');
  if (process.env.FOTOS) await pg.screenshot({ path: process.env.FOTOS + '/reservas.png' });
  await pg.click('#btnGuardei'); await pg.waitForSelector('.marca.ligada'); conferir(true, 'a tela passa a dizer Ligada');
  await sairLimpo(); await entrar(); await pg.waitForSelector('#caixaSegundo:visible');
  conferir(!(await pg.evaluate(() => localStorage.getItem('scale_token'))), 'COM A SENHA CERTA, A TELA PEDE O CODIGO E AINDA NAO HA SESSAO');
  if (process.env.FOTOS) await pg.screenshot({ path: process.env.FOTOS + '/login.png' });
  await pg.fill('#segCodigo', '000000'); await pg.click('#btnSegundo'); await pg.waitForSelector('#erroSegundo .aviso-erro');
  conferir(await pg.isVisible('#caixaSegundo') && await pg.isEnabled('#btnSegundo'), 'codigo errado: avisa e deixa tentar de novo');
  await pg.fill('#segCodigo', totp(seg, 1)); await pg.press('#segCodigo', 'Enter'); await pg.waitForURL(/\/app\/$/); conferir(true, 'codigo certo entra');
  await sairLimpo(); await entrar(); await pg.waitForSelector('#caixaSegundo:visible');
  await pg.click('#linkReserva'); await pg.fill('#segCodigo', res[0]); await pg.click('#btnSegundo'); await pg.waitForURL(/\/app\/$/); conferir(true, 'sem o celular, o de reserva entra');
  await sairLimpo(); await entrar(); await pg.waitForSelector('#caixaSegundo:visible');
  for (let i = 0; i < 6 && await pg.isVisible('#caixaSegundo'); i++) { await pg.fill('#segCodigo', String(100001 + i)); await pg.click('#btnSegundo'); await pg.waitForTimeout(350); }
  conferir(await pg.isVisible('#caixaEntrar') && /tempo|tentativas/i.test(await pg.textContent('#erroEntrar')), 'esgotou: volta ao comeco dizendo por que');
  await pg.setViewportSize({ width: 380, height: 780 }); await entrar(); await pg.waitForSelector('#caixaSegundo:visible');
  await pg.click('#linkReserva'); await pg.fill('#segCodigo', res[1]); await pg.click('#btnSegundo'); await pg.waitForURL(/\/app\/$/); await pg.waitForLoadState('networkidle').catch(() => 0);
  await pg.goto(base + '/app/seguranca/'); await pg.waitForSelector('#btnDesligar');
  conferir(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no celular nada sai pela lateral');
  await pg.click('#btnDesligar'); await pg.fill('#sgSenha', SENHA); await pg.fill('#sgCodigo', res[2]); await pg.click('#btnConfirmarDesligar'); await pg.waitForSelector('#btnComecar');
  conferir(/desligada/i.test(await pg.textContent('#recado')), 'desliga com a senha e um codigo');
  conferir(!estouros.length, 'nada estourou ' + estouros.join(' | '));
  await b.close(); sv.close();
  console.log('\n' + (falhas ? 'VERMELHO: ' + falhas + ' falha(s)' : 'VERDE: as duas etapas funcionam na tela') + '\n'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log('ESTOUROU: ' + e.stack + '\nVERMELHO: estourou'); process.exit(1); });

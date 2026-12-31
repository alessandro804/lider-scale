// QA · a previa do e-mail na tela de Mensagens, num Chrome de verdade (leva 138)
// ★★★★ O servidor e de mentira aqui; quem confere a carta e a permissao e a suite
//   do backend (`qa_o_email_conta_o_que_importa`).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { raiz } = require('./raiz');
let falhas = 0; const conferir = (c, m) => { console.log((c ? '  ok     ' : '  FALHA  ') + m); if (!c) falhas++; };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const base0 = { ativo: true, hora_inicio: 8, hora_fim: 20, vale_horas: 24, evento: 'x' };
const DISPAROS = [
  Object.assign({ slug: 'proposta-enviada', nome: 'Proposta enviada', canal: 'whatsapp', publico: 'cliente', texto: 'Oi {{nome}}' }, base0),
  Object.assign({ slug: 'saude-alerta', nome: 'Alerta', canal: 'ambos', publico: 'sistema', texto: 'x', assunto: 'y' }, base0),
  Object.assign({ slug: 'assinatura-ultimo-dia', nome: 'Assinatura, ultimo dia', canal: 'email', publico: 'usuario', texto: 'Vence hoje', assunto: 'Ultimo aviso', botao: 'Renovar agora', link: '/app/assinatura/' }, base0),
];
(async () => {
  console.log('\n═══ A PREVIA DO E-MAIL ═══\n');
  let chromium; try { ({ chromium } = require('playwright-core')); } catch (e) { chromium = null; }
  const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium'].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
  if (!chromium || !exe) { console.log('PULADA: precisa de playwright-core e Chrome'); process.exit(0); }
  const sv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; const a = path.join(raiz(), p);
    if (!fs.existsSync(a) || fs.statSync(a).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(a)] || 'application/octet-stream' }); r.end(fs.readFileSync(a)); });
  await new Promise((r) => sv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + sv.address().port;
  const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
  const CARTA = process.env.CARTA ? fs.readFileSync(process.env.CARTA, 'utf8') : null;

  async function volta(larg, lingua) {
    const quem = larg + ' ' + lingua + ': '; const pedidos = []; const estouros = []; let recusar = true;
    const eu = { id: 1, nome: 'Adm', email: 'adm@exemplo.com.br', papel: 'super_adm', conta_id: 1 };
    const cx = await b.newContext({ viewport: { width: larg, height: 860 }, reducedMotion: 'reduce' });
    const pg = await cx.newPage(); pg.setDefaultTimeout(8000); pg.on('pageerror', (e) => estouros.push(e.message));
    await pg.addInitScript(({ l, u }) => { if (window !== top) return; localStorage.scale_idioma = l; localStorage.scale_token = 'x'; localStorage.scale_usuario = JSON.stringify(u); }, { l: lingua, u: eu });
    await pg.route((u) => !u.href.startsWith(base), async (rt) => {
      const q = rt.request(), u = new URL(q.url()); if (!/^api\.scale/.test(u.hostname)) return rt.abort();
      const h = { 'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': '*, PATCH' };
      const manda = (s, o) => rt.fulfill({ status: s, headers: h, contentType: 'application/json', body: JSON.stringify(o) });
      if (q.method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: h });
      const corpo = q.postData() ? JSON.parse(q.postData()) : null;
      if (q.method() !== 'GET') pedidos.push([q.method(), u.pathname, corpo]);
      if (/\/previa$/.test(u.pathname)) return manda(200, { ok: true, assunto: corpo.assunto, html: CARTA || '<p id="c">' + corpo.texto + '</p><script>parent.furou=1<\/script>' });
      if (/\/teste$/.test(u.pathname)) { if (recusar) { recusar = false; return manda(409, { ok: false, erro: 'Ainda desligado.' }); } return manda(200, { ok: true, para: eu.email }); }
      if (u.pathname === '/auth/eu') return manda(200, { ok: true, usuario: eu, completar: [], conta: null, validade: null });
      if (u.pathname === '/plataforma/disparos') return manda(200, { ok: true, disparos: DISPAROS });
      if (u.pathname === '/plataforma/emails') return manda(200, { ok: true, emails: [], abas: null, configurado: true });
      return manda(200, { ok: true, envios: [] });
    });
    await pg.goto(base + '/app/disparos/'); await pg.waitForSelector('.ce');
    conferir((await pg.$$eval('.ce', (l) => l.map((x) => x.id))).join() === 'assinatura-ultimo-dia,proposta-enviada,saude-alerta' && (await pg.$$('.grupo-ce')).length === 3, quem + 'os avisos de quem assina vem primeiro, em grupos');
    if (process.env.FOTOS) await pg.screenshot({ path: process.env.FOTOS + '/lista-' + larg + '-' + lingua + '.png' });
    await pg.click('#proposta-enviada'); await pg.waitForSelector('#gavetaCenario.aberta');
    conferir(await pg.isHidden('#blocoPrevia') && !pedidos.length && !(await pg.$('#campoBotao')), quem + 'mensagem so de WhatsApp nao mostra previa nem botao');
    await pg.selectOption('#campoCanal', 'email'); await pg.waitForSelector('#blocoPrevia:not([hidden])');
    await pg.evaluate(() => document.getElementById('gavetaCenario').classList.remove('aberta')); await pg.waitForTimeout(350);
    await pg.click('#assinatura-ultimo-dia'); await pg.waitForSelector('#previaCarta');
    await pg.fill('#campoTexto', 'Texto novo'); await pg.fill('#campoBotao', 'Pagar ja'); await pg.waitForTimeout(700);
    const ult = pedidos.filter((p) => /previa$/.test(p[1])).pop();
    conferir(ult[2].texto === 'Texto novo' && ult[2].botao === 'Pagar ja', quem + 'a previa acompanha o que se escreve');
    conferir(await pg.getAttribute('#previaCarta', 'sandbox') === '' && await pg.evaluate(() => window.furou === undefined), quem + 'e nada roda dentro da carta');
    conferir(await pg.evaluate(() => { const f = document.querySelector('#gavetaCenario .gaveta-folha'); return f.scrollWidth <= f.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1 && !/msg\.|\{\{para/.test(document.body.innerText); }), quem + 'cabe na tela e nao sobra chave crua');
    await pg.click('#btnTeste'); await pg.waitForSelector('#previaAviso .aviso-erro');
    conferir(await pg.isEnabled('#btnTeste'), quem + 'a recusa do teste aparece, e o botao volta');
    await pg.click('#btnTeste'); await pg.waitForSelector('#previaAviso .aviso-certo');
    conferir((await pg.textContent('#previaAviso')).includes(eu.email), quem + 'o teste diz para onde foi');
    if (process.env.FOTOS) { await pg.locator('#previaCarta').scrollIntoViewIfNeeded(); await pg.screenshot({ path: process.env.FOTOS + '/previa-' + larg + '-' + lingua + '.png' }); }
    await pg.click('#btnSalvar'); await pg.waitForFunction(() => !document.querySelector('#gavetaCenario.aberta'));
    const salvo = pedidos.filter((p) => p[0] === 'PATCH').pop();
    conferir(salvo && salvo[2].botao === 'Pagar ja' && salvo[2].texto === 'Texto novo', quem + 'salvar grava o texto e o botao');
    conferir(!estouros.length, quem + 'nenhum erro na pagina ' + estouros.join(' | '));
    await cx.close();
  }
  try { await Promise.all([volta(1280, 'pt'), volta(390, 'en'), volta(360, 'es')]); }
  catch (e) { console.log('  FALHA  a suite caiu: ' + e.message); falhas++; }
  await b.close(); sv.close();
  console.log(falhas ? '\nVERMELHO: ' + falhas + ' falha(s)\n' : '\nVERDE\n'); process.exit(falhas ? 1 : 0);
})();

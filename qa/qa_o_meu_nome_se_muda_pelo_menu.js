// QA · "Meu nome" no menu das iniciais, num Chrome de verdade
// ★★★★ PEDIDO DELE EM 28/12: *"nao tem isso no painel"*. O servidor e de
//   mentira aqui; quem confere o banco e a fila e a suite do backend
//   (`qa_cada_um_muda_o_proprio_nome`).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { raiz } = require('./raiz');
let falhas = 0; const conferir = (c, m) => { console.log((c ? '  ok     ' : '  FALHA  ') + m); if (!c) falhas++; };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const NOME = 'Ana <img src=x onerror=window.furou=1>';

(async () => {
  console.log('\n═══ O MEU NOME SE MUDA PELO MENU ═══\n');
  let chromium; try { ({ chromium } = require('playwright-core')); } catch (e) { chromium = null; }
  const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium'].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
  if (!chromium || !exe) { console.log('PULADA: precisa de playwright-core e Chrome'); process.exit(0); }
  const sv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; const a = path.join(raiz(), p);
    if (!fs.existsSync(a) || fs.statSync(a).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(a)] || 'application/octet-stream' }); r.end(fs.readFileSync(a)); });
  await new Promise((r) => sv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + sv.address().port;
  const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });

  async function volta(larg, lingua, papel) {
    const quem = larg + ' ' + lingua + ' ' + papel + ': ';
    const eu = { id: 7, nome: 'Livia', email: 'livia@exemplo.com.br', papel, conta_id: 3 };
    let recusar = true; const pedidos = []; const estouros = [];
    const cx = await b.newContext({ viewport: { width: larg, height: 820 }, reducedMotion: 'reduce' });
    const pg = await cx.newPage(); pg.setDefaultTimeout(8000); pg.on('pageerror', (e) => estouros.push(e.message));
    await pg.addInitScript(({ l, u }) => { localStorage.scale_idioma = l; localStorage.scale_token = 'x'; if (!localStorage.scale_usuario) localStorage.scale_usuario = JSON.stringify(u); }, { l: lingua, u: eu });
    await pg.route((u) => !u.href.startsWith(base), async (rt) => {
      const q = rt.request(), u = new URL(q.url()); if (!/^api\.scale/.test(u.hostname)) return rt.abort();
      const h = { 'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': '*, PATCH' };
      const manda = (s, o) => rt.fulfill({ status: s, headers: h, contentType: 'application/json', body: JSON.stringify(o) });
      if (q.method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: h });
      if (q.method() === 'PATCH') {
        const corpo = JSON.parse(q.postData()); pedidos.push([u.pathname, corpo]);
        if (recusar) { recusar = false; return manda(400, { ok: false, erro: 'Escreva o seu nome.' }); }
        eu.nome = corpo.nome; return manda(200, { ok: true, nome: eu.nome, usuario: eu, mensagens: 3 });
      }
      if (u.pathname === '/auth/eu') return manda(200, { ok: true, usuario: eu, completar: [], conta: null, validade: null });
      if (u.pathname === '/equipe') return manda(200, { ok: true, eu: 7, papeis: ['dono', 'closer'], equipe: [Object.assign({ ativo: true, tem_senha: true, ve_por_papel: true }, eu)] });
      return manda(200, { ok: true });
    });
    // o dono testa com a Equipe aberta; quem vende, numa tela que ele tem
    await pg.goto(base + (papel === 'dono' ? '/app/equipe/' : '/app/seguranca/')); await pg.waitForSelector('#btnPessoa');
    await pg.click('#btnPessoa'); await pg.click('#gotaPessoa [data-meu-nome]');
    await pg.waitForSelector('#gavetaMeuNome.aberta');
    // a folha sobe no celular: mede depois que ela para
    await pg.waitForFunction(() => document.querySelector('#gavetaMeuNome .gaveta-folha').getAnimations().every((a) => a.playState === 'finished'));
    conferir(await pg.inputValue('#mnNome') === 'Livia' && !(await pg.isVisible('#gotaPessoa')), quem + 'abre com o nome de agora, e o menu sai da frente');
    conferir(await pg.evaluate(() => { const f = document.querySelector('#gavetaMeuNome .gaveta-folha'), q = document.getElementById('mnSalvar').getBoundingClientRect(); return f.scrollWidth <= f.clientWidth + 1 && q.bottom <= innerHeight && q.right <= innerWidth && !/mn\.|pessoa\.|\{\{/.test(f.textContent); }), quem + 'cabe na tela e nao sobra chave crua');
    if (process.env.FOTOS) await pg.screenshot({ path: process.env.FOTOS + '/nome-' + larg + '-' + lingua + '.png' });
    await pg.fill('#mnNome', NOME); await pg.click('#mnSalvar'); await pg.waitForSelector('#mnAviso .aviso-erro');
    conferir(await pg.isEnabled('#mnSalvar') && await pg.inputValue('#mnNome') === NOME, quem + 'a recusa aparece, e o que foi escrito fica');
    await pg.press('#mnNome', 'Enter'); await pg.waitForSelector('#mnAviso .aviso-certo');
    const certo = await pg.textContent('#mnAviso');
    conferir(/3/.test(certo) && !/\{\{|\(/.test(certo), quem + 'diz que mudou e quantas mensagens acompanham');
    conferir(pedidos.length === 2 && pedidos[1][0] === '/auth/eu' && Object.keys(pedidos[1][1]).join() === 'nome', quem + 'manda so o nome');
    if (process.env.FOTOS) await pg.screenshot({ path: process.env.FOTOS + '/nome-salvo-' + larg + '-' + lingua + '.png' });
    await pg.click('#gavetaMeuNome .camada-fechar'); await pg.waitForTimeout(300);
    conferir(!(await pg.isVisible('.camada-pergunta')) && !(await pg.isVisible('#gavetaMeuNome')), quem + 'fecha sem perguntar se quer descartar');
    const nomes = () => pg.evaluate(() => ['#gotaPessoa .gota-quem', '#gotaPessoaPe .gota-quem', '.sb-pessoa .quem'].map((s) => document.querySelector(s).textContent));
    conferir((await nomes()).every((n) => n === NOME), quem + 'o nome novo ja esta no topo e na lateral, sem recarregar');
    if (papel === 'dono') { await pg.waitForFunction((n) => document.querySelector('.mb .nome').textContent.startsWith(n), NOME); conferir(true, quem + 'e na lista da Equipe'); }
    await pg.reload(); await pg.waitForSelector('#btnPessoa');
    conferir((await nomes()).every((n) => n === NOME) && !(await pg.evaluate(() => window.furou)), quem + 'continua depois de recarregar, e como TEXTO');

    if (papel === 'dono') {
      await pg.click('[data-membro="7"]'); await pg.waitForSelector('#gavetaMembro.aberta');
      conferir(await pg.isVisible('#campoNome') && await pg.isVisible('#btnSalvar') && !(await pg.$('#campoPapel')) && !(await pg.isVisible('#btnDesativar')), quem + 'na Equipe, eu mudo o meu nome, e papel e acesso nao');
      await pg.fill('#campoNome', 'Livia Torres'); await pg.click('#btnSalvar');
      await pg.waitForFunction(() => document.querySelector('.mb .nome').textContent.startsWith('Livia Torres'));
      conferir(pedidos[2][0] === '/equipe/7' && Object.keys(pedidos[2][1]).join() === 'nome' && (await nomes()).every((n) => n === 'Livia Torres'), quem + 'e o menu acompanha');
    }
    // o dono corrigiu o nome desta pessoa: a tela seguinte ja mostra
    eu.nome = 'Corrigido Pelo Dono'; await pg.reload();
    conferir(await pg.waitForFunction(() => document.querySelector('.sb-pessoa .quem').textContent === 'Corrigido Pelo Dono').then(() => true, () => false), quem + 'nome mudado pelo dono chega sozinho');
    conferir(!estouros.length, quem + 'sem erro na tela' + (estouros.length ? ': ' + estouros[0] : ''));
    await cx.close();
  }
  await Promise.all([volta(1280, 'pt', 'dono'), volta(390, 'es', 'closer'), volta(320, 'en', 'dono')]);
  await b.close(); sv.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nVERDE: o meu nome se muda pelo menu\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log('  FALHA  a suite parou: ' + e.message); process.exit(1); });

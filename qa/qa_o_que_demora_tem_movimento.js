// ═══════════════════════════════════════════════════════════════════════════
// QA · o que demora tem movimento, e o que e rapido nao pisca
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ O DEFEITO DE 28/12: a busca de Leads passou dos 20 segundos, a tela
//   desistiu e disse que falhou, sem ter mostrado nada enquanto esperava.
//   Aqui o servidor de mentira demora de proposito.
// ★★★ Com PASTA_DE_FOTOS no ambiente, ela tambem grava as telas em PNG.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');

let falhas = 0;
const conferir = (cond, m) => { if (!cond) falhas++; console.log((cond ? '  ok     ' : '  FALHA  ') + m); };
const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png' };
const FOTOS = process.env.PASTA_DE_FOTOS || '';
const ABERTA = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const RESPOSTAS = {
  '/radar/base': { ok:true, faltam:[], pode_montar_lista:true, portes:{}, teto_padrao:500,
    base:{ pronta:true, pode_escolher_ramo:true, pode_escolher_cidade:true, tem:{} } },
  '/radar/buscas': { ok:true, buscas:[], pode_montar_lista:true, busca_id:1, gravadas:3 },
  '/radar/moedas': { ok:true, saldo:{ total:1000, bonus:1000, comprado:0, do_mes:1000 } },
  '/radar/fila': { ok:true, canais:['whatsapp'], resultados:['enviado'], resumo:{}, leads:[], existem:0, couberam:0, pagina:1, paginas:1 },
};
const PREVIA = { ok:true, quantas:1234, exata:true, ja_tenho:0, novas:1234, vai_trazer:500, custa_no_maximo:500, saldo:1000, centavos:1 };
const espere = (ms) => new Promise((r) => setTimeout(r, ms));

(async function () {
  console.log('\n═══ O QUE DEMORA TEM MOVIMENTO ═══\n');
  const pasta = raiz();
  // ★★★★ tela nova sem o arquivo ficaria muda, e sem erro nenhum
  const sem = [];
  (function andar(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) andar(p);
      else if (f.name === 'index.html') {
        const s = fs.readFileSync(p, 'utf8');
        const a = s.indexOf('assets/espera.js'), b = s.indexOf('assets/sessao.js');
        if (b >= 0 && (a < 0 || a > b)) sem.push(path.relative(pasta, p));
      }
    }
  })(path.join(pasta, 'app'));
  conferir(!sem.length, 'toda tela do sistema carrega a espera' + (sem.length ? ': falta em ' + sem.join(', ') : ''));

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
  const foto = async (pag, nome) => { if (FOTOS) await pag.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

  await Promise.all([['pt', 390], ['en', 390], ['es', 390], ['pt', 1280]].map(async ([lingua, largura]) => {
    const quem = lingua + ' ' + largura + ': ';
    const ctx = await navegador.newContext({ viewport: { width: largura, height: 844 } });
    const pag = await ctx.newPage();
    const erros = [];
    let previas = 0;
    let demora = 0;
    let previaDevolve = () => ({ json: PREVIA });
    pag.on('pageerror', (e) => erros.push(e.message));
    await pag.route('**/*', async (rota) => {
      const u = new URL(rota.request().url());
      if (u.origin === casa) return rota.continue();
      if (!u.hostname.startsWith('api.')) return rota.abort();
      const metodo = rota.request().method();
      if (metodo === 'OPTIONS') return rota.fulfill({ status: 204, headers: ABERTA });
      if (demora) await espere(demora);
      const eu = { id:1, nome:'Pessoa de Prova', email:'a@b.c', papel:'dono', conta_id:1 };
      let r = { json: u.pathname === '/auth/eu' ? { ok:true, usuario:eu } : RESPOSTAS[u.pathname] || { ok:true } };
      if (u.pathname === '/radar/previa') r = previaDevolve(++previas);
      return rota.fulfill(Object.assign({ headers: ABERTA }, r)).catch(() => {});
    });
    await pag.addInitScript((l) => {
      localStorage.setItem('scale_token', 'token-de-prova');
      localStorage.setItem('scale_usuario', JSON.stringify({ id:1, nome:'Pessoa de Prova', email:'a@b.c', papel:'dono', conta_id:1 }));
      localStorage.setItem('scale_idioma', l);
    }, lingua);
    await pag.goto(casa + '/app/leads/');
    await pag.waitForSelector('.ferramentas', { state: 'attached' });
    await pag.waitForLoadState('networkidle');
    await pag.evaluate(() => { const m = document.getElementById('modalRespondiva'); if (m) m.remove(); });

    // ── o cartao, em qualquer pedido ──────────────────────────────────────
    await pag.evaluate(() => { window.viu = 0; new MutationObserver(() => {
      if (document.querySelector('.espera-cartao')) window.viu++; }).observe(document.body, { childList: true }); });
    await pag.evaluate(() => chamar('/qualquer'));
    conferir(await pag.evaluate(() => window.viu) === 0, quem + 'pedido rapido nao pisca nada');
    demora = 4000;
    const lento = pag.evaluate(() => chamar('/qualquer'));
    await pag.waitForSelector('.espera-cartao');
    await espere(400);
    await foto(pag, 'cartao-' + lingua + largura);
    conferir((await pag.textContent('.espera-cartao')).length > 5, quem + 'pedido lento mostra o cartao com texto');
    conferir(await pag.evaluate(() => { const c = document.querySelector('.espera-cartao').getBoundingClientRect();
      const pe = document.querySelector('.barra-pe'); const topo = pe && pe.offsetHeight ? pe.getBoundingClientRect().top : innerHeight;
      return c.left >= 0 && c.right <= innerWidth && c.bottom <= topo; }), quem + 'e ele cabe, sem cobrir a barra de baixo');
    await lento;
    conferir(await pag.locator('.espera-cartao').count() === 0, quem + 'e some quando a resposta chega');
    const quieto = pag.evaluate(() => chamar('/qualquer', { quieto: true }));
    await espere(1300);
    conferir(await pag.locator('.espera-cartao').count() === 0, quem + 'quem pergunta sozinho nao mostra cartao');
    await quieto;

    demora = 0;

    // ── a busca de Leads ──────────────────────────────────────────────────
    await pag.evaluate(() => { abrirLista(); escolha.lugares = [{ codigo:'uf:MG', nome:'Minas Gerais', tipo:'uf' }]; desenharEscolhidos(); });
    demora = 4000;
    previaDevolve = (n) => n === 1
      ? { status: 409, json: { ok:false, preparando:true, erro:'x' } } : { json: PREVIA };
    await pag.click('#btnPrevia');
    await pag.waitForSelector('.espera-painel');
    // ★★★ a rolagem ate o painel e suave, e na maquina de publicar ela leva mais
    //   tempo: espera-se o fato, e nao o relogio
    const aVista = await pag.waitForFunction(() => { const e = document.querySelector('.espera-painel');
      if (!e) return false; const r = e.getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && r.top < innerHeight - 90; }, null, { timeout: 7000 }).then(() => true, () => false);
    conferir(aVista, quem + 'a busca mostra o painel grande, a vista');
    await foto(pag, 'busca-' + lingua + largura);
    conferir(await pag.locator('.espera-cartao').count() === 0, quem + 'e nao dois movimentos juntos');
    const antes = await pag.textContent('.espera-painel strong');
    await pag.waitForFunction((a) => { const s = document.querySelector('.espera-painel strong'); return s && s.textContent !== a; }, antes);
    conferir(await pag.locator('#listaAviso .aviso-erro').count() === 0, quem + '"preparando" nao vira erro');
    await pag.waitForSelector('.resumo-busca', { timeout: 30000 });
    conferir(previas === 2 && await pag.locator('.espera-painel').count() === 0, quem + 'ela pergunta de novo sozinha e mostra o resultado');

    // numero pela metade se diz pela metade
    demora = 0;
    previaDevolve = () => ({ json: Object.assign({}, PREVIA, { parcial: 37 }) });
    await pag.evaluate(() => limparResumo());
    await pag.click('#btnPrevia');
    await pag.waitForSelector('.resumo-busca .parcial');
    conferir(/37%/.test(await pag.textContent('.resumo-busca .parcial')), quem + 'busca pela metade diz quanto foi lido');
    conferir(await pag.isVisible('#btnCriar'), quem + 'e ja deixa criar a lista');
    await foto(pag, 'parcial-' + lingua + largura);
    previaDevolve = () => ({ json: PREVIA });
    demora = 4000;

    // mudar o filtro no meio descarta a resposta velha
    await pag.click('#btnPrevia');
    await espere(300);
    await pag.evaluate(() => limparResumo());
    await espere(4300);
    conferir(await pag.locator('.resumo-busca').count() === 0 && await pag.locator('.espera-painel').count() === 0,
      quem + 'mudar o filtro no meio descarta a resposta velha');
    conferir(await pag.isEnabled('#btnPrevia'), quem + 'e o botao volta');

    await pag.click('#btnPrevia');
    await pag.waitForSelector('.resumo-busca');
    await pag.click('#btnCriar');
    await pag.waitForSelector('.espera-painel');
    conferir(true, quem + 'criar a lista tambem mostra o painel');
    await pag.waitForFunction(() => !document.getElementById('gavetaLista').classList.contains('aberta'));
    conferir(!erros.length, quem + 'sem erro na pagina' + (erros[0] ? ': ' + erros[0] : ''));
    await ctx.close();
  }));
  await navegador.close();
  servidor.close();
  console.log(falhas ? '\nVERMELHO: ' + falhas + ' falha(s)\n' : '\nVERDE: o que demora tem movimento\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); console.log('\nVERMELHO\n'); process.exit(1); });

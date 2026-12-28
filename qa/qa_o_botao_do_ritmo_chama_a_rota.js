// QA · o botao do ritmo chama a rota (leva 116), num Chrome de verdade
// ★★★★★ Por tres levas o botao abriu uma lista e parou ali, com as duas pontas
//   verdes. Esta suite clica e cobra o PEDIDO que sai, e nao que o botao existe.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { raiz } = require('./raiz');
let falhas = 0; const conferir = (c, m) => { console.log((c ? '  ok     ' : '  FALHA  ') + m); if (!c) falhas++; };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
(async () => {
  let chromium; try { ({ chromium } = require('playwright-core')); } catch (e) { console.log('PULADA: sem playwright-core'); process.exit(0); }
  const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
  if (!exe) { console.log('PULADA: sem navegador'); process.exit(0); }
  const sv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html';
    const a = path.join(raiz(), p); if (!fs.existsSync(a) || fs.statSync(a).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TIPOS[path.extname(a)] || 'application/octet-stream' }); r.end(fs.readFileSync(a)); });
  await new Promise((r) => sv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + sv.address().port;
  const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const estouros = []; pg.on('pageerror', (e) => estouros.push(e.message));
  const pedidos = []; const cal = { pular_feriados: false, pular_facultativos: false, dias_bloqueados: [] };
  const usuario = { id: 1, nome: 'Prova', email: 'a@b.c', papel: 'dono', conta_id: 6 };
  await pg.addInitScript((u) => { localStorage.setItem('scale_token', 'x'); localStorage.setItem('scale_aviso_respondiva_' + u.id, '1'); localStorage.setItem('scale_usuario', JSON.stringify(u)); localStorage.setItem('scale_idioma', 'pt'); }, usuario);
  let recusar = false;
  await pg.route((u) => !u.href.startsWith(base), async (rt) => {
    const q = rt.request(), u = new URL(q.url()), rota = u.pathname;
    const h = { 'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': '*, Content-Type, Authorization', 'Access-Control-Allow-Methods': '*, PUT, POST, GET' };
    if (!/lidercommerce/.test(u.host)) return rt.abort();
    if (q.method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: h });
    const corpo = q.postData() ? JSON.parse(q.postData()) : null; pedidos.push({ rota, m: q.method(), corpo });
    let st = 200, d = { ok: true };
    if (rota === '/auth/eu') d = { ok: true, usuario };
    else if (rota === '/radar/base') d = { ok: true, pronta: true, teto_dia_whatsapp: 10, estados: ['novo'], canais: ['whatsapp'], pode_mexer_no_teto: true };
    else if (rota === '/radar/buscas') d = { ok: true, buscas: [] };
    else if (rota === '/radar/fila') d = { ok: true, leads: [], resumo: {}, canais: [], resultados: [], existem: 0, couberam: 0, pagina: 1, paginas: 1 };
    else if (rota === '/equipe') d = { ok: true, usuarios: [] };
    else if (rota === '/radar/calendario') { Object.assign(cal, corpo); d = { ok: true, calendario: cal }; }
    else if (rota === '/radar/agendadas') d = { ok: true, total: 287, teto: 10, pode_mexer: true, calendario: cal, dias: Array.from({ length: 29 }, (_, i) => ({ dia: '2027-01-' + String(i + 1).padStart(2, '0'), quantas: 10 })) };
    else if (rota === '/radar/mensagens') d = { ok: true, contadores: { na_fila: 287 }, recibo_chegando: true, pode_mexer: true, janela: { hora_inicio: 8, hora_fim: 20 }, teto: 10, dias: [{ dia: '2027-01-01', na_fila: 10 }], conflitos: { quantas: 10, dias: [{ dia: '2027-01-01', quantas: 10, motivos: ['mesma_hora'] }] } };
    else if (rota === '/radar/agendadas/redistribuir') {
      if (recusar) { st = 409; d = { ok: false, erro: 'Nao cabem nos proximos 180 dias.' }; }
      else d = { ok: true, quantas: 287, remarcadas: 287, plano: [{ data: '2027-01-04', quantas: 10 }, { data: '2027-02-11', quantas: 7 }], pulados: cal.pular_feriados ? [{ data: '2027-01-01', nome: 'Confraternizacao Universal' }] : [] };
    }
    return rt.fulfill({ status: st, headers: h, contentType: 'application/json', body: JSON.stringify(d) });
  });
  const remarcar = () => pedidos.filter((p) => p.rota === '/radar/agendadas/redistribuir');
  const valendo = () => remarcar().filter((p) => !p.corpo.so_previa);
  const pronto = () => pg.waitForFunction(() => { const x = document.getElementById('btnRemarcar'); return x && !x.disabled; }, null, { timeout: 5000 });
  await pg.goto(base + '/app/leads/'); await pg.click('[data-vista="mensagens"]');
  for (const botao of ['#btnRitmo', '#btnRitmoConflito']) {
    const antes = remarcar().length;
    await pg.click(botao); await pronto();
    conferir(remarcar().length > antes, botao + ' busca o plano novo no servidor');
    if (botao === '#btnRitmo') await pg.click('#btnFecharAgenda');
  }
  conferir(valendo().length === 0, 'e abrir a gaveta ainda nao remarca nada');
  const txt = () => pg.textContent('#agRitmo');
  conferir(/287 mensagens em 2 dias/.test(await txt()), 'o plano aparece antes, com quantas e em quantos dias');
  conferir(/04\/01/.test(await txt()) && /11\/02/.test(await txt()), 'com a primeira e a ultima data');
  conferir(/NÃO estão sendo pulados/.test(await pg.textContent('#agCorpo')), 'com o feriado desligado, a gaveta diz que ele nao e pulado');
  await pg.click('#ritmoFeriados'); await pronto();
  conferir(cal.pular_feriados === true, 'ligar o feriado aqui grava a escolha');
  conferir(/Confraternizacao Universal/.test(await txt()), 'e o plano novo mostra o que pulou');
  conferir(!/NÃO estão sendo pulados/.test(await pg.textContent('#agCorpo')), 'e a frase da gaveta acompanha');
  await pg.click('[data-ritmo-dia="sex"]'); await pronto();
  await pg.fill('#ritmoPorDia', '20'); await pronto();
  const cobre = await pg.evaluate(() => { const x = document.getElementById('btnRemarcar'); x.scrollIntoView({ block: 'center' }); const r = x.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === x || x.contains(e); });
  conferir(cobre, 'o botao de remarcar esta visivel, e nada passa por cima');
  await pg.click('#btnRemarcar'); await pg.waitForFunction(() => /remarcadas/.test(document.getElementById('agAviso').textContent), null, { timeout: 5000 }).catch(() => 0);
  conferir(valendo().length === 1, 'O CLIQUE REMARCA: sai um pedido, e so um');
  const v = (valendo()[0] || { corpo: { agenda: { dias: [] } } }).corpo;
  conferir(v.por_dia === 20 && v.agenda.dias.join() === 'seg,ter,qua,qui', 'com o ritmo e os dias escolhidos na tela');
  conferir(/287 mensagens remarcadas/.test(await pg.textContent('#agAviso')), 'e o aviso diz quantas mudaram');
  recusar = true; await pg.click('[data-ritmo-dia="qui"]');
  await pg.waitForFunction(() => /180 dias/.test(document.getElementById('agRitmo').textContent), null, { timeout: 5000 });
  conferir(await pg.isDisabled('#btnRemarcar'), 'plano recusado deixa o botao desligado, com o motivo');
  conferir(!estouros.length, 'nada estourou na tela ' + estouros.join(' | '));
  if (process.env.FOTO) { recusar = false; await pg.click('[data-ritmo-dia="qui"]'); await pronto(); await pg.evaluate(() => { document.getElementById('gavetaAgenda').scrollTop = 0; }); await pg.screenshot({ path: process.env.FOTO }); }
  await b.close(); sv.close();
  console.log('\n' + (falhas ? 'VERMELHO: ' + falhas + ' falha(s)' : 'VERDE: o botao faz o que o nome dele diz') + '\n'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log('ESTOUROU: ' + e.stack + '\nVERMELHO: estourou'); process.exit(1); });

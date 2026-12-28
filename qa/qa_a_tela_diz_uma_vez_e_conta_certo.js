// ═══════════════════════════════════════════════════════════════════════════
// QA · a tela diz uma vez, e conta certo
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ A SEGUNDA LEVA DA REPAGINACAO, de 28/12. Cobra num navegador o que a
//   revisao achou torto e nenhuma suite via:
//     1. o nome da tela aparecia duas vezes, no topo e na faixa;
//     2. "1 pessoa(s)": a tela confessando que nao fez a conta;
//     3. a semana da agenda com o nome do dia anterior, fora de Brasilia;
//     4. a aba aberta de Mensagens sem destaque nenhum;
//     5. o numero animado do Inicio tem de terminar no valor exato;
//     6. a parcela do sinal, na proposta do cliente, com o dobro da altura;
//     7. o pedido de documento rola quando a tela e baixa.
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
const DO_SISTEMA = /\/app\/(sistema|disparos|saude|contas|planos)\//;
const PROPOSTA = { ok: true, proposta: { id: 1, versao: 1, estado: 'enviada', total_centavos: 100000, validade_em: '2030-01-10T12:00:00Z', enviada_em: '2026-12-28T12:00:00Z' },
  itens: [{ nome: 'Sistema', total_centavos: 100000, quantidade: 1 }],
  parcelas: [{ nome: 'Sinal', valor_centavos: 30000, sinal: true, eh_sinal: true }, { nome: 'Entrega', valor_centavos: 70000 }] };
const RESPOSTAS = {
  '/painel': { mes: '2026-12', vendido: { centavos: 26234501, vendas: 1 }, entrou: { centavos: 150000, parcelas: 1 }, a_receber: { centavos: 0 }, comissao: { centavos: 0 }, leads: 28, reunioes: 3,
    conversao: { enviadas: 14, aceitas: 11, percentual: 79 }, previsao: { centavos: 0 }, metas: [{ tipo: 'vendido', alvo: 40000000, feito: 26234501, percentual: 66, abaixo: true }], paradas: [] },
  '/plataforma/inicio': { ok: true, contas: { todas: 5 }, receita: { mensal_centavos: 150000, contas: 1 }, saude: 'atencao', sinais: [{ chave: 'chave:whatsapp', estado: 'atencao' }],
    vencendo: [{ nome: 'Uma', dias: 1, situacao: 'cortesia' }, { nome: 'Duas', dias: 6, situacao: 'cortesia' }] },
};

(async function () {
  console.log('\n═══ A TELA DIZ UMA VEZ, E CONTA CERTO ═══\n');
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

  async function abrir(tela, extra) {
    const o = Object.assign({ largura: 1280, altura: 800, fuso: 'America/Sao_Paulo', idioma: 'pt' }, extra);
    const cx = await navegador.newContext({ viewport: { width: o.largura, height: o.altura }, timezoneId: o.fuso });
    await cx.addInitScript(({ papel, idioma }) => {
      localStorage.setItem('scale_idioma', idioma);
      localStorage.setItem('scale_token', 'token-de-prova');
      localStorage.setItem('scale_usuario', JSON.stringify({ id: 1, nome: 'Alessandro Teste', email: 'a@b.c', papel, conta_id: 1 }));
    }, { papel: DO_SISTEMA.test(tela) ? 'super_adm' : 'dono', idioma: o.idioma });
    const pag = await cx.newPage();
    pag.setDefaultTimeout(6000);
    if (o.quando) await pag.clock.setFixedTime(new Date(o.quando));
    await pag.route('**/*', (rota) => {
      const u = rota.request().url();
      if (u.startsWith(base) || /^(data|blob):/.test(u)) return rota.continue();
      if (/api\.scale/.test(u)) {
        const k = u.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
        const corpo = /^\/publico\/proposta|^\/p(ropostas)?\/|\/proposta/.test(k) ? PROPOSTA : (RESPOSTAS[k] || { ok: true });
        return rota.fulfill({ status: 200, contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: JSON.stringify(corpo) });
      }
      return rota.abort();
    });
    await pag.goto(base + tela, { waitUntil: 'load' });
    return { pag, fechar: () => cx.close() };
  }

  console.log('=== 1 · O NOME DA TELA UMA VEZ SO ===');
  {
    const { pag, fechar } = await abrir('/app/agenda/', { largura: 390, altura: 700 });
    const opaco = () => pag.evaluate(() => Number(getComputedStyle(document.querySelector('.topo h1')).opacity));
    await pag.waitForSelector('.faixa-painel h2');
    const espera = (v) => pag.waitForFunction((x) => Math.abs(Number(getComputedStyle(document.querySelector('.topo h1')).opacity) - x) < 0.01, v).then(() => true, () => false);
    conferir(await espera(0), 'com a faixa a vista, o topo nao repete o nome (' + await opaco() + ')');
    await pag.evaluate(() => { document.querySelector('main.area').style.minHeight = '2400px'; window.scrollTo(0, 900); });
    conferir(await espera(1), 'com a faixa fora da vista, o nome entra no topo (' + await opaco() + ')');
    await fechar();
    const ini = await abrir('/app/');
    await ini.pag.waitForSelector('.heroi');
    await ini.pag.waitForTimeout(400);
    conferir(await ini.pag.evaluate(() => Number(getComputedStyle(document.querySelector('.topo h1')).opacity)) === 1, 'tela sem faixa de nome continua com ele no topo');
    await ini.fechar();
  }

  console.log('\n=== 2 · SINGULAR E PLURAL ===');
  {
    const { pag, fechar } = await abrir('/app/sistema/');
    await pag.waitForSelector('.sis-item');
    const r = await pag.evaluate(() => {
      const L = {};
      for (const id of ['pt', 'en', 'es']) {
        localStorage.setItem('scale_idioma', id);
        L[id] = [window.tn('mp.equipe', { n: 1 }), window.tn('mp.equipe', { n: 3 }), window.tn('sis.saude_atencao', { n: 1 }), window.tn('sis.saude_atencao', { n: 2 }),
          window.tn('rd.msg_canceladas', { n: 1 }), window.tn('rd.msg_canceladas', { n: 2 })];
      }
      return { L, tela: document.querySelector('main').innerText };
    });
    conferir(/em 1 dia(?!s)/.test(r.tela) && /em 6 dias/.test(r.tela) && !/\(s\)|\(is\)/.test(r.tela), 'a tela diz 1 dia e 6 dias, sem parentese');
    conferir(/1 pessoa /.test(r.L.pt[0]) && /3 pessoas /.test(r.L.pt[1]) && /1 sinal /.test(r.L.pt[2]) && /2 sinais /.test(r.L.pt[3]) && /1 mensagem cancelada\./.test(r.L.pt[4]) && /2 mensagens canceladas\./.test(r.L.pt[5]), 'em portugues ' + JSON.stringify(r.L.pt));
    conferir(/1 person /.test(r.L.en[0]) && /3 people /.test(r.L.en[1]), 'em ingles ' + JSON.stringify(r.L.en.slice(0, 2)));
    conferir(/1 senal /.test(r.L.es[2]) && /2 senales /.test(r.L.es[3]), 'em espanhol ' + JSON.stringify(r.L.es.slice(2, 4)));
    conferir(/Chave do WhatsApp/.test(r.tela) && !/chave:/.test(r.tela), 'o sinal aparece com nome, e nao com a chave do servidor');
    await fechar();
  }

  console.log('\n=== 3 · A SEMANA COMECA NO DOMINGO CERTO, EM QUALQUER FUSO ===');
  for (const fuso of ['America/Sao_Paulo', 'Europe/Lisbon', 'America/New_York']) {
    const { pag, fechar } = await abrir('/app/agenda/', { fuso, quando: '2026-12-30T15:00:00Z' });
    await pag.waitForSelector('.dia-titulo');
    const d = await pag.evaluate(() => [...document.querySelectorAll('.dia-titulo')].map((e) => e.textContent.trim()));
    conferir(d.length === 7 && /domingo, 27/i.test(d[0]) && /hoje/i.test(d[3]) && /02 de janeiro/i.test(d[6]), fuso + ' ' + d[0] + ' / ' + d[3] + ' / ' + d[6]);
    await fechar();
  }

  console.log('\n=== 4 · TODA TELA COM ABAS MOSTRA QUAL ESTA ABERTA ===');
  for (const tela of ['/app/disparos/', '/app/propostas/', '/app/catalogo/', '/app/contas/']) {
    const { pag, fechar } = await abrir(tela);
    await pag.waitForSelector('.aba').catch(() => 0);
    const n = await pag.evaluate(() => { const a = [...document.querySelectorAll('.aba')]; return [a.length, a.filter((e) => getComputedStyle(e).backgroundImage !== 'none').length]; });
    conferir(n[0] > 1 && n[1] === 1, tela + ' uma aba acesa de ' + n[0]);
    await fechar();
  }

  console.log('\n=== 5 · O NUMERO TERMINA NO VALOR EXATO ===');
  {
    const { pag, fechar } = await abrir('/app/');
    await pag.waitForSelector('.heroi .val');
    const certo = await pag.waitForFunction(() => document.querySelector('.heroi-dono .val').textContent === 'R$ 262,3 mil', null, { timeout: 4000 }).then(() => true, () => false);
    await pag.waitForTimeout(200);
    const v = await pag.evaluate(() => [...document.querySelectorAll('.metrica .val')].map((e) => e.textContent));
    conferir(certo && v.indexOf('28') >= 0 && v.indexOf('79%') >= 0 && v[0] === 'R$ 262,3 mil', JSON.stringify(v));
    conferir(await pag.evaluate(() => /66%/.test(document.querySelector('.heroi-meta').textContent)), 'e a meta da conta aparece no bloco principal');
    await fechar();
  }

  console.log('\n=== 6 · A PARCELA DO SINAL NA PROPOSTA ===');
  {
    const { pag, fechar } = await abrir('/p/?t=prova-prova-prova');
    await pag.evaluate(() => {
      const f = document.createElement('div');
      f.innerHTML = '<div class="parcela sinal"><div class="q">Sinal</div><div class="v">1</div></div><div class="parcela"><div class="q">Entrega</div><div class="v">1</div></div>';
      f.id = 'prova'; document.body.appendChild(f);
    });
    const p = await pag.evaluate(() => [...document.querySelectorAll('#prova .parcela')].map((e) => { const c = getComputedStyle(e); return c.paddingTop + ' ' + c.paddingLeft; }));
    conferir(p[0] === p[1], 'a parcela do sinal tem o mesmo respiro das outras ' + JSON.stringify(p));
    await fechar();
  }

  console.log('\n=== 7 · O PEDIDO DE DOCUMENTO ROLA EM TELA BAIXA ===');
  {
    const { pag, fechar } = await abrir('/app/agenda/', { largura: 360, altura: 260 });
    await pag.evaluate(() => { window.Documento.pedir(); });
    await pag.waitForSelector('#docSalvar');
    const r = await pag.evaluate(async () => {
      let f = document.getElementById('docSalvar'); while (getComputedStyle(f).position !== 'fixed') f = f.parentElement;
      await Promise.all(f.getAnimations({ subtree: true }).map((a) => a.finished));
      f.scrollTop = 0;               // o foco no campo ja rola sozinho
      const topo = f.firstElementChild.getBoundingClientRect().top;
      f.scrollTop = 9999;
      return { topo, base: document.getElementById('docSalvar').getBoundingClientRect().bottom, h: innerHeight };
    });
    conferir(r.topo >= 0 && r.base <= r.h, 'o titulo comeca na tela e o botao se alcanca ' + JSON.stringify(r));
    await fechar();
  }

  console.log('\n=== 8 · O MODAL ABRE DO COMECO, MESMO COM FOCO NO CAMPO ===');
  {
    const { pag, fechar } = await abrir('/app/planos/', { largura: 390, altura: 700 });
    await pag.waitForFunction(() => !!window.Camadas);
    await pag.click('.topo-dir .btn-principal');
    await pag.waitForSelector('.gaveta.aberta .camada-fechar');
    await pag.waitForTimeout(600);
    const r = await pag.evaluate(() => { const g = document.querySelector('.gaveta.aberta'); return { rolado: g.scrollTop, cabe: g.scrollHeight <= g.clientHeight, titulo: g.querySelector('h2').getBoundingClientRect().top }; });
    conferir(!r.cabe && r.rolado === 0 && r.titulo > 0, 'o titulo do modal de plano aparece ' + JSON.stringify(r));
    await fechar();
  }

  await navegador.close();
  servidor.close();
  console.log(falhas ? '\nVERMELHO: ' + falhas + ' falha(s)\n' : '\nVERDE: a tela diz uma vez, e conta certo\n');
  process.exit(falhas ? 1 : 0);
}()).catch((e) => { console.log('\nVERMELHO: a suite morreu antes do fim: ' + (e && e.stack || e) + '\n'); process.exit(1); });

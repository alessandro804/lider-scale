// ═══════════════════════════════════════════════════════════════════════════
// QA · os avisos da Respondiva so aparecem com destino, e para quem decide
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ A PERGUNTA MAIS CARA E A PRIMEIRA: com o destino vazio, nada aparece.
//   Um anuncio com botao que nao leva a lugar nenhum iria para todo cliente.
//
// ★★★★ NAVEGADOR DE VERDADE, porque parte do que se cobra e layout: o convite
//   e o modal cabem no celular nas tres linguas, e jsdom nao mede largura.
//   O destino de prova entra trocando o arquivo no caminho, sem tocar nele.
//
// ★★★ Com PASTA_DE_FOTOS no ambiente, ela tambem grava as telas em PNG.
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

const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png' };
const DE_PROVA = 'https://destino-de-prova.example/integrar?a=1&b=2';
const FOTOS = process.env.PASTA_DE_FOTOS || '';

const LEAD = (id, nome) => ({ id, cnpj: String(id).repeat(7).slice(0, 14), razao_social: nome,
  nome_fantasia: nome, cnae_texto: 'Fabricacao de calcados', uf: 'MG', municipio: 'NOVA SERRANA',
  bairro: 'CENTRO', porte: '03', telefone: '37999990000', email: 'contato@exemplo.com.br',
  estado: 'novo', toques: 0, busca_id: 1, origem: 'receita_dados_abertos' });
const RESPOSTAS = {
  '/radar/base': { ok:true, faltam:[], pode_montar_lista:true, portes:{},
    base:{ pronta:true, pode_escolher_ramo:true, pode_escolher_cidade:true, tem:{} } },
  '/radar/buscas': { ok:true, buscas:[] },
  '/radar/moedas': { ok:true, saldo:{ total:1000, bonus:1000, comprado:0, do_mes:1000 } },
  '/radar/fila': { ok:true, canais:['whatsapp'], resultados:['enviado'], resumo:{ novos:2, leads:2 },
    leads:[LEAD(11, 'CALCADOS ALFA LTDA'), LEAD(22, 'BETA CALCADOS EIRELI')],
    existem:2, couberam:2, pagina:1, paginas:1 },
};

(async function () {
  console.log('\n═══ OS AVISOS DA RESPONDIVA SO COM DESTINO ═══\n');
  let chromium;
  try { ({ chromium } = require('playwright-core')); }
  catch (e) { console.log('PULADA: sem playwright-core\n'); process.exit(0); }
  const chrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .find((p) => fs.existsSync(p));
  if (!chrome) { console.log('PULADA: sem navegador instalado\n'); process.exit(0); }

  const pasta = raiz();
  const fonte = fs.readFileSync(path.join(pasta, 'app', 'assets', 'respondiva.js'), 'utf8');
  const LINHA = /const DESTINO = '[^']*';/;
  conferir(LINHA.test(fonte), 'o destino mora numa linha so do arquivo');
  const comDestino = (d) => fonte.replace(LINHA, () => "const DESTINO = '" + d + "';");

  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const arq = path.join(pasta, p);
    if (!arq.startsWith(pasta) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) {
      res.writeHead(404); return res.end();
    }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
    res.end(fs.readFileSync(arq));
  });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const casa = 'http://127.0.0.1:' + servidor.address().port;
  const navegador = await chromium.launch({ executablePath: chrome,
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });

  async function abrir({ destino, papel = 'dono', tela = '/app/leads/', largura = 1280, altura = 800,
                         lingua = 'pt', id = 1, situacao = { ok: true, ligada: false }, espera = 0 }) {
    const ctx = await navegador.newContext({ viewport: { width: largura, height: altura } });
    const pag = await ctx.newPage();
    pag.erros = [];
    pag.on('pageerror', (e) => pag.erros.push(e.message));
    await pag.route('**/*', async (rota) => {
      const u = new URL(rota.request().url());
      if (u.pathname.endsWith('/assets/respondiva.js')) {
        return rota.fulfill({ contentType: 'text/javascript', body: comDestino(destino) });
      }
      if (u.origin === casa) return rota.continue();
      if (u.pathname === '/respondiva/situacao') {
        pag.perguntas = (pag.perguntas || 0) + 1;
        if (espera) await new Promise((r) => setTimeout(r, espera));
        return rota.fulfill({ status: situacao ? 200 : 404, json: situacao || { ok: false },
          headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
      }
      if (u.hostname.startsWith('api.')) {
        const eu = { id, nome: 'Pessoa de Prova', email: 'a@b.c', papel, conta_id: 1 };
        const corpo = u.pathname === '/auth/eu' ? { ok: true, usuario: eu } : RESPOSTAS[u.pathname] || { ok: true };
        return rota.fulfill({ json: corpo, headers: { 'access-control-allow-origin': '*',
          'access-control-allow-headers': '*' } });
      }
      return rota.abort();
    });
    await pag.addInitScript(([p, l, i]) => {
      localStorage.setItem('scale_token', 'token-de-prova');
      localStorage.setItem('scale_usuario', JSON.stringify(
        { id: i, nome: 'Pessoa de Prova', email: 'a@b.c', papel: p, conta_id: 1 }));
      localStorage.setItem('scale_idioma', l);
    }, [papel, lingua, id]);
    await pag.goto(casa + tela);
    await pronta(pag, tela);
    return pag;
  }
  /* a tela desenhada E as respostas entregues: o modal so abre depois delas */
  const pronta = async (pag, tela) => {
    await pag.waitForSelector(tela === '/app/leads/' ? '.ferramentas' : '.sb-item', { state: 'attached' });
    await pag.waitForLoadState('networkidle');
  };
  const tem = async (pag, sel) => (await pag.locator(sel).count()) > 0;
  const foto = async (pag, nome) => {
    if (FOTOS) await pag.screenshot({ path: path.join(FOTOS, nome + '.png') });
  };

  // ── 1 · sem destino, ninguem ve nada ───────────────────────────────────
  for (const tela of ['/app/', '/app/leads/']) {
    const p = await abrir({ destino: '', tela });
    conferir(!(await tem(p, '#modalRespondiva.aberta')) && !(await tem(p, '#conviteRespondiva')),
      'sem destino, ' + tela + ' nao mostra nenhum dos dois');
    conferir(!p.erros.length, 'e ' + tela + ' abre sem erro' + (p.erros[0] ? ': ' + p.erros[0] : ''));
    await p.context().close();
  }

  // ── 2 · com destino, dono e gestor veem; closer e SDR nao ──────────────
  for (const [papel, ve] of [['dono', true], ['gestor', true], ['closer', false], ['sdr', false]]) {
    const p = await abrir({ destino: DE_PROVA, papel });
    conferir((await tem(p, '#modalRespondiva.aberta')) === ve && (await tem(p, '#conviteRespondiva')) === ve,
      papel + (ve ? ' ve os dois avisos' : ' nao ve nenhum'));
    await p.context().close();
  }

  // ── 3 · o modal fecha, nao volta, e o convite fica ─────────────────────
  {
    const p = await abrir({ destino: DE_PROVA });
    const link = p.locator('#btnConviteRespondiva');
    conferir((await link.getAttribute('href')) === DE_PROVA, 'o botao leva ao destino, com o endereco inteiro');
    conferir((await link.getAttribute('target')) === '_blank', 'e endereco de fora abre em outra aba');

    await p.reload(); await pronta(p, '/app/leads/');
    conferir(await tem(p, '#modalRespondiva.aberta'), 'recarregar sem ter fechado mostra o modal de novo');

    await p.keyboard.press('Escape');
    conferir(!(await tem(p, '#modalRespondiva.aberta')), 'Escape fecha o modal');
    await p.reload(); await pronta(p, '/app/leads/');
    conferir(!(await tem(p, '#modalRespondiva.aberta')), 'e depois de fechado ele nao volta');
    conferir(await tem(p, '#conviteRespondiva'), 'mas o convite da tela de Leads continua');

    await p.click('[data-vista="mensagens"]');
    conferir((await p.locator('#conviteRespondiva').count()) === 1, 'e continua na vista de mensagens, uma vez so');
    conferir((await p.locator('#conviteRespondiva .aviso, #conviteRespondiva.aviso').count()) === 0,
      'e ele nao e uma .aviso, entao nao rouba a rolagem da resposta ao clique');
    conferir(!p.erros.length, 'nenhum erro no caminho' + (p.erros[0] ? ': ' + p.erros[0] : ''));
    await p.context().close();
  }
  {
    const p = await abrir({ destino: DE_PROVA });
    await p.click('#btnRespDepois');
    conferir(!(await tem(p, '#modalRespondiva.aberta')), 'o botao Agora nao fecha o modal');
    await p.waitForSelector('#modalRespondiva', { state: 'detached' });
    await p.evaluate(() => { localStorage.removeItem('scale_aviso_respondiva_1'); Respondiva.abrirModal(); });
    await p.click('#modalRespondiva .camada-fechar');
    conferir(!(await tem(p, '#modalRespondiva.aberta')), 'e o fechar do canto tambem');
    await p.context().close();
  }
  {
    const p = await abrir({ destino: '/app/conexoes/', tela: '/app/' });
    conferir(await tem(p, '#modalRespondiva.aberta'), 'o modal tambem aparece no Inicio');
    conferir((await p.locator('#btnRespIntegrar').getAttribute('target')) === null,
      'e destino dentro do painel abre na mesma aba');
    await p.context().close();
  }

  // ── 3b · quem ja ligou nao recebe convite, e a falha nao esconde nada ──
  /* a resposta atrasada prova a troca do convite que ja estava na tela */
  for (const espera of [0, 900]) {
    const p = await abrir({ destino: DE_PROVA, situacao: { ok: true, ligada: true }, espera });
    conferir(!(await tem(p, '#modalRespondiva.aberta')) && !(await tem(p, '#btnConviteRespondiva')),
      'conta ligada nao ve modal nem convite' + (espera ? ', mesmo com a resposta atrasada' : ''));
    conferir((await p.locator('#btnVerRespondiva').getAttribute('href')) === '/app/respondiva/',
      'e ve o atalho para a ligacao');
    await p.click('[data-vista="mensagens"]');
    conferir(await tem(p, '#btnVerRespondiva') && p.perguntas === 1, 'que sobrevive ao redesenho, com uma pergunta so');
    await foto(p, 'leads-ligada');
    await p.context().close();
  }
  {
    const p = await abrir({ destino: DE_PROVA, situacao: null });
    conferir(await tem(p, '#modalRespondiva.aberta') && await tem(p, '#btnConviteRespondiva') && !p.erros.length,
      'sem a rota no ar, o modal e o convite aparecem como antes');
    await p.context().close();
  }
  {
    const p = await abrir({ destino: '' });
    conferir(!p.perguntas, 'e com o destino vazio a tela nem pergunta');
    await p.context().close();
  }

  // ── 4 · cabe, nas tres linguas, no computador e no celular ─────────────
  const titulos = new Set();
  for (const lingua of ['pt', 'en', 'es']) {
    for (const [nome, largura, altura] of [['computador', 1280, 800], ['celular', 390, 780]]) {
      const p = await abrir({ destino: DE_PROVA, lingua, largura, altura });
      titulos.add(await p.locator('#respTitulo').textContent());
      const medir = (sel) => p.evaluate((s) => {
        const e = document.querySelector(s), c = e.getBoundingClientRect();
        return { cabe: c.left >= 0 && c.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1
                   && document.documentElement.scrollWidth <= innerWidth,
                 crua: /resp\./.test(e.textContent), altura: Math.round(c.height) };
      }, sel);
      await p.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity));
      const m = await medir('#modalRespondiva .gaveta-folha');
      const botoes = await p.locator('#btnRespIntegrar').boundingBox();
      await foto(p, 'modal-' + nome + '-' + lingua);
      await p.click('#btnRespDepois');
      await p.waitForSelector('#modalRespondiva', { state: 'detached' });
      const c = await medir('#conviteRespondiva');
      await foto(p, 'leads-' + nome + '-' + lingua);
      conferir(m.cabe && !m.crua && botoes.y + botoes.height <= altura,
        lingua + ', ' + nome + ': o modal cabe e o botao esta na tela');
      conferir(c.cabe && !c.crua && c.altura <= 190,
        lingua + ', ' + nome + ': o convite cabe (' + c.altura + 'px de altura)');
      await p.context().close();
    }
  }
  conferir(titulos.size === 3, 'o titulo do modal muda nas tres linguas');

  await navegador.close();
  servidor.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nTUDO CERTO\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

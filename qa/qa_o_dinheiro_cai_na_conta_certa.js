// QA · o saldo se cobra, o dono liga o proprio recebimento e escreve a comissao
// ★★★★ LEVA 136. O servidor e de mentira aqui; quem confere o banco, o Asaas e o
//   acesso sao as tres suites novas do backend. Isto confere que a tela leva a
//   pessoa ate o fim, nas tres linguas e nas tres larguras.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { raiz } = require('./raiz');
let falhas = 0; const conferir = (c, m, extra) => { console.log((c ? '  ok     ' : '  FALHA  ') + m + (c || extra === undefined ? '' : '  ' + JSON.stringify(extra).slice(0, 200))); if (!c) falhas++; };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const RUIM = '<img src=x onerror=window.furou=1>';
const CHAVE = '$aact_prod_' + 'x'.repeat(40) + 'ZZ99';
const AGORA = '2026-12-30T12:00:00Z';

(async () => {
  console.log('\n═══ O DINHEIRO CAI NA CONTA CERTA ═══\n');
  let chromium; try { ({ chromium } = require('playwright-core')); } catch (e) { chromium = null; }
  const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium'].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
  if (!chromium || !exe) { console.log('PULADA: precisa de playwright-core e Chrome'); process.exit(0); }
  const sv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; const a = path.join(raiz(), p);
    if (!fs.existsSync(a) || fs.statSync(a).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(a)] || 'application/octet-stream' }); r.end(fs.readFileSync(a)); });
  await new Promise((r) => sv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + sv.address().port;
  const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });

  async function sala(larg, lingua, papel, responder) {
    const quem = larg + ' ' + lingua + ' ' + papel + ': ';
    const eu = { id: 7, nome: 'Livia', email: 'livia@exemplo.com.br', papel, conta_id: 3 };
    const pedidos = []; const estouros = [];
    const cx = await b.newContext({ viewport: { width: larg, height: 860 }, reducedMotion: 'reduce', locale: { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[lingua] });
    const pg = await cx.newPage(); pg.setDefaultTimeout(8000); pg.on('pageerror', (e) => estouros.push(e.message));
    await pg.addInitScript(({ l, u }) => { localStorage.scale_idioma = l; localStorage.scale_token = 'x'; localStorage.scale_usuario = JSON.stringify(u); }, { l: lingua, u: eu });
    await pg.route((u) => !u.href.startsWith(base), async (rt) => {
      const q = rt.request(), u = new URL(q.url()); if (!/^api\.scale/.test(u.hostname)) return rt.abort();
      const h = { 'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': '*, PATCH, DELETE' };
      const manda = (s, o) => rt.fulfill({ status: s, headers: h, contentType: 'application/json', body: JSON.stringify(o) });
      if (q.method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: h });
      if (u.pathname === '/auth/eu') return manda(200, { ok: true, usuario: eu, completar: [], conta: null, validade: null });
      const corpo = q.postData() ? JSON.parse(q.postData()) : null;
      if (q.method() !== 'GET') pedidos.push([q.method() + ' ' + u.pathname, corpo]);
      const r = responder(q.method(), u.pathname, corpo, u);
      return Array.isArray(r) ? manda(r[0], r[1]) : manda(200, Object.assign({ ok: true }, r || {}));
    });
    const inteira = async (onde) => conferir(await pg.evaluate(() => {
      const caixas = [document.documentElement].concat([...document.querySelectorAll('.gaveta.aberta .gaveta-folha')]);
      return caixas.every((c) => c.scrollWidth <= c.clientWidth + 1) && !/\b(rec|com|fe|pl)\.[a-z_]+|\{\{|undefined|NaN|null/.test(document.body.innerText);
    }), quem + onde + ' cabe na tela e nao sobra chave crua', await pg.evaluate(() => (document.body.innerText.match(/.{0,30}(\b(rec|com|fe|pl)\.[a-z_]+|\{\{|undefined|NaN|null).{0,20}/) || [document.documentElement.scrollWidth])[0]));
    const foto = async (n) => { if (process.env.FOTOS) await pg.screenshot({ path: process.env.FOTOS + '/' + n + '-' + larg + '-' + lingua + '.png', fullPage: true }); };
    const fim = async () => { conferir(!estouros.length && !(await pg.evaluate(() => window.furou)), quem + 'sem erro na tela, e nome de fora entra como TEXTO', estouros); await cx.close(); };
    return { pg, quem, pedidos, inteira, foto, fim };
  }

  // ── 1. o saldo, no painel de fechamento ──────────────────────────────────
  async function saldo(larg, lingua, papel, ligado) {
    const P = [{ id: 1, nome: 'Sinal', valor_centavos: 30000, eh_sinal: true }, { id: 2, nome: 'Entrega ' + RUIM, valor_centavos: 70000 }];
    const estado = { pagas: [1], cobranca: null, ligado };
    const fechamento = () => {
      const prox = P.find((x) => !estado.pagas.includes(x.id)); const atual = estado.cobranca && prox ? prox : P.filter((x) => estado.pagas.includes(x.id)).pop();
      const pago = estado.pagas.includes(atual.id);
      return { fechamento: { proposta: { id: 5, versao: 1, estado: 'aceita', total_centavos: 100000 }, aceite: { aceita_em: AGORA, nome: 'Ana' },
        sinal: { nome: atual.nome, valor_centavos: atual.valor_centavos, pago, pago_em: pago ? AGORA : null, eh_saldo: atual.id === 2 },
        parcelas: P.map((x) => Object.assign({ pago: estado.pagas.includes(x.id), pago_em: estado.pagas.includes(x.id) ? AGORA : null }, x)),
        proxima_id: prox ? prox.id : null, cobranca: pago ? null : estado.cobranca, carimbos: {}, formas: { pix: estado.ligado, cartao: estado.ligado, ligado: estado.ligado }, pode_avisar: !!estado.cobranca } };
    };
    let recusar = true;
    const s = await sala(larg, lingua, papel, (m, c, corpo) => {
      if (c === '/propostas') return { propostas: [{ id: 5, versao: 1, estado: 'aceita', classe: 'aceita', cliente_empresa: 'Bela Casa', total_centavos: 100000, aceita_em: AGORA, aberturas: 1 }], abas: { aceita: { existem: 1, couberam: 1 } } };
      if (c === '/propostas/5') return { proposta: { id: 5, versao: 1, estado: 'aceita', total_centavos: 100000, aceita_em: AGORA, aceite_nome: 'Ana', token: 'abc' }, itens: [{ produto_nome: 'Loja', preco_centavos: 100000, quantidade: 1 }], parcelas: P };
      if (c === '/propostas/5/fechamento') return fechamento();
      if (c === '/propostas/5/cobrar') {
        if (recusar) { recusar = false; return [409, { ok: false, codigo: 'parcela-mudou', erro: 'EM PORTUGUES' }]; }
        estado.cobranca = { estado: 'aguardando', forma: 'pix', copia_e_cola: '000201prova', pedida_por: 'Livia' }; return { cobranca: estado.cobranca };
      }
      return {};
    });
    const { pg, quem } = s;
    await pg.goto(base + '/app/propostas/?id=5');
    await pg.waitForSelector('#fechamento .fe-pago');
    conferir(await pg.textContent('[data-parcela="1"] .pl-entrou') !== '' && await pg.textContent('[data-parcela="2"] .pl-entrou') === '', quem + 'a lista diz qual parcela ja entrou, e so ela');
    if (!ligado) {
      const txt = await pg.textContent('.fe-proxima'); const passos = await pg.$$eval('.fe-liga li', (l) => l.length); const link = await pg.$('.fe-proxima a[href="/app/recebimento/"]');
      conferir(papel === 'dono' ? passos === 3 && !!link : !passos && !link && txt.length > 60, quem + 'sem recebimento ligado, ' + (papel === 'dono' ? 'o dono le os passos e tem a porta' : 'quem vende sabe a quem pedir'), txt);
      conferir(!(await pg.$('#fePix')) && !(await pg.$('#feCartao')), quem + 'e nao ha botao que so recusa');
      await s.inteira('a gaveta'); await s.foto('sem-recebimento'); return s.fim();
    }
    conferir(/700/.test(await pg.textContent('.fe-proxima')) && !/sinal|deposit|anticipo/i.test(await pg.textContent('#fePix')), quem + 'pago o sinal, o saldo aparece para cobrar, com o nome certo');
    await s.inteira('a gaveta'); await s.foto('saldo');
    await pg.click('#fePix'); await pg.waitForSelector('#feAviso .aviso-erro');
    conferir(!/EM PORTUGUES/.test(await pg.textContent('#feAviso')) && await pg.isEnabled('#fePix'), quem + 'a recusa aparece na lingua da tela, e da para tentar de novo');
    await pg.click('#fePix'); await pg.waitForSelector('#feCodigo');
    conferir(s.pedidos.every((p) => p[0] !== 'POST /propostas/5/cobrar' || p[1].parcela_id === 2), quem + 'a cobranca diz qual parcela a tela mostrava', s.pedidos);
    estado.pagas.push(2);
    await pg.waitForSelector('#fechamento .fe-pago');
    conferir(await pg.textContent('[data-parcela="2"] .pl-entrou') !== '' && !(await pg.$('.fe-proxima')), quem + 'o pagamento chega sozinho, e nao sobra nada para cobrar');
    await s.fim();
  }

  // ── 2. ligar o proprio recebimento ───────────────────────────────────────
  async function ligar(larg, lingua) {
    let lig = null; let recusas = ['senha-errada', 'chave-recusada']; let anteriores = []; let conferidas = 0;
    const s = await sala(larg, lingua, 'dono', (m, c, corpo) => {
      const estado = () => ({ recebimento: { casa: false, ligacao: lig, pede_senha: true, anteriores } });
      if (c === '/recebimento/conta' && m === 'GET') return estado();
      if (c === '/recebimento/conta') {
        if (recusas.length) return [400, { ok: false, codigo: recusas.shift(), erro: 'EM PORTUGUES' }];
        if (lig) anteriores = [Object.assign({}, lig, { encerrado_em: AGORA })];
        lig = { provedor: 'asaas', titular: 'Loja ' + RUIM, chave_final: corpo.chave.slice(-4), pix_com_chave: false, ligado_em: AGORA, conferido_em: AGORA, falha: null };
        return estado();
      }
      if (c.endsWith('/conferir')) {
        conferidas++; if (conferidas === 1) { lig.pix_com_chave = true; return Object.assign({ consertou: true }, estado()); }
        lig.falha = 'chave-recusada'; return [400, { ok: false, codigo: 'chave-recusada', erro: 'EM PORTUGUES' }];
      }
      if (c.endsWith('/desligar')) { anteriores = [Object.assign({}, lig, { encerrado_em: AGORA })]; lig = null; return estado(); }
      return {};
    });
    const { pg, quem } = s; const erroNaTela = () => pg.waitForSelector('#area .aviso-erro').then((e) => e.textContent());
    await pg.goto(base + '/app/recebimento/'); await pg.waitForSelector('#formChave');
    conferir(await pg.$$eval('.rl-passos li', (l) => l.length) === 4 && !(await pg.$('#arq')), quem + 'quem ainda nao ligou ve o passo a passo, e nao o certificado da casa');
    conferir(await pg.$$eval('#sidebar a[href*="recebimento"], #sidebar [data-tela="recebimento"]', (l) => l.length) > 0, quem + 'e o item esta no menu de todo dono');
    await s.inteira('o passo a passo'); await s.foto('ligar');
    await pg.click('#btLigar'); await erroNaTela();
    conferir(!s.pedidos.length, quem + 'sem chave nao chama ninguem');
    await pg.fill('#chaveAsaas', CHAVE); await pg.fill('#senhaMinha', 'errada'); await pg.click('#btLigar'); await pg.waitForFunction(() => document.querySelector('#senhaMinha') && document.querySelector('#senhaMinha').value === '' && !document.querySelector('#btLigar').disabled);
    conferir(!/EM PORTUGUES/.test(await erroNaTela()) && await pg.inputValue('#chaveAsaas') === CHAVE, quem + 'senha errada: motivo na lingua da tela, e a chave digitada fica');
    conferir(await pg.evaluate(() => document.querySelector('#area > .aviso, #area .aviso').classList.contains('aviso-erro')), quem + 'o erro vem primeiro');
    await pg.fill('#senhaMinha', 'certa'); await pg.click('#btLigar'); await pg.waitForFunction(() => !document.querySelector('#btLigar').disabled);
    await pg.fill('#senhaMinha', 'certa'); await pg.press('#senhaMinha', 'Enter'); await pg.waitForSelector('#btConferirConta');
    const corpo = await pg.textContent('#area');
    conferir(/ZZ99/.test(corpo) && !(await pg.content()).includes(CHAVE) && !(await pg.$('#formChave')), quem + 'ligou: so o final da chave aparece, e o formulario sai');
    conferir(!!(await pg.$('.aviso-atencao')), quem + 'conta sem chave Pix recebe o passo a passo');
    await s.inteira('a conta ligada'); await s.foto('ligada');
    await pg.click('#btConferirConta'); await pg.waitForFunction(() => !document.querySelector('.aviso-atencao'));
    await pg.click('#btConferirConta'); await pg.waitForSelector('.et-recusada');
    conferir(true, quem + 'conferir conserta, e a chave recusada aparece parada'); await s.foto('parada');
    await pg.click('#btTrocar'); await pg.fill('#chaveAsaas', CHAVE.slice(0, -4) + 'NOVA'); await pg.fill('#senhaMinha', 'certa'); await pg.click('#btLigar');
    await pg.waitForFunction(() => /NOVA/.test(document.querySelector('.dados').textContent));
    conferir(/ZZ99/.test(await pg.textContent('#area')), quem + 'trocou, e a anterior fica na lista');
    const antes = s.pedidos.length; await pg.click('#btDesligar');
    conferir(s.pedidos.length === antes && await pg.isVisible('#btDesligarSim'), quem + 'desligar pergunta antes'); await s.inteira('a pergunta');
    await pg.click('#btDesligarSim'); await pg.waitForSelector('#formChave');
    conferir(s.pedidos[antes][0] === 'POST /recebimento/conta/desligar' && await pg.inputValue('#chaveAsaas') === '', quem + 'desligou, e nao sobra chave no campo');
    await s.fim();
  }
  async function casa() {
    const s = await sala(1280, 'pt', 'dono', (m, c) => c === '/recebimento/conta' ? { recebimento: { casa: true, ligacao: null, anteriores: [] } } : { certificado: {}, sicoob: {}, asaas: {}, historico: [] });
    await s.pg.goto(base + '/app/recebimento/'); await s.pg.waitForSelector('#arq', { state: 'attached' });
    conferir(!(await s.pg.$('#formChave')), s.quem + 'a conta da casa continua com o certificado'); await s.fim();
  }

  // ── 3. as regras de comissao ─────────────────────────────────────────────
  async function regras(larg, lingua, papel) {
    let lista = []; let n = 0; const dono = papel === 'dono';
    if (!dono) lista = [{ id: 9, produto_id: null, papel_na_venda: 'closer', evento: 'parcela_recebida', tipo: 'percentual', percentual: '7.50' }];
    const s = await sala(larg, lingua, papel, (m, c, corpo) => {
      if (c === '/comissoes/regras' && m === 'GET') return { regras: lista, pode_escrever: dono, produtos: dono ? [{ id: 4, nome: 'Loja ' + RUIM }] : [] };
      if (c === '/comissoes/regras') { lista = lista.concat(Object.assign({ id: ++n, tipo: corpo.percentual != null ? 'percentual' : 'fixo', produto: corpo.produto_id ? 'Loja ' + RUIM : null }, corpo)); return { trocou: false, regras: lista }; }
      if (m === 'DELETE') { lista = lista.filter((r) => r.id !== Number(c.split('/').pop())); return { regras: lista }; }
      if (c.endsWith('/ajuste')) return { valor_centavos: 5000, para: { nome: 'Bia' } };
      if (c === '/comissoes') return { comissoes: [{ id: 3, usuario_id: 1, estado: 'a_pagar', evento: 'parcela_recebida', papel_na_venda: 'closer', pessoa: 'Ana', valor_centavos: 5000, base_centavos: 100000, criada_em: AGORA, regra: { tipo: 'percentual', percentual: 5 } }], resumo: [], equipe: [{ id: 2, nome: 'Bia', papel: 'closer' }] };
      return {};
    });
    const { pg, quem } = s; await pg.goto(base + '/app/comissoes/'); await pg.waitForSelector('.com');
    if (papel === 'closer') { await pg.waitForTimeout(300); conferir(!(await pg.$('[data-aba="regras"]')) && !(await pg.$('[data-ir-regras]')), quem + 'quem vende nao ve as regras'); return s.fim(); }
    if (!dono) {
      await pg.click('[data-aba="regras"]'); await pg.waitForSelector('.rg');
      conferir(/7[.,]5%/.test(await pg.textContent('.rg')) && !(await pg.$('#formRegra')) && !(await pg.$('[data-encerrar]')), quem + 'gestor le a regra e nao escreve'); await s.inteira('a aba'); return s.fim();
    }
    await pg.click('[data-ajustar="3"]'); await pg.fill('#aj_motivo3', 'dividir'); await pg.click('[data-lancar-ajuste]'); await pg.waitForSelector('.aviso-certo');
    conferir(/Bia/.test(await pg.textContent('.aviso-certo')) && !(await pg.$('.aviso-erro')), quem + 'o ajuste lancado diz que deu certo');
    await pg.click('[data-ir-regras]'); await pg.waitForSelector('#formRegra');
    const salvar = async (quando, valor, produto) => { await pg.selectOption('#rgQuando', quando); if (produto) await pg.selectOption('#rgProduto', produto); await pg.fill('#rgValor', valor); await pg.click('#btRegra'); await pg.waitForSelector('#area .aviso-certo, #area .aviso-erro'); };
    await s.inteira('o formulario'); await s.foto('regras-vazia');
    await salvar('parcela_recebida.closer', '0'); await salvar('parcela_recebida.closer', '101'); await salvar('parcela_recebida.closer', '5abc'); await salvar('reuniao_qualificada.sdr', '0'); await salvar('reuniao_qualificada.sdr', '');
    conferir(!s.pedidos.some((p) => /regras/.test(p[0])), quem + 'zero para todos, mais de cem e letra nao saem da tela', s.pedidos);
    await salvar('parcela_recebida.closer', '7,5');
    conferir(!(await pg.$('.aviso-erro')) && await pg.inputValue('#rgValor') === '', quem + 'salvou, e o campo limpa');
    await salvar('parcela_recebida.sdr', '0', '4'); await salvar('reuniao_qualificada.sdr', '1.050,00');
    const m = s.pedidos.filter((p) => p[0] === 'POST /comissoes/regras').map((p) => p[1]);
    conferir(JSON.stringify(m) === JSON.stringify([{ evento: 'parcela_recebida', papel_na_venda: 'closer', percentual: 7.5 }, { evento: 'parcela_recebida', papel_na_venda: 'sdr', produto_id: 4, percentual: 0 }, { evento: 'reuniao_qualificada', papel_na_venda: 'sdr', valor_centavos: 105000 }]), quem + 'percentual em numero, dinheiro em centavos, produto so onde vale', m);
    await s.inteira('a lista'); await s.foto('regras');
    await pg.click('[data-encerrar="1"]'); conferir(await pg.isVisible('[data-encerrar-sim]') && !s.pedidos.some((p) => /DELETE/.test(p[0])), quem + 'encerrar pergunta antes');
    await pg.click('[data-encerrar-sim]'); await pg.waitForFunction(() => document.querySelectorAll('[data-encerrar]').length === 2); conferir(true, quem + 'e encerra so aquela');
    await s.fim();
  }

  // ── 4. as paginas que o cliente final abre ───────────────────────────────
  async function cliente(larg, lingua) {
    let formas = { pix: true, cartao: false }; let saldoNaTela = true;
    const s = await sala(larg, lingua, 'dono', (m, c) => {
      const sinal = { nome: 'Entrega ' + RUIM, valor: 'R$ 700,00', pago: false, eh_saldo: saldoNaTela };
      const pag = { pode: true, valor_centavos: 70000, recebido_em: null, eh_saldo: saldoNaTela, nome: sinal.nome, formas, cobranca: null };
      if (c.endsWith('/pagar')) return [503, { ok: false, codigo: 'sem-recebimento', erro: 'EM PORTUGUES' }];
      if (c === '/p/abc/pagamento') return { aceita: true, sinal, cobranca: null, formas };
      if (c === '/p/abc') return { proposta: { estado: 'aceita', versao: 1, aceita_em: AGORA, aceite_nome: 'Ana', enviada_em: AGORA, validade_em: '2030-01-10T12:00:00Z', de: { nome: 'Loja' }, cliente: { nome: 'Ana' }, total: 'R$ 1.000,00', itens: [{ nome: 'Loja', quantidade: 1, preco: 'R$ 1.000,00', total: 'R$ 1.000,00' }], parcelas: [] } };
      if (c === '/c/abc') return { contrato: { numero: 'C-1', versao: 1, titulo: 'Contrato', corpo: 'TEXTO', impressao: 'x', total: 'R$ 1.000,00', de: { nome: 'Loja', documento: '1' }, para: { nome: 'Ana', documento: '2' }, assinado_em: AGORA, assinante_nome: 'Ana', assinante_documento: '1' }, pagamento: pag };
      return {};
    });
    const { pg, quem } = s;
    for (const [url, caixa] of [['/p/?t=abc', '#caixaSinal .sinal'], ['/c/?t=abc', '.pagar']]) {
      formas = { pix: true, cartao: false }; saldoNaTela = true;
      await pg.goto(base + url); await pg.waitForSelector(caixa); const txt = await pg.textContent(caixa);
      conferir(/Entrega/.test(txt) && !/sinal|deposit|anticipo|primeir|first|primer/i.test(txt), quem + url[1] + ': o saldo tem o nome da parcela, e nao diz sinal', txt);
      conferir(!!(await pg.$('#btnPix')) && !(await pg.$('#btnCartao')), quem + url[1] + ': so aparece a forma que funciona'); await s.inteira(url[1]); await s.foto('cliente-' + url[1]);
      await pg.click('#btnPix'); await pg.waitForSelector(url[1] === 'p' ? '#erroSinal > *' : '#pagarAviso > *');
      conferir(!/EM PORTUGUES/.test(await pg.textContent(caixa)), quem + url[1] + ': a recusa vem na lingua do cliente');
      conferir(!(await pg.$(caixa + ' img')) && !(await pg.evaluate(() => window.furou)), quem + url[1] + ': o nome da parcela entra como TEXTO');
      formas = { pix: false, cartao: false }; saldoNaTela = false;
      await pg.reload(); await pg.waitForSelector(caixa); await pg.waitForTimeout(100);
      conferir(!(await pg.$('#btnPix')) && !(await pg.$('#btnCartao')) && (await pg.textContent(caixa)).length > 80, quem + url[1] + ': sem recebimento ligado, orienta em vez de oferecer botao'); await s.foto('cliente-sem-' + url[1]);
    }
    await s.fim();
  }

  const tudo = [saldo(1280, 'pt', 'dono', true), saldo(390, 'es', 'closer', true), saldo(320, 'en', 'dono', false), saldo(390, 'es', 'closer', false),
    ligar(1280, 'pt'), ligar(390, 'es'), ligar(320, 'en'), casa(),
    regras(1280, 'pt', 'dono'), regras(390, 'es', 'dono'), regras(320, 'en', 'dono'), regras(390, 'en', 'gestor'), regras(1280, 'pt', 'closer'),
    cliente(1280, 'pt'), cliente(390, 'es'), cliente(320, 'en')];
  const fins = await Promise.allSettled(tudo.map((p) => p));
  fins.forEach((f) => { if (f.status === 'rejected') conferir(false, 'parou no meio: ' + String(f.reason && f.reason.stack).slice(0, 500)); });
  await b.close(); sv.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nVERDE: o dinheiro cai na conta certa\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log('  FALHA  a suite parou: ' + e.message); process.exit(1); });

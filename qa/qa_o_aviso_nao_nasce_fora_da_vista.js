// ═══════════════════════════════════════════════════════════════════════════
// QA · o aviso nao nasce fora da vista, em NENHUMA tela
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTA SUITE FOI REESCRITA NA LEVA 97, e o motivo vale mais que ela.
//   Na 88 ela cobrava tres ajudantes de UMA tela, e eu disse que aquilo
//   consertava o sistema. Nao consertava: so `oportunidades` e `login` tem
//   aqueles ajudantes. As outras dezenove telas tem cada uma a sua propria
//   `caixa()`, e nenhuma levava o aviso para a vista.
//
//   A suite estava verde o tempo todo, porque ela so olhava onde o conserto
//   tinha sido feito. **Suite que confirma o conserto em vez de cobrar a
//   regra e pior que suite nenhuma**: ela da por resolvido o que continua
//   quebrado em volta.
//
//   O defeito reapareceu na cara, na tela de contratos: o sistema recusou um
//   envio com uma caixa vermelha correta, no topo de um modal alto, com o
//   botao la embaixo. Para quem clicou, nao aconteceu nada.
//
// ★★★★★ ENTAO O QUE SE COBRA AQUI MUDOU DE LUGAR: nao e mais "aquela tela
//   chama aquela funcao", e "TODA tela que desenha aviso carrega o mecanismo,
//   e o mecanismo funciona".
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');
const { esperarPor } = require('./esperar');

let falhas = 0;
const ok = (m) => console.log('  ok     ' + m);
const mal = (m) => { falhas++; console.log('  FALHA  ' + m); };

const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
                '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon' };

function todasAsTelas(pasta) {
  const achados = [];
  const app = path.join(pasta, 'app');
  const anda = (dir) => {
    for (const nome of fs.readdirSync(dir)) {
      const cheio = path.join(dir, nome);
      if (fs.statSync(cheio).isDirectory()) anda(cheio);
      else if (nome === 'index.html') achados.push(cheio);
    }
  };
  anda(app);
  return achados.sort();
}

(async function () {
  console.log('\n═══ O AVISO NAO NASCE FORA DA VISTA, EM NENHUMA TELA ═══\n');
  const pasta = raiz();

  // ── 1 · toda tela que desenha aviso carrega o mecanismo ────────────────
  /* ★★★★★ ESTA E A CONFERENCIA QUE A VERSAO ANTIGA NAO TINHA, e e a que
     pegaria o erro da leva 88. Ela nao pergunta se a tela X esta certa:
     pergunta se SOBROU alguma tela de fora. */
  const semMecanismo = [];
  let comAviso = 0;
  for (const tela of todasAsTelas(pasta)) {
    const s = fs.readFileSync(tela, 'utf8');
    if (s.indexOf('class="aviso') < 0 && s.indexOf('aviso aviso-') < 0) continue;
    comAviso++;
    if (s.indexOf('assets/aviso.js') < 0) semMecanismo.push(path.relative(pasta, tela));
  }
  if (!comAviso) mal('nao achei tela nenhuma desenhando aviso, o que e suspeito');
  else if (semMecanismo.length) {
    for (const t of semMecanismo.slice(0, 6)) mal(t + ' desenha aviso e nao carrega assets/aviso.js');
  } else {
    ok('as ' + comAviso + ' telas que desenham aviso carregam o mecanismo');
  }

  // ── 2 · o mecanismo funciona numa tela de verdade ──────────────────────
  let JSDOM, VirtualConsole;
  try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
  catch (e) { console.log('\nPULADA: sem jsdom\n'); process.exit(falhas ? 1 : 0); }

  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const arq = path.join(pasta, p);
    if (!arq.startsWith(pasta) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) {
      res.writeHead(404); return res.end('nao achei');
    }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
    res.end(fs.readFileSync(arq));
  });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const porta = servidor.address().port;

  /* ★★★ A tela escolhida e CONTRATOS, de proposito: foi nela que o defeito
     reapareceu depois de a 88 dizer que estava resolvido. */
  const html = await new Promise((r) => {
    http.get('http://127.0.0.1:' + porta + '/app/contratos/', (s) => {
      let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
    });
  });

  const rolagens = [];
  const dom = new JSDOM(html, {
    url: 'http://127.0.0.1:' + porta + '/app/contratos/',
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
    beforeParse(j) {
      j.localStorage.setItem('scale_token', 'token-de-prova');
      j.localStorage.setItem('scale_usuario', JSON.stringify(
        { id:1, nome:'A', email:'a@b.c', papel:'dono', conta_id:1 }));
      j.matchMedia = j.matchMedia || function () {
        return { matches:false, addListener(){}, removeListener(){},
                 addEventListener(){}, removeEventListener(){} };
      };
      /* o jsdom nao tem rolagem; este e o nosso, so para anotar */
      j.Element.prototype.scrollIntoView = function (opcoes) {
        rolagens.push({ classe: this.className, opcoes: opcoes });
      };
      const EU = { id:1, nome:'A', email:'a@b.c', papel:'dono', conta_id:1 };
      j.fetch = async (u) => {
        const rota = String(u).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
        const corpo = rota === '/auth/eu' ? { ok:true, usuario: EU } : { ok:true };
        return { ok:true, status:200, json: async () => corpo, text: async () => JSON.stringify(corpo) };
      };
    },
  });

  const w = dom.window, d = w.document;
  const pronto = await esperarPor(() => w.avisoNaVista && w.avisoNaVista.ligado);
  if (!pronto.ok) {
    mal('assets/aviso.js nao ligou em ' + pronto.esperou + 'ms');
    dom.window.close(); servidor.close();
    console.log('\n' + falhas + ' FALHA(S)\n'); process.exit(1);
  }
  ok('o mecanismo ligou na tela de contratos');

  const nasceUmAviso = () => {
    const caixa = d.createElement('div');
    caixa.className = 'aviso aviso-erro';
    caixa.textContent = 'aviso de prova';
    d.body.appendChild(caixa);
    return caixa;
  };

  // ── 2a · sem toque recente, nao mexe na tela ───────────────────────────
  /* ★★★★ Aviso que ja estava na pagina quando ela abriu nao e resposta a
     nada: puxar a tela para ele arrancaria a pagina de quem acabou de
     chegar. */
  rolagens.length = 0;
  nasceUmAviso();
  await esperarPor(() => false, { limite: 250, intervalo: 50 });
  if (rolagens.length === 0) ok('sem toque recente: o aviso aparece e nao arrasta ninguem');
  else mal('rolou sem ninguem ter tocado na tela: isso incomoda no carregamento');

  // ── 2b · depois de um clique, leva para a vista ────────────────────────
  rolagens.length = 0;
  d.body.dispatchEvent(new w.Event('click', { bubbles: true }));
  nasceUmAviso();
  const rolou = await esperarPor(() => rolagens.length > 0, { limite: 2000 });
  if (!rolou.ok) {
    mal('depois do clique o aviso NAO foi levado para a vista: e o defeito da 88, de volta');
  } else {
    ok('depois do clique o aviso e levado para a vista');
    const o = rolagens[rolagens.length - 1].opcoes;
    /* ★★★ `block: nearest` e o que faz isto nao atrapalhar: se o aviso ja
       esta visivel, nada se move. */
    if (o && o.block === 'nearest') ok('rola com block nearest, entao aviso ja visivel nao mexe na tela');
    else mal('rolou sem block nearest: mexe na tela mesmo com o aviso ja visivel');
  }

  // ── 2c · passada a janela, volta a nao arrastar ────────────────────────
  /* ★★★★★ ESTA E A CONFERENCIA QUE PROTEGE A DECISAO. O gatilho e "houve
     toque AGORA", e nao "ja houve toque algum dia". Varias telas perguntam
     ao servidor sozinhas e desenham caixa quando a resposta muda: com o
     gatilho eterno, um aviso de segundo plano puxaria a tela da pessoa meia
     hora depois do ultimo clique. */
  const janela = w.avisoNaVista.JANELA_MS;
  if (!(janela > 0)) {
    mal('o mecanismo nao tem janela de resposta: o toque vale para sempre');
  } else {
    rolagens.length = 0;
    await esperarPor(() => false, { limite: janela + 250, intervalo: 100 });
    nasceUmAviso();
    await esperarPor(() => false, { limite: 250, intervalo: 50 });
    if (rolagens.length === 0) ok('passada a janela de ' + janela + 'ms, o aviso nao arrasta mais');
    else mal('rolou ' + janela + 'ms depois do clique: aviso de segundo plano puxaria a tela da pessoa');
  }

  dom.window.close();
  servidor.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nTUDO CERTO\n');
  process.exit(falhas ? 1 : 0);
})();

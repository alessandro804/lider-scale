// ═══════════════════════════════════════════════════════════════════════════
// QA · o rename para Leads nao deixa ponta solta
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ RENAME E O TIPO DE MUDANCA QUE PARECE TRIVIAL E QUEBRA EM SILENCIO,
//   porque nada nele estoura: tudo apenas fica errado de um jeito que so quem
//   abre a tela percebe.
//
//   No menu, o `id` do item manda em TRES coisas ao mesmo tempo: a URL
//   (`/app/leads/`), o rotulo (`menu.leads` no idioma) e o icone (a chave no
//   mapa). Trocar o `id` e esquecer o idioma faz a barra lateral mostrar
//   `menu.leads` escrito cru. Esquecer o icone faz o item aparecer sem
//   desenho. Nenhum dos dois da erro em lugar nenhum.
//
// ★★★★ E O ENDERECO VELHO PRECISA CONTINUAR LEVANDO A ALGUM LUGAR. Quem tinha
//   `/app/radar/` nos favoritos, numa aba aberta, ou colado num combinado com
//   o time, bate la amanha. Rename que da 404 nao parece rename: parece que a
//   tela foi embora.
//
// ★★★ O QUE ESTA SUITE NAO COBRA, de proposito: os nomes internos. Tabelas,
//   rotas da API, arquivos de migracao e nomes de suite continuam dizendo
//   `radar`, por decisao registrada na leva 93. O usuario nunca ve nenhum
//   deles, e renomear migracao e renomear tabela com 1.374 leads dentro e
//   risco sem beneficio para quem usa.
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

(async function () {
  console.log('\n═══ O RENAME PARA LEADS NAO DEIXA PONTA ═══\n');
  const pasta = raiz();

  // ── 1 · a tela mudou de endereco e a antiga continua levando ───────────
  if (fs.existsSync(path.join(pasta, 'app', 'leads', 'index.html'))) ok('a tela existe em /app/leads/');
  else mal('nao existe /app/leads/index.html');

  const antiga = path.join(pasta, 'app', 'radar', 'index.html');
  if (!fs.existsSync(antiga)) {
    mal('/app/radar/ sumiu: quem tem o endereco velho salvo cai num 404');
  } else {
    const r = fs.readFileSync(antiga, 'utf8');
    const temMeta = /http-equiv=["']refresh["'][^>]*\/app\/leads\//i.test(r);
    const temJs = /location\.replace\(/.test(r) && /\/app\/leads\//.test(r);
    const temLink = /<a[^>]+href=["']\/app\/leads\/["']/i.test(r);
    if (temMeta && temJs && temLink) ok('/app/radar/ redireciona por meta, por script e tem link de mao');
    else mal('/app/radar/ redireciona mal: meta=' + temMeta + ' script=' + temJs + ' link=' + temLink);

    /* ★★★ `replace` e nao `href`: com href o endereco velho entra no
       historico e o botao de voltar prende a pessoa num lacinho. */
    if (/location\.href\s*=/.test(r)) mal('usa location.href: o botao de voltar vira um lacinho');
    else ok('usa location.replace, entao voltar nao prende ninguem');

    /* ★★★ query e hash tem de ir junto, senao o link com filtro perde a
       parte que o tornava util. */
    if (/location\.search/.test(r) && /location\.hash/.test(r)) ok('leva a query e o hash junto');
    else mal('perde a query ou o hash no caminho');
  }

  // ── 2 · o trio do menu esta em sincronia ───────────────────────────────
  const menu = fs.readFileSync(path.join(pasta, 'app', 'assets', 'menu.js'), 'utf8');
  if (/\{\s*id:\s*'leads'/.test(menu)) ok('o menu tem o item leads');
  else mal('o menu nao tem o item leads');
  if (/\{\s*id:\s*'radar'/.test(menu)) mal('o menu ainda tem o item radar: dois itens para a mesma tela');
  else ok('o menu nao tem mais o item radar');
  if (/\n\s*leads:\s*'</.test(menu)) ok('o icone leads existe no mapa');
  else mal('nao ha icone com a chave leads: o item sai sem desenho');

  const idioma = fs.readFileSync(path.join(pasta, 'app', 'assets', 'idioma.js'), 'utf8');
  const quantos = (idioma.match(/'menu\.leads'\s*:/g) || []).length;
  if (quantos === 3) ok('menu.leads existe nos tres idiomas');
  else mal("menu.leads aparece " + quantos + 'x: faltando, a barra mostra a chave crua');

  // ── 3 · a palavra Radar sumiu do que o usuario le ──────────────────────
  /* ★★★★ Esta e a conferencia que pega o rename pela metade. Uma frase
     esquecida em espanhol nao quebra nada: so deixa o produto falando dois
     nomes para a mesma tela, e quem le em espanhol fica sem saber se Radar e
     Leads sao a mesma coisa. */
  const sobrou = idioma.split('\n')
    .map((l, i) => ({ n: i + 1, l }))
    .filter((x) => /Radar/.test(x.l));
  if (!sobrou.length) ok('nenhuma frase visivel ainda diz Radar, nos tres idiomas');
  else {
    for (const x of sobrou.slice(0, 4)) mal('idioma.js linha ' + x.n + ' ainda diz Radar: ' + x.l.trim().slice(0, 70));
  }

  const tela = fs.readFileSync(path.join(pasta, 'app', 'leads', 'index.html'), 'utf8');
  if (/<title[^>]*>Leads · Lider Scale<\/title>/.test(tela)) ok('o titulo da aba diz Leads');
  else mal('o titulo da aba nao diz Leads');
  if (/Menu\.montar\('leads'\)/.test(tela)) ok('a tela se marca como leads no menu');
  else mal('a tela ainda se marca com outro id: o item do menu nao acende');

  // ── 4 · e a tela de verdade desenha o menu com Leads ───────────────────
  let JSDOM, VirtualConsole;
  try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
  catch (e) { console.log('\n  (sem jsdom: a parte de tela nao rodou)\n');
              console.log(falhas ? falhas + ' FALHA(S)\n' : 'TUDO CERTO\n');
              process.exit(falhas ? 1 : 0); }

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
  const html = await new Promise((r) => {
    http.get('http://127.0.0.1:' + porta + '/app/leads/', (s) => {
      let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
    });
  });

  const dom = new JSDOM(html, {
    url: 'http://127.0.0.1:' + porta + '/app/leads/',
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
      /* ★★★ A barra lateral so desenha com sessao de verdade: sem usuario,
         `Sessao.usuario()` nao tem papel para filtrar os itens e o menu nao
         sai. Stub generico demais faria esta suite reprovar com o codigo
         certo, que e o pior tipo de vermelho. */
      const EU = { id:1, nome:'A', email:'a@b.c', papel:'dono', conta_id:1 };
      j.fetch = async (u) => {
        const rota = String(u).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
        const corpo = rota === '/auth/eu' ? { ok:true, usuario: EU } : { ok:true };
        return { ok:true, status:200, json: async () => corpo, text: async () => JSON.stringify(corpo) };
      };
    },
  });
  /* ★★★ espera a barra lateral existir, e nao um tempo: ver `esperar.js`. */
  await esperarPor(() => dom.window.document.querySelectorAll('.sb-item').length > 0);
  const d = dom.window.document;

  /* ★★★ O href do menu e RELATIVO (`../leads/`), e nao absoluto: o `base`
     sai da propria pagina. Cobrar `/app/leads/` aqui deixaria esta suite
     vermelha com o codigo certo, que e o pior tipo de vermelho. Foi o que
     aconteceu na primeira versao dela. */
  const item = Array.from(d.querySelectorAll('.sb-item'))
    .find((a) => /(^|\/)leads\/$/.test(a.getAttribute('href') || ''));
  if (!item) {
    mal('a barra lateral nao tem link para a tela de leads');
  } else {
    const texto = (item.textContent || '').trim();
    if (/^Leads$/i.test(texto)) ok('a barra lateral escreve "Leads"');
    else mal('a barra lateral escreve ' + JSON.stringify(texto) + ' no lugar de Leads');
    if (/menu\./.test(texto)) mal('a barra lateral mostra a CHAVE crua: falta a traducao');
    if (item.className.indexOf('ativo') >= 0) ok('o item acende como ativo nesta tela');
    else mal('o item nao acende: a tela e o menu discordam do id');
    if (item.querySelector('svg')) ok('o item tem icone');
    else mal('o item saiu sem icone: a chave do mapa nao bate com o id');
  }

  dom.window.close();
  servidor.close();
  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nTUDO CERTO\n');
  process.exit(falhas ? 1 : 0);
})();

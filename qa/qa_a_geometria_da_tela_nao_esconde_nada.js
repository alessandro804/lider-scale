// ═══════════════════════════════════════════════════════════════════════════
// QA · a geometria da tela nao esconde nada
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTA SUITE NASCEU DE UMA BRONCA JUSTA. Ele mandou um print da gaveta
//   da agenda com a lista passando POR TRAS dos botoes, a ultima linha cortada
//   e ilegivel, e escreveu: "cuidado com as coisas simples que o teste de QA
//   nao pode deixar passar como esse aqui por exemplo".
//
// ★★★★★ E O MOTIVO IMPORTA MAIS QUE O DEFEITO. Nao foi assercao fraca: foi a
//   FERRAMENTA errada. As dezesseis suites de front deste projeto rodam em
//   jsdom, que nao tem motor de layout. jsdom nao rola, nao sobrepoe, nao
//   calcula altura, nao conhece `position: sticky` nem `z-index`. Para ele,
//   `getBoundingClientRect()` devolve zero em tudo. Uma classe inteira de
//   defeito — o que o usuario VE — era invisivel para o QA inteiro, e
//   nenhuma assercao nova em jsdom mudaria isso.
//
// ★★★★★ ENTAO ESTA SUITE USA UM NAVEGADOR DE VERDADE e MEDE. Ela nao le o DOM
//   procurando classe: ela pergunta ao navegador o que esta em cada ponto da
//   tela. `elementFromPoint` responde quem esta por cima, que e exatamente a
//   pergunta que um print responde.
//
// O defeito que ela cobra: `.gaveta-folha .pe` era `sticky` com
// `padding:14px 0 0` e sem margem negativa. A faixa entre os botoes e a borda
// de baixo da folha, que sao os 24px de respiro da propria folha, ficava
// TRANSPARENTE, e a lista rolava por tras dela.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');

let falhas = 0;
const ok = (m) => console.log('  ok     ' + m);
const mal = (m) => { falhas++; console.log('  FALHA  ' + m); };
const conferir = (cond, m) => (cond ? ok(m) : mal(m));

const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
                '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon' };

(async function () {
  console.log('\n═══ A GEOMETRIA DA TELA NAO ESCONDE NADA ═══\n');

  let chromium;
  try { ({ chromium } = require('playwright-core')); }
  catch (e) {
    console.log('PULADA: sem playwright-core (npm i -D playwright-core)\n');
    process.exit(0);
  }
  const ondeEstaOChrome = ['/usr/bin/google-chrome', '/usr/bin/chromium',
                           '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!ondeEstaOChrome) { console.log('PULADA: sem navegador instalado\n'); process.exit(0); }

  const pasta = raiz();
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

  const navegador = await chromium.launch({
    executablePath: ondeEstaOChrome,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  // ★★★ uma folha de gaveta de mentira, com a MESMA folha de estilo do
  //   sistema: a suite cobra o CSS, e nao a tela que por acaso o usa. Assim
  //   ela vale para qualquer gaveta do painel, e nao so para a da agenda.
  const PAGINA = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/app/assets/base.css">
<link rel="stylesheet" href="/app/assets/painel.css">
</head><body>
<div class="gaveta aberta" id="g">
  <div class="gaveta-folha">
    <h2>Gaveta de prova</h2>
    <div class="sub">com linhas o bastante para rolar</div>
    <div id="corpo"></div>
    <div class="pe">
      <button class="btn btn-secundario" id="bt1">Fechar</button>
      <button class="btn btn-fantasma" id="bt2">Cancelar as 287? Toque de novo</button>
    </div>
  </div>
</div>
<script>
  var c = document.getElementById('corpo');
  for (var i = 0; i < 40; i++) {
    var l = document.createElement('div');
    l.className = 'linha-de-prova';
    l.style.cssText = 'padding:14px;border-bottom:1px solid #333';
    l.textContent = 'linha ' + (i + 1) + ' da lista, com texto que precisa ser lido inteiro';
    c.appendChild(l);
  }
</script></body></html>`;

  const medir = async ({ largura, altura, nome, onde }) => {
    const pag = await navegador.newPage({ viewport: { width: largura, height: altura } });
    await pag.route('**/prova-da-gaveta.html', (rota) =>
      rota.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGINA }));
    await pag.goto('http://127.0.0.1:' + porta + '/prova-da-gaveta.html');
    await pag.waitForSelector('.gaveta-folha .pe');

    /* ★★★★★ NO MEIO DA ROLAGEM, E NAO NO FIM. O print dele mostra uma linha
       da lista aparecendo por tras dos botoes, e isso so acontece quando AINDA
       HA lista abaixo. Rolando ate o fim, o buraco mostra o respiro da folha e
       nao uma linha: a conferencia passaria com o defeito de pe. A posicao de
       prova tem de ser a posicao do print. */
    await pag.evaluate((onde) => {
      const g = document.getElementById('g');
      g.scrollTop = Math.round(g.scrollHeight * onde);
    }, onde);
    /* ★★★★ MEDE A FOLHA PARADA: a gaveta entra crescendo de 97% a 100%, e
       medir no meio disso reprovava o certo em maquina lenta. Espera a
       animacao terminar de fato, e nao um relogio. */
    await pag.evaluate(() => Promise.all(document.getAnimations()
      .filter((a) => a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => 0))));
    await pag.waitForTimeout(120);

    const r = await pag.evaluate(() => {
      const pe = document.querySelector('.gaveta-folha .pe');
      const folha = document.querySelector('.gaveta-folha');
      const caixa = pe.getBoundingClientRect();
      const daFolha = folha.getBoundingClientRect();
      const janela = { w: innerWidth, h: innerHeight };

      /* ★★★★★ A PERGUNTA QUE UM PRINT RESPONDE: quem esta por cima em cada
         ponto? `elementFromPoint` da a mesma resposta que o olho. Lendo o DOM
         nao da para saber isso, porque o DOM nao sabe onde as coisas estao. */
      const alvos = [];
      const faixaDeBaixo = Math.min(daFolha.bottom, janela.h);
      for (let y = Math.max(0, caixa.top + 2); y < faixaDeBaixo - 1; y += 4) {
        for (const x of [caixa.left + 6, (caixa.left + caixa.right) / 2, caixa.right - 6]) {
          if (x < 0 || x >= janela.w || y < 0 || y >= janela.h) continue;
          const el = document.elementFromPoint(x, y);
          if (!el) continue;
          alvos.push({ y: Math.round(y),
                       linha: !!el.closest('.linha-de-prova'),
                       noPe: !!el.closest('.pe') });
        }
      }

      /* ★★★ a linha mais baixa que ainda aparece na tela: e ela que o rodape
         corta quando ha buraco, e e ela que o print mostra cortada. */
      const linhas = [...document.querySelectorAll('.linha-de-prova')]
        .map((e) => e.getBoundingClientRect())
        .filter((c) => c.top < janela.h && c.bottom > 0);
      const ultima = linhas.length ? linhas[linhas.length - 1]
        : { top: 0, bottom: 0 };

      const estilo = getComputedStyle(pe);
      return {
        /* ★★★★★ O RODAPE ESTA NA TELA? Sem isto a suite era VACUA para o pior
           caso: rodape que rola para fora da vista nao tem ponto nenhum para
           medir, entao nao vaza nada e passa em tudo. Quem preenche a gaveta e
           nao ve onde salvar acha que a tela travou, que e um defeito pior do
           que linha aparecendo por tras. Um plantio verde mostrou isto. */
        naTela: caixa.bottom > 0 && caixa.top < janela.h && caixa.height > 0,
        /* ★★★ e ele cobre a folha de ponta a ponta: o rodape sangra sobre o
           respiro lateral de proposito, para a linha de cima e o fundo
           chegarem nas bordas em vez de pararem 24px antes de cada lado. */
        larguraDoPe: Math.round(caixa.width),
        /* ★★★ `clientWidth` e a largura POR DENTRO da borda, que e ate onde o
           rodape pode chegar: a borda de 1px de cada lado e da folha, nao
           dele. Comparar com `getBoundingClientRect().width` reprovava o
           certo por 2px. */
        larguraDaFolha: folha.clientWidth,
        vazamentos: alvos.filter((a) => a.linha && !a.noPe).length,
        amostras: alvos.length,
        peTop: Math.round(caixa.top), peBottom: Math.round(caixa.bottom),
        folhaBottom: Math.round(daFolha.bottom),
        janelaH: janela.h,
        fundo: estilo.backgroundColor,
        /* ★★★ a ultima linha tem de caber ACIMA do rodape: se o fim dela fica
           abaixo do topo dos botoes, ela esta cortada por eles. */
        ultimaCortada: ultima.bottom > caixa.top + 1 && ultima.top < caixa.bottom,
        ultimaFim: Math.round(ultima.bottom),
      };
    });
    await pag.close();
    return Object.assign(r, { nome, largura, altura });
  };

  const TELAS = [
    { nome: 'desktop 1440x800', largura: 1440, altura: 800 },
    { nome: 'notebook 1280x620', largura: 1280, altura: 620 },
    { nome: 'celular 390x740', largura: 390, altura: 740 },
  ];

  for (const tela of TELAS) {
    console.log('=== ' + tela.nome + ' ===');

    /* ★★★★★ DUAS POSICOES, PORQUE SAO DOIS DEFEITOS DIFERENTES.
       No MEIO da rolagem ainda ha lista abaixo, e e ali que uma linha aparece
       por tras dos botoes: e a posicao exata do print dele. No FIM da rolagem
       nao ha mais lista, e a pergunta passa a ser outra: a ultima linha da
       para ler inteira, ou os botoes comem o fim dela?
       Cobrar as duas na mesma posicao reprova o certo: com rodape opaco,
       linha passando POR TRAS no meio da rolagem e o comportamento desejado. */
    const meio = await medir(Object.assign({}, tela, { onde: 0.6 }));
    console.log('       (rodape de ' + meio.peTop + ' a ' + meio.peBottom +
                ', folha acaba em ' + meio.folhaBottom + ', janela ' + meio.janelaH + ')');

    /* ★★★★★ ANTES DE TUDO: OS BOTOES ESTAO NA TELA? Esta vem primeiro porque
       sem ela todas as outras sao vacuas, e porque "preenchi tudo e nao acho
       onde salvar" e pior do que "a ultima linha esta cortada". */
    conferir(meio.naTela, 'no meio da rolagem os botoes continuam na tela');

    conferir(meio.larguraDoPe >= meio.larguraDaFolha - 1,
      'e o rodape cobre a folha de ponta a ponta, sem parar antes das bordas' +
      ' (' + meio.larguraDoPe + ' de ' + meio.larguraDaFolha + ')');

    // ★★★★★ A CONFERENCIA QUE O PRINT DELE TERIA REPROVADO
    conferir(meio.vazamentos === 0,
      'no meio da rolagem, nenhuma linha aparece POR TRAS do rodape' +
      (meio.vazamentos ? ' (' + meio.vazamentos + ' de ' + meio.amostras + ' pontos mostram lista)' : ''));

    /* ★★★ fundo transparente e o que deixava a lista passar: `rgba(...,0)` ou
       `transparent` reprova, mesmo que por sorte nada esteja por tras agora. */
    conferir(!/^(transparent|rgba\(0, 0, 0, 0\))$/.test(meio.fundo),
      'e o rodape tem fundo solido, e nao transparente (' + meio.fundo + ')');

    /* ★★★★ o rodape tem de chegar ate a borda de baixo da folha. Era este o
       defeito: ele parava 24px antes, e aqueles 24px eram um buraco. */
    conferir(meio.peBottom >= Math.min(meio.folhaBottom, meio.janelaH) - 1,
      'e ele cobre ate a borda de baixo da folha, sem deixar faixa aberta');

    const fim = await medir(Object.assign({}, tela, { onde: 1 }));
    conferir(!fim.ultimaCortada,
      'e no fim da rolagem a ultima linha da para ler inteira');

    console.log('');
  }

  await navegador.close();
  servidor.close();
  console.log((falhas
    ? 'VERMELHO: ' + falhas + ' falha(s)'
    : 'VERDE: a gaveta nao esconde conteudo atras dos botoes') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.error('\nESTOUROU: ' + (e && e.stack ? e.stack : e) + '\n');
  process.exit(1);
});

// ═══════════════════════════════════════════════════════════════════════════
// QA · o aviso do piso aparece, e aparece ANTES do preco
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ O DEFEITO, medido em producao em 14/12: um site de uma pagina somou
//   21,5 horas de trabalho, R$ 2.580, e saiu com proposta de R$ 25.000, que e
//   o piso da faixa simples. O papel imprime a soma das horas desde a leva 82,
//   de proposito, para o cliente conferir na calculadora do celular: ele
//   dividia e achava R$ 1.111 por hora.
//
// ★★★★★ O LUGAR E A DECISAO, e por isso a conferencia 2 mede POSICAO e nao so
//   presenca. Depois da lista de modulos e do preco o closer ja leu o
//   orcamento e seguiu. Aviso que chega depois da decisao nao e aviso, e uma
//   assercao que so pergunta "o texto esta na pagina?" daria verde com a caixa
//   desenhada no rodape.
//
// ★★★★★ E A CONFERENCIA 3 E A QUE PROTEGE O CLOSER DE SI MESMO: a caixa NAO
//   pode aparecer no caso que ele aceitou. Clinica de R$ 38.076 de trabalho
//   para um piso de R$ 50.000 e estrategia de ticket, nao defeito. Aviso que
//   aparece sempre o closer aprende a ignorar, e ai ele nao serve nem no caso
//   que importa.
//
// ★★★★ E a 4 cobra os tres idiomas, porque chave que falta nao estoura: ela
//   imprime o proprio nome na tela, e "lv.piso_paga_mais" na frente do cliente
//   e pior do que aviso nenhum.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { raiz } = require('./raiz');
const { esperarPor } = require('./esperar');

let falhas = 0;
const ok = (m) => console.log('  ok     ' + m);
const mal = (m) => { falhas++; console.log('  FALHA  ' + m); };

const DE_FORA = /fonts\.googleapis|fonts\.gstatic|accounts\.google|gstatic/;
const TIPOS = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
                '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon' };

const MODULOS = [{ nome:'Pagina unica da loja', horas:20, complexidade:'baixa',
                   entrega:'Uma pagina com apresentacao e contato.' }];

function estimativa(pisoPagaMais) {
  return {
    ok: true,
    estimativa: { id: 99, oportunidade_id: 5, escopo: 'Site de uma pagina para a loja.',
      modulos: MODULOS, premissas: [], riscos: [], perguntas: [],
      horas: 20, preco_centavos: 2500000, semanas: 1, faixa: 'simples',
      faixa_porque: '1 modulo, 0 integracoes.', bonus: null, criada_em: '2026-12-15T12:00:00Z' },
    /* ★★★★ OS DOIS CAMPOS COMO A PRODUCAO MANDA: `preco_por_hora_centavos`
       traz o piso do produto por dentro (R$ 20.000 no produto 9) e
       `trabalho_centavos` e a soma limpa das horas (R$ 2.400). A caixa tem de
       escrever o SEGUNDO: foi a diferenca entre os dois que derrubou a 107. */
    preco_por_hora_centavos: 2000000,
    trabalho_centavos: 240000,
    no_piso: true,
    piso_paga_mais_que_o_trabalho: pisoPagaMais,
    acima_da_faixa: false, faixa_sugerida: null, servico: 'sistema_prova',
    sem_capacidade: false,
  };
}

(async function () {
  console.log('\n═══ O AVISO DO PISO APARECE ANTES DO PRECO ═══\n');

  let JSDOM, VirtualConsole;
  try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
  catch (e) { console.log('\nPULADA: sem jsdom, nao da para rodar a tela aqui\n'); process.exit(0); }

  const pasta = raiz();

  // ── 4 · os tres idiomas, lido no arquivo ─────────────────────────────────
  const idioma = fs.readFileSync(path.join(pasta, 'app/assets/idioma.js'), 'utf8');
  const quantas = (idioma.match(/'lv\.piso_paga_mais':/g) || []).length;
  if (quantas === 3) ok('a chave existe nos tres idiomas');
  else mal('a chave aparece ' + quantas + ' vez(es), e deveriam ser 3');
  /* ★★★ OS DOIS BURACOS DO TEXTO TEM DE ESTAR NOS TRES, senao um idioma mostra
     a frase sem os numeros, que e o unico conteudo util dela. */
  const comBuracos = (idioma.match(/'lv\.piso_paga_mais': '[^']*\{\{hora\}\}[^']*\{\{piso\}\}/g) || []).length;
  if (comBuracos === 3) ok('e os tres trazem {{hora}} e {{piso}}');
  else mal('so ' + comBuracos + ' idioma(s) trazem os dois buracos');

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

  async function abrir(pisoPagaMais) {
    const html = await new Promise((r) => {
      http.get('http://127.0.0.1:' + porta + '/app/levantamento/?oportunidade=5', (s) => {
        let b = ''; s.on('data', (d) => { b += d; }); s.on('end', () => r(b));
      });
    });
    const vc = new VirtualConsole();
    const estourou = [];
    const anotar = (e) => {
      const txt = String(e && e.message ? e.message : e);
      if (!DE_FORA.test(txt)) estourou.push(txt);
    };
    vc.on('jsdomError', anotar);
    process.on('uncaughtException', anotar);
    process.on('unhandledRejection', anotar);

    const usuario = { id:1, nome:'Alessandro Teste', email:'a@b.c', papel:'dono', conta_id:1 };
    const dom = new JSDOM(html, {
      url: 'http://127.0.0.1:' + porta + '/app/levantamento/?oportunidade=5',
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
      virtualConsole: vc,
      beforeParse(j) {
        j.localStorage.setItem('scale_token', 'token-de-prova');
        j.localStorage.setItem('scale_usuario', JSON.stringify(usuario));
        j.matchMedia = j.matchMedia || function () {
          return { matches:false, addListener(){}, removeListener(){},
                   addEventListener(){}, removeEventListener(){} };
        };
        j.fetch = async (url) => {
          const rota = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
          let corpo = { ok:true };
          if (/\/estimativas\/?$/.test(rota) || /\/estimativas\/\d+/.test(rota)) corpo = estimativa(pisoPagaMais);
          else if (rota === '/auth/eu') corpo = { ok:true, usuario };
          else if (rota === '/catalogo') corpo = { ok:true, produtos:[], versoes:[] };
          else if (/oportunidades\/5$/.test(rota)) corpo = { ok:true,
            oportunidade: { id:5, cliente_nome:'Marta', cliente_empresa:'Loja da Esquina',
              titulo:'Site', etapa:'proposta' } };
          else if (/levantamentos/.test(rota)) corpo = { ok:true,
            levantamento: { respostas:{}, estimativa: estimativa(pisoPagaMais).estimativa } };
          return { ok:true, status:200, json: async () => corpo, text: async () => JSON.stringify(corpo) };
        };
      },
    });
    const w = dom.window, d = w.document;
    /* ★★★★★ PRECISA CLICAR EM ESTIMAR, e descobrir isso foi o que salvou esta
       suite de um VERDE FALSO. A estimativa so nasce do POST: na carga da tela
       nao existe orcamento nenhum. A primeira versao desta suite so abria a
       pagina, nao achava caixa de aviso em lugar nenhum, e a conferencia
       "nao aparece quando a bandeira esta baixa" passava VERDE por nao ter
       renderizado nada. Conferencia que passa porque a tela esta vazia nao
       confere coisa alguma. */
    await esperarPor(() => d.getElementById('btnEstimar'), { janela: w });
    d.getElementById('btnEstimar').dispatchEvent(new w.Event('click', { bubbles: true }));
    await esperarPor(() => d.querySelector('.orcamento'), { janela: w });
    return { w, d, estourou, dom };
  }

  // ── 1, 2 · a caixa aparece, e aparece antes ──────────────────────────────
  {
    const { w, d, estourou, dom } = await abrir(true);
    const caixa = d.querySelector('.aviso-atencao');
    if (!caixa) {
      mal('a caixa de atencao nao apareceu com a bandeira levantada');
    } else {
      ok('a caixa de atencao aparece com a bandeira levantada');
      const texto = String(caixa.textContent || '');
      if (/lv\.piso_paga_mais/.test(texto)) mal('a caixa mostrou o nome da chave, e nao a frase');
      else ok('e mostra a frase, nao o nome da chave');
      /* ★★★★ OS DIGITOS, E NAO O FORMATO. A primeira versao cobrava
         "2.400,00" e ficou vermelha com a frase CERTA, porque no jsdom o
         idioma caiu em ingles e saiu "R$2,400.00". Separador de milhar e de
         decimal trocam de lugar por idioma; o digito nao. Assercao presa ao
         formato acusa a tela de um defeito que e da assercao. */
      const soDigitos = texto.replace(/\D+/g, '');
      if (soDigitos.indexOf('240000') >= 0 && soDigitos.indexOf('2500000') >= 0) {
        ok('com os dois numeros no lugar, em qualquer idioma');
      } else mal('faltou numero na frase: ' + texto.slice(0, 110));

      /* ★★★★★ A POSICAO, que e o ponto. `compareDocumentPosition` com
         DOCUMENT_POSITION_FOLLOWING diz que o alvo vem DEPOIS da caixa no
         documento. Cobrar so presenca daria verde com a caixa no rodape. */
      const entrega = d.querySelector('.entrega');
      const orcamento = d.querySelector('.orcamento');
      const antesDe = (a, b) => !!(a && b &&
        (a.compareDocumentPosition(b) & w.Node.DOCUMENT_POSITION_FOLLOWING));
      if (antesDe(caixa, entrega)) ok('a caixa vem antes da lista de modulos');
      else mal('a caixa nao vem antes da lista de modulos');
      if (antesDe(caixa, orcamento)) ok('e antes do preco');
      else mal('a caixa nao vem antes do preco');
    }
    if (!estourou.length) ok('nenhuma excecao na tela');
    else mal('estourou: ' + estourou.slice(0, 2).join(' | '));
    dom.window.close();
  }

  // ── 3 · e nao aparece no caso que ele aceitou ────────────────────────────
  {
    const { d, dom } = await abrir(false);
    /* ★★★★ A PROVA DE QUE A TELA DESENHOU, antes de afirmar que a caixa nao
       esta la. Sem esta linha a conferencia de baixo volta a dar verde por
       pagina vazia, que foi o defeito desta propria suite. */
    if (d.querySelector('.orcamento')) ok('o orcamento desenhou, entao a prova vale');
    else mal('o orcamento nao desenhou, e a conferencia abaixo nao valeria nada');
    if (!d.querySelector('.aviso-atencao')) ok('e NAO aparece quando a bandeira esta baixa');
    else mal('a caixa apareceu sem a bandeira, e ai o closer aprende a ignorar');
    dom.window.close();
  }

  servidor.close();
  console.log('\n' + (falhas ? 'FALHAS: ' + falhas : 'TUDO CERTO') + '\n');
  process.exit(falhas ? 1 : 0);
})().catch((e) => {
  console.log('\nQUEBROU: ' + (e && e.message));
  process.exit(1);
});

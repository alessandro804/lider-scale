// ═══════════════════════════════════════════════════════════════════════════
// QA · o QR do Pix le de volta o copia e cola
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTA SUITE EXISTE PORQUE QR ERRADO E PIOR QUE QR NENHUM. Um codigo
//   torto nao da erro: o cliente aponta a camera, o banco le outra coisa ou
//   nao le nada, e ninguem descobre ate alguem reclamar que tentou pagar. Nao
//   da para conferir isso de olho, porque QR errado e QR certo sao a mesma
//   mancha preta para quem olha. So um decodificador diz.
//
//   Entao a suite faz o caminho inteiro: pega o payload Pix, manda o nosso
//   desenhador montar o codigo, remonta a imagem modulo a modulo e LE DE
//   VOLTA com um decodificador independente. Tem de voltar identico,
//   caractere por caractere.
//
// ★★★★ O PAYLOAD DE PROVA E REAL, da cobranca C-0001 do Sicoob, 186
//   caracteres. Payload inventado e curto nao serve: o tamanho decide a
//   versao do QR, e e justamente nas versoes maiores que erro de implementacao
//   aparece. Com 186 caracteres cai na versao 10, 57 por 57 modulos.
//
// ★★★★ E A SEGUNDA METADE COBRA QUE AS PAGINAS CONTINUEM CHAMANDO. O
//   desenhador pode estar perfeito e ninguem usar: basta alguem apagar a
//   canvas de `p/` ou de `c/` numa leva futura e o QR some de novo, calado,
//   exatamente como estava antes da 88. Desenhador certo e pagina que nao
//   chama e o mesmo defeito.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { raiz } = require('./raiz');

let falhas = 0;
const ok = (m) => console.log('  ok     ' + m);
const mal = (m) => { falhas++; console.log('  FALHA  ' + m); };

/* O copia e cola real que o Sicoob devolveu na cobranca de R$ 30,00. */
const PAYLOAD = '00020101021226900014br.gov.bcb.pix2568pix.sicoob.com.br/qr/payload/v2/' +
  'a957ae9b-9447-4e5a-a0e3-366607726ba75204000053039865802BR5919LIDER_COMMERCE_LTDA' +
  '6013Nao_informado62070503***6304E519';

/* ★★★ Canvas de mentira que so anota os retangulos. Nao precisamos de canvas
   de verdade: o que importa e quais modulos ficaram pretos, e isso esta nas
   chamadas de `fillRect`. */
function canvasDeProva() {
  const pintados = [];
  let cor = '#000000';
  const ctx = {
    set fillStyle(v) { cor = v; },
    get fillStyle() { return cor; },
    fillRect(x, y, w, h) { pintados.push({ x, y, w, h, cor }); },
  };
  return {
    width: 0, height: 0,
    getContext() { return ctx; },
    pintados,
    atributos: {},
    removeAttribute(n) { delete this.atributos[n]; },
  };
}

(async function () {
  console.log('\n═══ O QR DO PIX LE DE VOLTA O COPIA E COLA ═══\n');

  let jsQR;
  try { jsQR = require('jsqr'); jsQR = jsQR.default || jsQR; }
  catch (e) { console.log('\nPULADA: sem jsqr, nao da para ler o QR de volta aqui\n'); process.exit(0); }

  const pasta = raiz();
  const arquivoQr = path.join(pasta, 'app', 'assets', 'qr.js');
  if (!fs.existsSync(arquivoQr)) {
    mal('app/assets/qr.js nao existe no front');
    console.log('\n' + falhas + ' FALHA(S)\n'); process.exit(1);
  }

  // ── 1 · o desenhador monta um QR que le de volta ────────────────────────
  const janela = {};
  const ctx = { window: janela, navigator: { userAgent: 'qa' }, document: {} };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(arquivoQr, 'utf8'), ctx, { filename: 'qr.js' });

  if (typeof janela.qrDoPix !== 'function') {
    mal('qr.js nao publicou window.qrDoPix');
  } else {
    ok('qr.js publicou window.qrDoPix');

    const tela = canvasDeProva();
    const deu = janela.qrDoPix(tela, PAYLOAD);
    if (!deu) {
      mal('o desenhador recusou o payload real do Sicoob');
    } else {
      ok('o desenhador aceitou o payload real, ' + PAYLOAD.length + ' caracteres');

      const lado = tela.width;
      const img = new Uint8ClampedArray(lado * lado * 4).fill(255);
      let fundo = null;
      for (const r of tela.pintados) {
        const branco = String(r.cor).toLowerCase() === '#ffffff';
        if (branco && r.w === lado && r.h === lado) { fundo = r; continue; }
        if (branco) continue;
        for (let y = r.y; y < r.y + r.h; y++) {
          for (let x = r.x; x < r.x + r.w; x++) {
            const i = (y * lado + x) * 4;
            img[i] = 0; img[i + 1] = 0; img[i + 2] = 0;
          }
        }
      }

      /* ★★★ Fundo branco do tamanho da tela: sem ele o QR herda o que estiver
         atras, e em tela escura nao le. */
      if (fundo) ok('o desenhador pintou o fundo branco inteiro antes dos modulos');
      else mal('o desenhador nao pintou fundo branco: em tela escura o QR nao le');

      const lido = jsQR(img, lado, lado);
      if (!lido) {
        mal('o decodificador nao conseguiu ler o QR gerado (' + lado + 'x' + lado + ')');
      } else if (lido.data !== PAYLOAD) {
        mal('o QR leu outra coisa: ' + JSON.stringify(String(lido.data).slice(0, 60)) + '...');
      } else {
        ok('o QR leu de volta o payload identico, ' + lado + 'x' + lado + ' pontos');
      }

      /* ★★★ A zona de silencio e padrao, nao margem bonita: sem ela o leitor
         nao acha onde o codigo comeca. Conferimos que a borda ficou limpa. */
      let bordaSuja = false;
      for (let x = 0; x < lado; x++) {
        if (img[(0 * lado + x) * 4] === 0) bordaSuja = true;
        if (img[((lado - 1) * lado + x) * 4] === 0) bordaSuja = true;
      }
      if (bordaSuja) mal('a zona de silencio foi invadida: tem modulo preto colado na borda');
      else ok('a zona de silencio esta limpa nas bordas');
    }

    // ── 2 · nunca estoura com entrada ruim ────────────────────────────────
    /* ★★★ Esta tela e publica e e de pagamento: um estouro aqui apaga o bloco
       inteiro, copia e cola junto, e ai o cliente fica sem NENHUM jeito de
       pagar. Falhar quieto e devolver falso e o comportamento certo. */
    const ruins = [[null, PAYLOAD], [canvasDeProva(), ''], [canvasDeProva(), null], [undefined, undefined]];
    let estourou = false;
    for (const [tela2, txt] of ruins) {
      try {
        const r = janela.qrDoPix(tela2, txt);
        if (r !== false) { mal('com entrada ruim devolveu ' + JSON.stringify(r) + ', esperava false'); }
      } catch (e) { estourou = true; }
    }
    if (estourou) mal('o desenhador estourou com entrada ruim, e isso apagaria o copia e cola junto');
    else ok('com entrada ruim devolve false, sem estourar');
  }

  // ── 3 · as duas paginas publicas continuam chamando ─────────────────────
  for (const pagina of ['p/index.html', 'c/index.html']) {
    const arq = path.join(pasta, pagina);
    if (!fs.existsSync(arq)) { mal(pagina + ' nao existe'); continue; }
    const fonte = fs.readFileSync(arq, 'utf8');
    const temScript = /assets\/qr\.js/.test(fonte);
    const temCanvas = /<canvas[^>]*id=\\?["']pixQr\\?["']/.test(fonte);
    const chama = /window\.qrDoPix\s*\(/.test(fonte);
    if (temScript && temCanvas && chama) ok(pagina + ': carrega o qr.js, tem a canvas e manda desenhar');
    else {
      mal(pagina + ': ' +
        (temScript ? '' : 'nao carrega qr.js; ') +
        (temCanvas ? '' : 'nao tem a canvas pixQr; ') +
        (chama ? '' : 'nao chama qrDoPix'));
    }
  }

  console.log(falhas ? '\n' + falhas + ' FALHA(S)\n' : '\nTUDO CERTO\n');
  process.exit(falhas ? 1 : 0);
})();

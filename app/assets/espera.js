/* ═══════════════════════════════════════════════════════════════════════════
   LIDER SCALE · A ESPERA · o movimento de quem esta carregando
   ═══════════════════════════════════════════════════════════════════════════
   ★★★★★ ELE PEDIU EM 28/12: em todo lugar que demorar, um motion. Escrito tela
     a tela, a proxima tela nasceria sem. Entao ele mora em `chamar()`, por onde
     passa todo pedido, e tela nova ja nasce com ele.

   ★★★★ SO APARECE QUANDO DEMORA. Antes de 0,9 s nada muda: a maioria dos
     pedidos volta antes disso, e um cartao piscando a cada clique cansa mais
     do que a espera.

   ★★★ Sao duas pecas:
       Espera.comecar()  o cartao do canto, devolve a funcao que encerra
       Espera.painel()   o bloco grande, para dentro de uma tela ou modal
     Quem desenha o painel grande passa `quieto: true` no pedido, para nao
     haver dois movimentos dizendo a mesma coisa. */
(function () {
  'use strict';
  const APARECE = 900;
  const DEMOROU = 8000;
  const T = function (k) { return typeof window.t === 'function' ? window.t(k) : ''; };

  let abertas = 0;
  let relogio = null;
  let segundo = null;
  let cartao = null;

  function desenho() {
    return '<span class="orbita" aria-hidden="true"><i></i><i></i><i></i><b></b></span>';
  }

  function mostrar() {
    if (cartao || !document.body) return;
    cartao = document.createElement('div');
    cartao.className = 'espera-cartao';
    cartao.setAttribute('role', 'status');
    cartao.innerHTML = desenho() + '<span class="espera-texto"></span>';
    cartao.lastChild.textContent = T('es.carregando');
    document.body.appendChild(cartao);
    segundo = setTimeout(function () {
      if (cartao) cartao.lastChild.textContent = T('es.demorando');
    }, DEMOROU);
  }

  function esconder() {
    clearTimeout(relogio); relogio = null;
    clearTimeout(segundo); segundo = null;
    if (cartao) { cartao.remove(); cartao = null; }
  }

  function comecar() {
    let viva = true;
    abertas++;
    if (!relogio && !cartao) relogio = setTimeout(mostrar, APARECE);
    return function () {
      if (!viva) return;
      viva = false;
      abertas--;
      if (abertas <= 0) { abertas = 0; esconder(); }
    };
  }

  /* ★★★★ AS FRASES TROCAM COM O TEMPO, E NENHUMA PROMETE PROGRESSO: a tela nao
     sabe em que passo o servidor esta, e barra inventada e mentira. */
  function painel(onde, frases, titulo) {
    let i = 0;
    let giro = null;
    onde.innerHTML = '<div class="espera-painel" role="status">' + desenho() +
      '<strong></strong><p></p><span class="espera-trilho" aria-hidden="true"><i></i></span></div>';
    const caixa = onde.firstChild;
    caixa.querySelector('strong').textContent = titulo || T('es.carregando');
    const dizer = function () {
      const p = caixa.querySelector('p');
      p.textContent = frases[Math.min(i, frases.length - 1)];
      p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
      if (++i >= frases.length) clearInterval(giro);
    };
    dizer();
    giro = setInterval(function () {
      if (!caixa.isConnected) { clearInterval(giro); return; }
      dizer();
    }, 6000);
    return { titulo: function (x) { caixa.querySelector('strong').textContent = x; },
             frases: function (novas) { clearInterval(giro); frases = novas; i = 0; dizer(); },
             fim: function () { clearInterval(giro); if (caixa.isConnected) caixa.remove(); } };
  }

  /* arquivo que se baixa nao passa por `chamar`, e tambem demora */
  window.baixando = function (endereco, opcoes) {
    const chegou = comecar();
    return fetch(endereco, opcoes).finally(chegou);
  };
  window.Espera = { comecar: comecar, painel: painel, desenho: desenho };
})();

// ═══════════════════════════════════════════════════════════════════════════
// AVISO · a resposta chega aos olhos, em qualquer tela
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ A LEVA 88 CONSERTOU UMA TELA E EU DISSE QUE TINHA CONSERTADO O
//   SISTEMA. Nao tinha. Aquele conserto mexeu nos ajudantes de
//   `app/oportunidades/`, e so duas telas tem aqueles ajudantes. As outras
//   DEZENOVE tem cada uma a sua propria funcao `caixa()`, e nenhuma delas
//   levava o aviso para a vista.
//
//   O defeito reapareceu na cara, na tela de contratos: ao tentar enviar um
//   contrato cujo modelo ninguem tinha revisado, o sistema recusou com uma
//   caixa vermelha correta e bem escrita, no TOPO de um modal alto, com o
//   botao la embaixo. Para quem clicou, nao aconteceu nada.
//
// ★★★★★ ENTAO O CONSERTO NAO E EM CADA TELA, E EM NENHUMA. Dezenove copias da
//   mesma regra seriam dezenove lugares para a vigesima tela esquecer. Aqui
//   ninguem precisa lembrar: quem desenhar uma caixa `.aviso`, hoje ou daqui
//   a um ano, ja nasce com a resposta chegando aos olhos.
//
// ★★★★★ SO DEPOIS DE A PESSOA TER TOCADO NA TELA, e esta e a linha que separa
//   ajuda de incomodo. Aviso que ja estava na pagina quando ela abriu nao e
//   resposta a nada: puxar a tela para ele no carregamento seria arrancar a
//   pagina de quem acabou de chegar. O defeito que se conserta aqui e
//   "cliquei e nao vi o que aconteceu", entao o gatilho e o clique.
//
// ★★★★ `block: 'nearest'` E O QUE FAZ ISTO NAO ATRAPALHAR: se o aviso ja esta
//   visivel, nada se move. So rola quando precisa, e o minimo necessario.
'use strict';
(function () {
  /* ★★★ Navegador sem MutationObserver simplesmente nao ganha o recurso, e
     nada quebra: as telas seguem funcionando como antes desta leva. */
  if (typeof MutationObserver !== 'function' || !document || !document.body) return;

  /* ★★★★★ "HOUVE UM TOQUE AGORA", E NAO "JA HOUVE UM TOQUE ALGUM DIA". A
     diferenca importa e foi pensada: varias telas perguntam ao servidor
     sozinhas, de poucos em poucos segundos, e desenham caixa quando a
     resposta muda. Com "ja clicou alguma vez", um aviso nascido de uma
     batida em segundo plano puxaria a tela da pessoa enquanto ela le outra
     coisa, meia hora depois do ultimo clique.
     
     ★★★★ Tres segundos e a janela do que e RESPOSTA ao que ela acabou de
     fazer. Passou disso, o aviso aparece onde nasceu e nao arrasta ninguem. */
  var JANELA_MS = 3000;
  var ultimoToque = 0;
  var marcar = function () { ultimoToque = Date.now(); };
  var houveToqueAgora = function () { return (Date.now() - ultimoToque) <= JANELA_MS; };
  /* na fase de captura, para contar o toque mesmo quando quem recebeu o
     clique impede a propagacao */
  document.addEventListener('click', marcar, true);
  document.addEventListener('submit', marcar, true);
  document.addEventListener('keydown', function (e) {
    if (e && (e.key === 'Enter' || e.key === ' ')) marcar();
  }, true);

  function levarParaAVista(el) {
    if (!el || typeof el.scrollIntoView !== 'function') return;
    try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    catch (e) { try { el.scrollIntoView(); } catch (e2) { /* navegador antigo */ } }
  }

  function primeiroAviso(no) {
    if (!no || no.nodeType !== 1) return null;
    if (no.classList && no.classList.contains('aviso')) return no;
    if (typeof no.querySelector === 'function') return no.querySelector('.aviso');
    return null;
  }

  var observador = new MutationObserver(function (mudancas) {
    if (!houveToqueAgora()) return;
    for (var i = 0; i < mudancas.length; i++) {
      var novos = mudancas[i].addedNodes || [];
      for (var j = 0; j < novos.length; j++) {
        var alvo = primeiroAviso(novos[j]);
        if (alvo) {
          /* ★★★ Um por vez: varias caixas podem nascer juntas, como o verde
             do envio mais o ambar do WhatsApp. Levar a PRIMEIRA para a vista
             e o certo, porque a ordem na tela ja poe o mais importante em
             cima, e porque rolar duas vezes seguidas tira a tela do lugar. */
          levarParaAVista(alvo);
          return;
        }
      }
    }
  });

  observador.observe(document.body, { childList: true, subtree: true });

  /* exposto so para a suite conseguir perguntar se isto esta de pe */
  window.avisoNaVista = { ligado: true, levarParaAVista: levarParaAVista,
                          JANELA_MS: JANELA_MS, marcarToque: marcar };
}());
